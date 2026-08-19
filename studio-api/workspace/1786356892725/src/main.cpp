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
const int PIN_node_10 = 10;  // Float 1
bool node_10_state = false;
const int PIN_node_11 = 9;  // Float 2
bool node_11_state = false;
const int PIN_node_16 = 7;  // Float 3
bool node_16_state = false;
// --- Relay Outputs ---
const int PIN_node_12 = 0;  // Relay 1
bool node_12_state = false;
const int PIN_node_14 = 0;  // Relay 2
bool node_14_state = false;
// --- Timers ---
// --- Conditions ---
bool node_13_state = false;  // Condition 1 (AND)
// --- Sequences ---
// Sequence State Machine
enum State_node_9 {
    node_9_STEP_0,
    node_9_STEP_1,
    node_9_STEP_2,
    node_9_IDLE
};
State_node_9 node_9_currentState = node_9_STEP_0;
unsigned long node_9_timer = 0;

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_10_state = (digitalRead(PIN_node_10) == HIGH);  // Float 1
    node_11_state = (digitalRead(PIN_node_11) == HIGH);  // Float 2
    node_16_state = (digitalRead(PIN_node_16) == HIGH);  // Float 3
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 2: Evaluate Conditions ──
    // Condition 1 (AND)
    node_13_state = (node_10_state && node_11_state);
    // ── Step 3: Evaluate Sequences (State Machines) ──
    // Sequence: Sequence
    switch (node_9_currentState) {
        case node_9_STEP_0:
            // Apply Outputs for step: Step 1
            node_12_state = false;
            node_14_state = false;

            // Advance Condition
            if (node_13_state == true) {
                node_9_timer = now;
                node_9_currentState = node_9_STEP_1;
            }
            break;
        case node_9_STEP_1:
            // Apply Outputs for step: Step 2
            node_12_state = true;
            node_14_state = false;

            // Advance Condition
            if (node_16_state == true) {
                node_9_timer = now;
                node_9_currentState = node_9_STEP_2;
            }
            break;
        case node_9_STEP_2:
            // Apply Outputs for step: Step 3
            node_12_state = false;
            node_14_state = true;

            // Advance Condition
            if (now - node_9_timer >= 20000) {
                node_9_timer = now;
                node_9_currentState = node_9_STEP_0; // Loop back
            }
            break;
        case node_9_IDLE:
        default:
            break;
    }
    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──
    // Relay 1 — wire from Sequence node (controlled internally by sequence steps)
    // Relay 2 — wire from Sequence node (controlled internally by sequence steps)
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_12, node_12_state ? HIGH : LOW);   // Relay 1
    digitalWrite(PIN_node_14, node_14_state ? HIGH : LOW);   // Relay 2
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

    node_9_timer = millis();  // Sequence
    pinMode(PIN_node_10, INPUT_PULLDOWN);  // Float 1
    pinMode(PIN_node_11, INPUT_PULLDOWN);  // Float 2
    pinMode(PIN_node_12, OUTPUT);
    digitalWrite(PIN_node_12, LOW);   // Relay 1 — OFF
    pinMode(PIN_node_14, OUTPUT);
    digitalWrite(PIN_node_14, LOW);   // Relay 2 — OFF
    pinMode(PIN_node_16, INPUT_PULLDOWN);  // Float 3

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
