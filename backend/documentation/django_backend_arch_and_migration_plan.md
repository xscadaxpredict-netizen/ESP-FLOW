# ESP Flow Studio - Django Backend Architecture & Migration Plan

This document outlines the industry-level architectural design for migrating the ESP Flow Studio backend from Node.js to Django. The goal is to build a highly scalable, robust, and modular system capable of handling complex Intermediate Representations (IR) and long-running compilation tasks for users with no ESP32 coding experience.

## 1. High-Level Architecture

For an enterprise-grade application handling long-running background tasks (PlatformIO builds), the architecture must decouple the API layer from the heavy lifting.

*   **API Layer**: Django + **Django REST Framework (DRF)** for robust routing, serialization, and validation.
*   **Database**: PostgreSQL (preferred for production) or SQLite (for initial development) to store Project configurations, IR payloads, and Build Job history.
*   **Background Task Queue**: **Celery** + **Redis** (Message Broker). Compilation via PlatformIO takes minutes and must not block Django HTTP worker threads.
*   **Templating Engine**: **Jinja2**. While Django has built-in templates, Jinja2 is the industry standard for code-generation tasks (like generating C++) due to its advanced whitespace control and macro capabilities.

## 2. Project Structure

The Django project will be split into isolated, domain-specific apps to ensure modularity.

```text
backend/
├── config/                 # Main Django configuration (settings, urls, wsgi, celery_app)
├── core/                   # Core app for common utilities, base models, and permissions
├── projects/               # App handling Project metadata and IR storage
│   ├── models.py           # Project, Node, Edge models (if saving IR to DB)
│   └── api/                # DRF Views and Serializers
├── generator/              # App dedicated strictly to translating IR to C++
│   ├── engine.py           # Core traversal and orchestration logic
│   ├── plugins/            # Abstract base classes and concrete plugins (Relay, Timer, etc.)
│   └── templates/          # Jinja2 C++ templates (e.g., main.cpp.j2, platformio.ini.j2)
├── builder/                # App managing Celery tasks and PlatformIO integration
│   ├── tasks.py            # Celery background tasks (execute_build_task)
│   └── platformio.py       # Python wrapper for PlatformIO CLI subprocesses
├── Dockerfile              # Containerization for the Django app
├── docker-compose.yml      # Orchestrates Django, Redis, Celery, and (optionally) Postgres
└── requirements.txt        # Python dependencies
```

## 3. Component Design

### 3.1. Projects App (State Management)
Instead of blind in-memory storage, the IR will be serialized and stored.
*   **Model `Project`**: Tracks name, description, target hardware, and raw IR JSON payload.
*   **Model `BuildJob`**: Links to a Project. Tracks `status` (QUEUED, BUILDING, SUCCESS, FAILED), `logs`, and a `FileField` for the compiled `.bin` file.

### 3.2. Generator App (Code Translation)
The TypeScript plugin registry will be migrated to Python using the Strategy pattern.
*   **`NodePlugin` Base Class**: Defines interfaces `get_includes()`, `get_globals()`, `get_setup()`, `get_loop_logic()`.
*   **Plugin Auto-Discovery**: Python's `__subclasses__()` or a decorator registry will automatically load all nodes (e.g., `TimerPlugin`, `SequencePlugin`).
*   **Jinja2 Context**: The engine builds a rich dictionary containing all resolved dependencies and passes it to `main.cpp.j2` for clean, readable C++ generation.

### 3.3. Builder App (Execution Pipeline)
1.  The user requests a build via `POST /api/build/`.
2.  Django creates a `BuildJob` record (`status=QUEUED`) and pushes a task to Celery. The API immediately returns the `job_id`.
3.  A Celery worker picks up the task, sets `status=BUILDING`.
4.  It invokes the `Generator` to create the C++ files in a temporary workspace.
5.  It invokes `subprocess.run(['pio', 'run'])`, capturing `stdout`/`stderr` into the database for user-facing build logs.
6.  On success, it saves the `firmware.bin` to the `BuildJob` record and sets `status=SUCCESS`.

## 4. Execution Phases (For the Execution Agent)

### Phase 1: Foundation & Containerization
1.  Initialize standard Django project structure inside `backend/`.
2.  Set up `requirements.txt` (Django, djangorestframework, celery, redis, jinja2, django-cors-headers).
3.  Create `docker-compose.yml` to spin up Redis and the Django/Celery services for an instant local dev environment.

### Phase 2: Domain Modeling & API
1.  Create `projects` and `builder` Django apps.
2.  Define `Project` and `BuildJob` models.
3.  Implement DRF Serializers and ViewSets for `GET/POST /api/projects/` and `GET/POST /api/build/`.
4.  Implement a dedicated endpoint for downloading the binary: `GET /api/download/<job_id>`.

### Phase 3: Generator Porting
1.  Port the TypeScript IR interfaces into Pydantic models (for strict validation) or Python Dataclasses.
2.  Port the legacy `CodeGenerator.generate` logic into `generator/engine.py`.
3.  Port the 5 TypeScript plugins (`Condition`, `DigitalInput`, `RelayOutput`, `Sequence`, `Timer`) into Python classes.
4.  Translate `main.cpp.ejs` to `main.cpp.j2` using Jinja2 syntax.

### Phase 4: Celery Integration & PlatformIO
1.  Configure Celery in `config/celery_app.py`.
2.  Write the `tasks.py` worker logic to coordinate the generator, create the PlatformIO workspace, execute the `pio` subprocess, and collect the binary output.

## Open Questions for Approval
1.  **Database**: Do you prefer to stick with a lightweight SQLite database for the beta/development phase, or should we scaffold PostgreSQL in the `docker-compose.yml` immediately?
2.  **IR Validation**: Should the backend use `Pydantic` to strictly validate the incoming JSON flow logic before attempting to generate code? (Highly recommended for industry-level robustness).
