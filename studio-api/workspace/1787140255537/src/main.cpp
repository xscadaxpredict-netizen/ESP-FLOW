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
const int PIN_node_5 = 10;  // L1-Top
bool node_5_state = false;
const int PIN_node_6 = 9;  // L2-Bottom
bool node_6_state = false;
// --- Relay Outputs ---
const int PIN_node_8 = 1;  // RSP
bool node_8_state = false;
const int PIN_node_10 = 45;  // AIB
bool node_10_state = false;
const int PIN_node_16 = 2;  // EC
bool node_16_state = false;
const int PIN_node_18 = 41;  // EC+
bool node_18_state = false;
const int PIN_node_19 = 42;  // EC-
bool node_19_state = false;
// --- Timers ---
// Timer 2
const uint32_t node_11_ON_TIME  = 60000;
const uint32_t node_11_OFF_TIME = 60000;
unsigned long   node_11_lastToggle = 0;
bool            node_11_state = false;  // Output state
bool            node_11_enable = true;  // Enable flag
bool            node_11_running = false; // Internal running state
// Timer EC
const uint32_t node_13_ON_TIME  = 120000;
const uint32_t node_13_OFF_TIME = 1000;
unsigned long   node_13_lastToggle = 0;
bool            node_13_state = false;  // Output state
bool            node_13_enable = true;  // Enable flag
bool            node_13_running = false; // Internal running state
bool            node_13_done = false;  // Completion flag
// Timer AIB
const uint32_t node_14_ON_TIME  = 60000;
const uint32_t node_14_OFF_TIME = 60000;
unsigned long   node_14_lastToggle = 0;
bool            node_14_state = false;  // Output state
bool            node_14_enable = true;  // Enable flag
bool            node_14_running = false; // Internal running state
bool            node_14_done = false;  // Completion flag
// --- Conditions ---
bool node_7_state = false;  // Condition RSP (AND)
bool node_12_state = false;  // Condition RSP off (OR)
bool node_17_state = false;  // Condition 3 (AND)
bool node_20_state = false;  // Condition 4 (NOT)
bool node_21_state = false;  // Condition 5 (AND)
bool node_23_state = false;  // Condition 10 (NOT)
// --- Sequences ---
// Sequence State Machine
enum State_node_15 {
    node_15_STEP_0,
    node_15_STEP_1,
    node_15_STEP_2,
    node_15_STEP_3,
    node_15_IDLE
};
State_node_15 node_15_currentState = node_15_STEP_0;
unsigned long node_15_timer = 0;

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_5_state = (digitalRead(PIN_node_5) == LOW);   // L1-Top
    node_6_state = (digitalRead(PIN_node_6) == LOW);   // L2-Bottom
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──
    // Timer 2 (Cyclic / Indefinite)
    if (node_11_enable) {
        if (!node_11_running) {
            node_11_running = true;
            node_11_state = true;
            node_11_lastToggle = now;
        }
        if (node_11_state) {
            if (now - node_11_lastToggle >= node_11_ON_TIME) {
                node_11_state = false;
                node_11_lastToggle = now;
            }
        } else {
            if (now - node_11_lastToggle >= node_11_OFF_TIME) {
                node_11_state = true;
                node_11_lastToggle = now;
            }
        }
    } else {
        node_11_running = false;
        node_11_state = false;
    }
    // Timer EC (Acyclic / Single-shot)
    if (node_13_enable) {
        if (!node_13_running) {
            node_13_running = true;
            node_13_done = false;
            node_13_state = true;
            node_13_lastToggle = now;
        }
        if (!node_13_done) {
            if (now - node_13_lastToggle >= node_13_ON_TIME) {
                node_13_state = false;
                node_13_done = true;  // One cycle complete, stop
            }
        }
    } else {
        node_13_running = false;
        node_13_state = false;
        node_13_done = false;
    }
    // Timer AIB (Acyclic / Single-shot)
    if (node_14_enable) {
        if (!node_14_running) {
            node_14_running = true;
            node_14_done = false;
            node_14_state = true;
            node_14_lastToggle = now;
        }
        if (!node_14_done) {
            if (now - node_14_lastToggle >= node_14_ON_TIME) {
                node_14_state = false;
                node_14_done = true;  // One cycle complete, stop
            }
        }
    } else {
        node_14_running = false;
        node_14_state = false;
        node_14_done = false;
    }
    // ── Step 2: Evaluate Conditions ──
    // Condition RSP (AND)
    node_7_state = (node_5_state && node_6_state);
    // Condition RSP off (OR)
    node_12_state = (node_5_state || node_6_state);
    // Condition 3 (AND)
    node_17_state = (node_11_state && node_13_state);
    // Condition 4 (NOT)
    node_20_state = !node_11_state;
    // Condition 5 (AND)
    node_21_state = (node_20_state && node_13_state);
    // Condition 10 (NOT)
    node_23_state = !node_12_state;
    // ── Step 3: Evaluate Sequences (State Machines) ──
    // Sequence: Sequence
    switch (node_15_currentState) {
        case node_15_STEP_0:
            // Apply Outputs for step: Step 1
            node_8_state = false;
            node_10_state = false;
            node_13_enable = false;
            node_14_enable = false;

            // Advance Condition
            if (node_7_state == true) {
                node_15_timer = now;
                node_15_currentState = node_15_STEP_1;
            }
            break;
        case node_15_STEP_1:
            // Apply Outputs for step: Step 2
            node_8_state = true;
            node_10_state = false;
            node_13_enable = false;
            node_14_enable = false;

            // Advance Condition
            if (node_23_state == true) {
                node_15_timer = now;
                node_15_currentState = node_15_STEP_2;
            }
            break;
        case node_15_STEP_2:
            // Apply Outputs for step: Step 3
            node_8_state = false;
            node_10_state = true;
            node_13_enable = true;
            node_14_enable = false;

            // Advance Condition
            if (node_5_state == true) {
                node_15_timer = now;
                node_15_currentState = node_15_STEP_3;
            }
            break;
        case node_15_STEP_3:
            // Apply Outputs for step: Step 4
            node_8_state = false;
            node_10_state = false;
            node_13_enable = false;
            node_14_enable = true;

            // Advance Condition
            if (node_6_state == true) {
                node_15_timer = now;
                node_15_currentState = node_15_STEP_0; // Loop back
            }
            break;
        case node_15_IDLE:
        default:
            break;
    }
    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──
    // RSP — wire from Sequence node (controlled internally by sequence steps)
    node_10_state = node_10_state || node_14_state;  // Merged: Sequence + external source
    node_16_state = node_13_state;  // Driven by connected source
    node_18_state = node_17_state;  // Driven by connected source
    node_19_state = node_21_state;  // Driven by connected source
    node_11_enable = node_13_state;  // Driven by connected source
    // Timer EC — wire from Sequence node (enabled internally by sequence steps)
    // Timer AIB — wire from Sequence node (enabled internally by sequence steps)
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_8, node_8_state ? HIGH : LOW);   // RSP
    digitalWrite(PIN_node_10, node_10_state ? HIGH : LOW);   // AIB
    digitalWrite(PIN_node_16, node_16_state ? HIGH : LOW);   // EC
    digitalWrite(PIN_node_18, node_18_state ? HIGH : LOW);   // EC+
    digitalWrite(PIN_node_19, node_19_state ? HIGH : LOW);   // EC-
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

    pinMode(PIN_node_5, INPUT_PULLUP);  // L1-Top
    pinMode(PIN_node_6, INPUT_PULLUP);  // L2-Bottom
    pinMode(PIN_node_8, OUTPUT);
    digitalWrite(PIN_node_8, LOW);   // RSP — OFF
    pinMode(PIN_node_10, OUTPUT);
    digitalWrite(PIN_node_10, LOW);   // AIB — OFF
    node_11_lastToggle = millis();  // Timer 2
    node_13_lastToggle = millis();  // Timer EC
    node_14_lastToggle = millis();  // Timer AIB
    node_15_timer = millis();  // Sequence
    pinMode(PIN_node_16, OUTPUT);
    digitalWrite(PIN_node_16, LOW);   // EC — OFF
    pinMode(PIN_node_18, OUTPUT);
    digitalWrite(PIN_node_18, LOW);   // EC+ — OFF
    pinMode(PIN_node_19, OUTPUT);
    digitalWrite(PIN_node_19, LOW);   // EC- — OFF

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
