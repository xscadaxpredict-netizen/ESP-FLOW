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
const int PIN_node_2 = 0;  // Digital Input
bool node_2_state = false;

// --- Relay Outputs ---
const int PIN_node_3 = 0;  // Relay Output
bool node_3_state = false;

// --- Timers ---
// Timer
const uint32_t node_1_ON_TIME  = 1000;
const uint32_t node_1_OFF_TIME = 1000;
unsigned long   node_1_lastToggle = 0;
bool            node_1_state = true;  // Starts ON

// --- Conditions ---

// --- Sequences ---
// Sequence State Machine
enum State_node_0 {
    node_0_STEP_0,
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
    node_2_state = (digitalRead(PIN_node_2) == HIGH);  // Digital Input
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──
    // Timer (Indefinite)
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

    // ── Step 2: Evaluate Conditions ──

    // ── Step 3: Evaluate Sequences (State Machines) ──
    // Sequence: Sequence
    switch (node_0_currentState) {
        case node_0_STEP_0:
            // Apply Outputs for step: Step 1
                        node_3_state = false;
            
            // Advance Condition
                        if (now - node_0_timer >= 1000) {
                            node_0_timer = now;
                                                node_0_currentState = node_0_IDLE;
                                            }
            break;
        case node_0_IDLE:
        default:
            break;
    }

    // ── Step 4: Propagate Flow Edges to Relay Outputs (Overrides) ──
    // Relay Output — no input connected, relies on Sequence or keeps state
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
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

    // --- Initialize Digital Inputs ---
    pinMode(PIN_node_2, INPUT_PULLUP);  // Digital Input

    // --- Initialize Relay Outputs ---
    pinMode(PIN_node_3, OUTPUT);
    digitalWrite(PIN_node_3, LOW);   // Relay Output — OFF

    // --- Initialize Timers & Sequences ---
    node_1_lastToggle = millis();  // Timer
    node_0_timer = millis();  // Sequence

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
