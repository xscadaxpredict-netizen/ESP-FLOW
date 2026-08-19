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
const int PIN_node_1 = 10;  // L1 (top)
bool node_1_state = false;
const int PIN_node_17 = 9;  // L2 (bottom)
bool node_17_state = false;
// --- Relay Outputs ---
const int PIN_node_9 = 2;  // EC
bool node_9_state = false;
const int PIN_node_13 = 41;  // EC+
bool node_13_state = false;
const int PIN_node_16 = 42;  // EC-
bool node_16_state = false;
const int PIN_node_19 = 1;  // RSP
bool node_19_state = false;
// --- Timers ---
// Timer 1
const uint32_t node_8_ON_TIME  = 120000;
const uint32_t node_8_OFF_TIME = 1000;
unsigned long   node_8_lastToggle = 0;
bool            node_8_state = false;  // Output state
bool            node_8_enable = true;  // Enable flag
bool            node_8_running = false; // Internal running state
bool            node_8_done = false;  // Completion flag
// Timer 2
const uint32_t node_10_ON_TIME  = 60000;
const uint32_t node_10_OFF_TIME = 60000;
unsigned long   node_10_lastToggle = 0;
bool            node_10_state = false;  // Output state
bool            node_10_enable = true;  // Enable flag
bool            node_10_running = false; // Internal running state
// --- Conditions ---
bool node_7_state = false;  // Condition 1 (NOT)
bool node_12_state = false;  // Condition (Logic) (AND)
bool node_14_state = false;  // Condition (Logic) (NOT)
bool node_15_state = false;  // Condition (Logic) (AND)
bool node_18_state = false;  // Condition (Logic) (AND)
// --- Sequences ---

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_1_state = (digitalRead(PIN_node_1) == LOW);   // L1 (top)
    node_17_state = (digitalRead(PIN_node_17) == LOW);   // L2 (bottom)
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──
    // Timer 1 (Acyclic / Single-shot)
    if (node_8_enable) {
        if (!node_8_running) {
            node_8_running = true;
            node_8_done = false;
            node_8_state = true;
            node_8_lastToggle = now;
        }
        if (!node_8_done) {
            if (now - node_8_lastToggle >= node_8_ON_TIME) {
                node_8_state = false;
                node_8_done = true;  // One cycle complete, stop
            }
        }
    } else {
        node_8_running = false;
        node_8_state = false;
        node_8_done = false;
    }
    // Timer 2 (Cyclic / Indefinite)
    if (node_10_enable) {
        if (!node_10_running) {
            node_10_running = true;
            node_10_state = true;
            node_10_lastToggle = now;
        }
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
    } else {
        node_10_running = false;
        node_10_state = false;
    }
    // ── Step 2: Evaluate Conditions ──
    // Condition 1 (NOT)
    node_7_state = !node_1_state;
    // Condition (Logic) (AND)
    node_12_state = (node_8_state && node_10_state);
    // Condition (Logic) (NOT)
    node_14_state = !node_10_state;
    // Condition (Logic) (AND)
    node_15_state = (node_8_state && node_14_state);
    // Condition (Logic) (AND)
    node_18_state = (node_1_state && node_17_state);
    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──
    node_9_state = node_8_state;  // Driven by connected source
    node_13_state = node_12_state;  // Driven by connected source
    node_16_state = node_15_state;  // Driven by connected source
    node_19_state = node_18_state;  // Driven by connected source
    node_8_enable = node_7_state;  // Driven by connected source
    node_10_enable = node_8_state;  // Driven by connected source
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_9, node_9_state ? HIGH : LOW);   // EC
    digitalWrite(PIN_node_13, node_13_state ? HIGH : LOW);   // EC+
    digitalWrite(PIN_node_16, node_16_state ? HIGH : LOW);   // EC-
    digitalWrite(PIN_node_19, node_19_state ? HIGH : LOW);   // RSP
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

    pinMode(PIN_node_1, INPUT_PULLUP);  // L1 (top)
    node_8_lastToggle = millis();  // Timer 1
    pinMode(PIN_node_9, OUTPUT);
    digitalWrite(PIN_node_9, LOW);   // EC — OFF
    node_10_lastToggle = millis();  // Timer 2
    pinMode(PIN_node_13, OUTPUT);
    digitalWrite(PIN_node_13, LOW);   // EC+ — OFF
    pinMode(PIN_node_16, OUTPUT);
    digitalWrite(PIN_node_16, LOW);   // EC- — OFF
    pinMode(PIN_node_17, INPUT_PULLUP);  // L2 (bottom)
    pinMode(PIN_node_19, OUTPUT);
    digitalWrite(PIN_node_19, LOW);   // RSP — OFF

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
