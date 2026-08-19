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
const int PIN_node_1 = 10;  // L1
bool node_1_state = false;
const int PIN_node_2 = 9;  // L2
bool node_2_state = false;
// --- Relay Outputs ---
const int PIN_node_4 = 1;  // RSP
bool node_4_state = false;
// --- Timers ---
// --- Conditions ---
bool node_3_state = false;  // Condition (Logic) (AND)
// --- Sequences ---

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_1_state = (digitalRead(PIN_node_1) == LOW);   // L1
    node_2_state = (digitalRead(PIN_node_2) == LOW);   // L2
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 2: Evaluate Conditions ──
    // Condition (Logic) (AND)
    node_3_state = (node_1_state && node_2_state);
    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──
    node_4_state = node_3_state;  // Driven by connected source
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_4, node_4_state ? HIGH : LOW);   // RSP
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

    pinMode(PIN_node_1, INPUT_PULLUP);  // L1
    pinMode(PIN_node_2, INPUT_PULLDOWN);  // L2
    pinMode(PIN_node_4, OUTPUT);
    digitalWrite(PIN_node_4, LOW);   // RSP — OFF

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
