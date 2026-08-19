from dataclasses import dataclass, field
from typing import List, Dict, Optional

@dataclass
class TaskConfig:
    gpio: Optional[int] = None
    pullMode: Optional[str] = None
    activeState: Optional[str] = None

@dataclass
class Node:
    id: str
    type: str
    label: str
    config: TaskConfig