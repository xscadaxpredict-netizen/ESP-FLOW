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
const int PIN_node_0 = 10;  // RSP Float
bool node_0_state = false;
// --- Relay Outputs ---
const int PIN_node_3 = 1;  // RSP
bool node_3_state = false;
// --- Timers ---
// Timer
const uint32_t node_1_ON_TIME  = 10000;
const uint32_t node_1_OFF_TIME = 5000;
unsigned long   node_1_lastToggle = 0;
bool            node_1_state = false;  // Output state
bool            node_1_enable = true;  // Enable flag
bool            node_1_running = false; // Internal running state
// --- Conditions ---
bool node_2_state = false;  // Condition (Logic) (AND)
// --- Sequences ---

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_0_state = (digitalRead(PIN_node_0) == HIGH);  // RSP Float
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──
    // Timer (Indefinite)
    if (node_1_enable) {
        if (!node_1_running) {
            node_1_running = true;
            node_1_state = true;
            node_1_lastToggle = now;
        }
        if (node_1_state) {
            if (now - node_1_lastToggle >= node_1_ON_TIME) {
                node_1_state = false;
                node_1_lastToggle = now;
            }
        } else {
            if (now - node_1_lastToggle >= node_1_OFF_TIME) {
                node_1_state = true;
                node_1_lastToggle = now;
            }
        }
    } else {
        node_1_running = false;
        node_1_state = false;
    }
    // ── Step 2: Evaluate Conditions ──
    // Condition (Logic) (AND)
    node_2_state = (node_0_state && node_1_state);
    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──
    node_3_state = node_2_state;  // Driven by connected source
    // Timer — no input connected, enabled by default
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_3, node_3_state ? HIGH : LOW);   // RSP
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

    pinMode(PIN_node_0, INPUT_PULLDOWN);  // RSP Float
    node_1_lastToggle = millis();  // Timer
    pinMode(PIN_node_3, OUTPUT);
    digitalWrite(PIN_node_3, LOW);   // RSP — OFF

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
