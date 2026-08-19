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
const int PIN_node_0 = 10;  // Float 1
bool node_0_state = false;
const int PIN_node_1 = 9;  // Float 2
bool node_1_state = false;

// --- Relay Outputs ---
const int PIN_node_3 = 1;  // RSP Relay
bool node_3_state = false;

// --- Timers ---

// --- Conditions ---
bool node_2_state = false;  // RSP Condition (AND)

// --- Sequences ---


// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_0_state = (digitalRead(PIN_node_0) == HIGH);  // Float 1
    node_1_state = (digitalRead(PIN_node_1) == HIGH);  // Float 2
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──

    // ── Step 2: Evaluate Conditions ──
    // RSP Condition (AND)
    node_2_state = (node_0_state && node_1_state);

    // ── Step 3: Evaluate Sequences (State Machines) ──

    // ── Step 4: Propagate Flow Edges to Relay Outputs (Overrides) ──
    node_3_state = node_2_state;  // Driven by connected source
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_3, node_3_state ? HIGH : LOW);   // RSP Relay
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

    // --- Initialize Digital Inputs ---
    pinMode(PIN_node_0, INPUT_PULLDOWN);  // Float 1
    pinMode(PIN_node_1, INPUT_PULLDOWN);  // Float 2

    // --- Initialize Relay Outputs ---
    pinMode(PIN_node_3, OUTPUT);
    digitalWrite(PIN_node_3, LOW);   // RSP Relay — OFF

    // --- Initialize Timers & Sequences ---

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
