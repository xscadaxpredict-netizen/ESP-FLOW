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
const int PIN_node_4 = 10;  // Float 1
bool node_4_state = false;
const int PIN_node_5 = 9;  // Float 2
bool node_5_state = false;
const int PIN_node_8 = 8;  // RSP Float
bool node_8_state = false;
// --- Relay Outputs ---
const int PIN_node_7 = 1;  // RSP Relay
bool node_7_state = false;
const int PIN_node_9 = 2;  // EC Relay
bool node_9_state = false;
// --- Timers ---
// Timer
const uint32_t node_10_ON_TIME  = 15000;
const uint32_t node_10_OFF_TIME = 10000;
unsigned long   node_10_lastToggle = 0;
bool            node_10_state = true;  // Starts ON
// --- Conditions ---
bool node_6_state = false;  // rsp logic (AND)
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
    node_4_state = (digitalRead(PIN_node_4) == HIGH);  // Float 1
    node_5_state = (digitalRead(PIN_node_5) == HIGH);  // Float 2
    node_8_state = (digitalRead(PIN_node_8) == HIGH);  // RSP Float
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──
    // Timer (Indefinite)
    if (node_10_state) {
        if (now - node_10_lastToggle >= node_10_ON_TIME) {
            node_10_state = false;
            node_10_lastToggle = now;
        }
    } else {
        if (now - node_10_lastToggle >= node_10_OFF_TIME) {
            node_10_state = true;
            node_10_lastToggle = now;
        }
    }
    // ── Step 2: Evaluate Conditions ──
    // rsp logic (AND)
    node_6_state = (node_4_state && node_5_state);
    // ── Step 3: Evaluate Sequences (State Machines) ──
    // Sequence: Sequence
    switch (node_3_currentState) {
        case node_3_STEP_0:
            // Apply Outputs for step: Step 1
            node_7_state = false;
            node_9_state = false;

            // Advance Condition
            if (node_6_state == true) {
                node_3_timer = now;
                node_3_currentState = node_3_STEP_1;
            }
            break;
        case node_3_STEP_1:
            // Apply Outputs for step: Step 2
            node_7_state = true;
            node_9_state = false;

            // Advance Condition
            if (node_8_state == true) {
                node_3_timer = now;
                node_3_currentState = node_3_STEP_2;
            }
            break;
        case node_3_STEP_2:
            // Apply Outputs for step: Step 3
            node_7_state = false;
            node_9_state = true;

            // Advance Condition
            if (now - node_3_timer >= 60000) {
                node_3_timer = now;
                node_3_currentState = node_3_STEP_0; // Loop back
            }
            break;
        case node_3_IDLE:
        default:
            break;
    }
    // ── Step 4: Propagate Flow Edges to Relay Outputs (Overrides) ──
    // Ignored wire from Sequence node (relays are controlled internally by sequence steps)
    // Ignored wire from Sequence node (relays are controlled internally by sequence steps)
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_7, node_7_state ? HIGH : LOW);   // RSP Relay
    digitalWrite(PIN_node_9, node_9_state ? HIGH : LOW);   // EC Relay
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

    node_3_timer = millis();  // Sequence
    pinMode(PIN_node_4, INPUT_PULLDOWN);  // Float 1
    pinMode(PIN_node_5, INPUT_PULLDOWN);  // Float 2
    pinMode(PIN_node_7, OUTPUT);
    digitalWrite(PIN_node_7, LOW);   // RSP Relay — OFF
    pinMode(PIN_node_8, INPUT_PULLDOWN);  // RSP Float
    pinMode(PIN_node_9, OUTPUT);
    digitalWrite(PIN_node_9, LOW);   // EC Relay — OFF
    node_10_lastToggle = millis();  // Timer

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
