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
const int PIN_node_0 = 9;  // Float 1
bool node_0_state = false;
const int PIN_node_1 = 10;  // Float 2
bool node_1_state = false;
const int PIN_node_5 = 8;  // Float 3
bool node_5_state = false;
// --- Relay Outputs ---
const int PIN_node_4 = 1;  // Relay 1
bool node_4_state = false;
const int PIN_node_6 = 2;  // Relay 2
bool node_6_state = false;
// --- Timers ---
// --- Conditions ---
bool node_2_state = false;  // condition 1 (AND)
// --- Sequences ---
// Sequence State Machine
enum State_node_3 {
    node_3_STEP_0,
    node_3_STEP_1,
    node_3_STEP_2,
    node_3_IDLE
};
State_node_3 node_3_currentState = node_3_STEP_0;
unsigned long node_3_timer = 0;

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_0_state = (digitalRead(PIN_node_0) == HIGH);  // Float 1
    node_1_state = (digitalRead(PIN_node_1) == HIGH);  // Float 2
    node_5_state = (digitalRead(PIN_node_5) == HIGH);  // Float 3
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 2: Evaluate Conditions ──
    // condition 1 (AND)
    node_2_state = (node_0_state && node_1_state);
    // ── Step 3: Evaluate Sequences (State Machines) ──
    // Sequence: Sequence
    switch (node_3_currentState) {
        case node_3_STEP_0:
            // Apply Outputs for step: Step 1
            node_4_state = false;
            node_6_state = false;

            // Advance Condition
            if (node_2_state == true) {
                node_3_timer = now;
                node_3_currentState = node_3_STEP_1;
            }
            break;
        case node_3_STEP_1:
            // Apply Outputs for step: Step 2
            node_4_state = true;
            node_6_state = false;

            // Advance Condition
            if (node_5_state == true) {
                node_3_timer = now;
                node_3_currentState = node_3_STEP_2;
            }
            break;
        case node_3_STEP_2:
            // Apply Outputs for step: Step 3
            node_4_state = false;
            node_6_state = true;

            // Advance Condition
            if (now - node_3_timer >= 20000) {
                node_3_timer = now;
                node_3_currentState = node_3_STEP_0; // Loop back
            }
            break;
        case node_3_IDLE:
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
    digitalWrite(PIN_node_4, node_4_state ? HIGH : LOW);   // Relay 1
    digitalWrite(PIN_node_6, node_6_state ? HIGH : LOW);   // Relay 2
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

    pinMode(PIN_node_0, INPUT_PULLDOWN);  // Float 1
    pinMode(PIN_node_1, INPUT_PULLDOWN);  // Float 2
    node_3_timer = millis();  // Sequence
    pinMode(PIN_node_4, OUTPUT);
    digitalWrite(PIN_node_4, LOW);   // Relay 1 — OFF
    pinMode(PIN_node_5, INPUT_PULLDOWN);  // Float 3
    pinMode(PIN_node_6, OUTPUT);
    digitalWrite(PIN_node_6, LOW);   // Relay 2 — OFF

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
