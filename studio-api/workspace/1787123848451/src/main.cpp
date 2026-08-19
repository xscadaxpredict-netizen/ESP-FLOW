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
// --- Relay Outputs ---
const int PIN_node_1 = 1;  // Relay Output
bool node_1_state = false;
const int PIN_node_3 = 2;  // Relay Output
bool node_3_state = false;
// --- Timers ---
// Timer
const uint32_t node_0_ON_TIME  = 2000;
const uint32_t node_0_OFF_TIME = 1000;
unsigned long   node_0_lastToggle = 0;
bool            node_0_state = false;  // Output state
bool            node_0_enable = true;  // Enable flag
bool            node_0_running = false; // Internal running state
// --- Conditions ---
bool node_2_state = false;  // Condition (Logic) (NOT)
// --- Sequences ---

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {

}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──
    // Timer (Cyclic / Indefinite)
    if (node_0_enable) {
        if (!node_0_running) {
            node_0_running = true;
            node_0_state = true;
            node_0_lastToggle = now;
        }
        if (node_0_state) {
            if (now - node_0_lastToggle >= node_0_ON_TIME) {
                node_0_state = false;
                node_0_lastToggle = now;
            }
        } else {
            if (now - node_0_lastToggle >= node_0_OFF_TIME) {
                node_0_state = true;
                node_0_lastToggle = now;
            }
        }
    } else {
        node_0_running = false;
        node_0_state = false;
    }
    // ── Step 2: Evaluate Conditions ──
    // Condition (Logic) (NOT)
    node_2_state = !node_0_state;
    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──
    node_1_state = node_0_state;  // Driven by connected source
    node_3_state = node_2_state;  // Driven by connected source
    // Timer — no input connected, enabled by default
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_1, node_1_state ? HIGH : LOW);   // Relay Output
    digitalWrite(PIN_node_3, node_3_state ? HIGH : LOW);   // Relay Output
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

    node_0_lastToggle = millis();  // Timer
    pinMode(PIN_node_1, OUTPUT);
    digitalWrite(PIN_node_1, LOW);   // Relay Output — OFF
    pinMode(PIN_node_3, OUTPUT);
    digitalWrite(PIN_node_3, LOW);   // Relay Output — OFF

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
