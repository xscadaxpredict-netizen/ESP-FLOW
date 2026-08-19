#include <Arduino.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"



// ============================================================================
//  AUTO-GENERATED ESP32 FIRMWARE — ESP Flow Studio
// ============================================================================

// ────────────────────────────────────────────────────────────────────────────
//  1. GLOBALS
// ────────────────────────────────────────────────────────────────────────────

// --- Digital Inputs ---
const int PIN_node_6 = 8;  // Digital Input
bool node_6_state = false;
// --- Relay Outputs ---
const int PIN_node_1 = 1;  // Relay 1
bool node_1_state = false;
const int PIN_node_3 = 2;  // Relay 2
bool node_3_state = false;
const int PIN_node_5 = 41;  // Relay 3
bool node_5_state = false;
const int PIN_node_7 = 46;  // Relay Output
bool node_7_state = false;
// --- Timers ---
// EC Timer
const uint32_t node_2_ON_TIME  = 10000;
const uint32_t node_2_OFF_TIME = 5000;
unsigned long   node_2_lastToggle = 0;
bool            node_2_state = false;  // Output state
bool            node_2_enable = true;  // Enable flag
bool            node_2_running = false; // Internal running state
// FFP Timer
const uint32_t node_4_ON_TIME  = 15000;
const uint32_t node_4_OFF_TIME = 10000;
unsigned long   node_4_lastToggle = 0;
bool            node_4_state = false;  // Output state
bool            node_4_enable = true;  // Enable flag
bool            node_4_running = false; // Internal running state
// Timer
const uint32_t node_8_ON_TIME  = 10000;
const uint32_t node_8_OFF_TIME = 5000;
unsigned long   node_8_lastToggle = 0;
bool            node_8_state = false;  // Output state
bool            node_8_enable = true;  // Enable flag
bool            node_8_running = false; // Internal running state
// --- Conditions ---
// --- Sequences ---
// Sequence State Machine
enum State_node_0 {
    node_0_STEP_0,
    node_0_STEP_1,
    node_0_IDLE
};
State_node_0 node_0_currentState = node_0_STEP_0;
unsigned long node_0_timer = 0;

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_6_state = (digitalRead(PIN_node_6) == HIGH);  // Digital Input
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──
    // EC Timer (Indefinite)
    if (node_2_enable) {
        if (!node_2_running) {
            node_2_running = true;
            node_2_state = true;
            node_2_lastToggle = now;
        }
        if (node_2_state) {
            if (now - node_2_lastToggle >= node_2_ON_TIME) {
                node_2_state = false;
                node_2_lastToggle = now;
            }
        } else {
            if (now - node_2_lastToggle >= node_2_OFF_TIME) {
                node_2_state = true;
                node_2_lastToggle = now;
            }
        }
    } else {
        node_2_running = false;
        node_2_state = false;
    }
    // FFP Timer (Indefinite)
    if (node_4_enable) {
        if (!node_4_running) {
            node_4_running = true;
            node_4_state = true;
            node_4_lastToggle = now;
        }
        if (node_4_state) {
            if (now - node_4_lastToggle >= node_4_ON_TIME) {
                node_4_state = false;
                node_4_lastToggle = now;
            }
        } else {
            if (now - node_4_lastToggle >= node_4_OFF_TIME) {
                node_4_state = true;
                node_4_lastToggle = now;
            }
        }
    } else {
        node_4_running = false;
        node_4_state = false;
    }
    // Timer (Indefinite)
    if (node_8_enable) {
        if (!node_8_running) {
            node_8_running = true;
            node_8_state = true;
            node_8_lastToggle = now;
        }
        if (node_8_state) {
            if (now - node_8_lastToggle >= node_8_ON_TIME) {
                node_8_state = false;
                node_8_lastToggle = now;
            }
        } else {
            if (now - node_8_lastToggle >= node_8_OFF_TIME) {
                node_8_state = true;
                node_8_lastToggle = now;
            }
        }
    } else {
        node_8_running = false;
        node_8_state = false;
    }
    // ── Step 3: Evaluate Sequences (State Machines) ──
    // Sequence: Sequence
    switch (node_0_currentState) {
        case node_0_STEP_0:
            // Apply Outputs for step: Step 1
            node_1_state = true;
            node_2_enable = false;
            node_4_enable = false;

            // Advance Condition
            if (now - node_0_timer >= 20000) {
                node_0_timer = now;
                node_0_currentState = node_0_STEP_1;
            }
            break;
        case node_0_STEP_1:
            // Apply Outputs for step: Step 2
            node_1_state = false;
            node_2_enable = true;
            node_4_enable = true;

            // Advance Condition
            if (node_6_state == true) {
                node_0_timer = now;
                node_0_currentState = node_0_STEP_0; // Loop back
            }
            break;
        case node_0_IDLE:
        default:
            break;
    }
    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──
    // Relay 1 — wire from Sequence node (controlled internally by sequence steps)
    node_3_state = node_2_state;  // Driven by connected source
    node_5_state = node_4_state;  // Driven by connected source
    node_7_state = node_8_state;  // Driven by connected source
    // EC Timer — wire from Sequence node (enabled internally by sequence steps)
    // FFP Timer — wire from Sequence node (enabled internally by sequence steps)
    // Timer — no input connected, enabled by default
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_1, node_1_state ? HIGH : LOW);   // Relay 1
    digitalWrite(PIN_node_3, node_3_state ? HIGH : LOW);   // Relay 2
    digitalWrite(PIN_node_5, node_5_state ? HIGH : LOW);   // Relay 3
    digitalWrite(PIN_node_7, node_7_state ? HIGH : LOW);   // Relay Output
}


// ────────────────────────────────────────────────────────────────────────────
//  5. CONTROL TASK (PLC Scan Cycle)
// ────────────────────────────────────────────────────────────────────────────
void Control_Task(void *pvParameters) {
    for (;;) {
        readInputs();
        processLogic();
        updateOutputs();
        vTaskDelay(pdMS_TO_TICKS(50));  // 50ms scan cycle
    }
}


// ────────────────────────────────────────────────────────────────────────────
//  6. SETUP
// ────────────────────────────────────────────────────────────────────────────
void setup() {
    Serial.begin(115200);

    node_0_timer = millis();  // Sequence
    pinMode(PIN_node_1, OUTPUT);
    digitalWrite(PIN_node_1, LOW);   // Relay 1 — OFF
    node_2_lastToggle = millis();  // EC Timer
    pinMode(PIN_node_3, OUTPUT);
    digitalWrite(PIN_node_3, LOW);   // Relay 2 — OFF
    node_4_lastToggle = millis();  // FFP Timer
    pinMode(PIN_node_5, OUTPUT);
    digitalWrite(PIN_node_5, LOW);   // Relay 3 — OFF
    pinMode(PIN_node_6, INPUT_PULLDOWN);  // Digital Input
    pinMode(PIN_node_7, OUTPUT);
    digitalWrite(PIN_node_7, LOW);   // Relay Output — OFF
    node_8_lastToggle = millis();  // Timer

    // --- Start Control Task on Core 1 ---
    xTaskCreatePinnedToCore(
        Control_Task,
        "Control_Task",
        4096,
        NULL,
        1,
        &ControlTaskHandle,
        1  // Core 1 for real-time control
    );
}


void loop() {
    // Empty — FreeRTOS Control_Task handles everything
    vTaskDelete(NULL);
}
