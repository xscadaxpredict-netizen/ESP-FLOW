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
// --- Timers ---
// --- Conditions ---
// --- Sequences ---
const int PIN_node_0 = 10;  // Float Switch Bottom
bool node_0_state = false;
const int PIN_node_1 = 9;  // Float Switch Top
bool node_1_state = false;
const int PIN_node_2 = 5;  // Pump Relay
bool node_2_state = false;
const int PIN_node_3 = 6;  // Valve Relay
bool node_3_state = false;
// Blink Timer
const uint32_t node_4_ON_TIME  = 2000;
const uint32_t node_4_OFF_TIME = 1000;
unsigned long   node_4_lastToggle = 0;
bool            node_4_state = true;  // Starts ON
// One Shot Delay
const uint32_t node_5_ON_TIME  = 5000;
const uint32_t node_5_OFF_TIME = 500;
unsigned long   node_5_lastToggle = 0;
bool            node_5_state = true;  // Starts ON
bool            node_5_done = false;  // Single-shot completion flag
bool node_6_state = false;  // Both Switches (AND)
// EC Process State Machine
enum State_node_7 {
    node_7_STEP_0,
    node_7_STEP_1,
    node_7_STEP_2,
    node_7_IDLE
};
State_node_7 node_7_currentState = node_7_STEP_0;
unsigned long node_7_timer = 0;

// --- Control Task Handle ---
TaskHandle_t ControlTaskHandle;


// ────────────────────────────────────────────────────────────────────────────
//  2. READ INPUTS
// ────────────────────────────────────────────────────────────────────────────
void readInputs() {
    node_0_state = (digitalRead(PIN_node_0) == LOW);   // Float Switch Bottom
    node_1_state = (digitalRead(PIN_node_1) == HIGH);   // Float Switch Top
}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // Blink Timer (Indefinite)
    if (node_4_state) {
        if (now - node_4_lastToggle >= node_4_ON_TIME) {
            node_4_state = false;
            node_4_lastToggle = now;
        }
    } else {
        if (now - node_4_lastToggle >= node_4_OFF_TIME) {
            node_4_state = true;
            node_4_lastToggle = now;
        }
    }
    // One Shot Delay (Single-shot)
    if (!node_5_done) {
        if (node_5_state) {
            // Currently ON → check if ON_TIME elapsed
            if (now - node_5_lastToggle >= node_5_ON_TIME) {
                node_5_state = false;
                node_5_lastToggle = now;
                node_5_done = true;  // One cycle complete, stop
            }
        } else {
            // Currently OFF → check if OFF_TIME elapsed
            if (now - node_5_lastToggle >= node_5_OFF_TIME) {
                node_5_state = true;
                node_5_lastToggle = now;
            }
        }
    }
    // Both Switches (AND)
    node_6_state = (node_0_state && node_1_state);
    // Sequence: EC Process
    switch (node_7_currentState) {
        case node_7_STEP_0:
            // Apply Outputs for step: Fill Tank
            node_2_state = true;
            node_3_state = false;

            // Advance Condition
            if (node_1_state == true) {
                node_7_timer = now;
                node_7_currentState = node_7_STEP_1;
            }
            break;
        case node_7_STEP_1:
            // Apply Outputs for step: Run EC
            node_2_state = false;
            node_3_state = true;

            // Advance Condition
            if (now - node_7_timer >= 30000) {
                node_7_timer = now;
                node_7_currentState = node_7_STEP_2;
            }
            break;
        case node_7_STEP_2:
            // Apply Outputs for step: Drain
            node_2_state = false;
            node_3_state = false;

            // Advance Condition
            if (now - node_7_timer >= 10000) {
                node_7_timer = now;
                node_7_currentState = node_7_STEP_0; // Loop back
            }
            break;
        case node_7_IDLE:
        default:
            break;
    }
    node_2_state = node_4_state;  // Driven by connected source
    // Valve Relay — no input connected, relies on Sequence or keeps state
}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {
    digitalWrite(PIN_node_2, node_2_state ? HIGH : LOW);   // Pump Relay
    digitalWrite(PIN_node_3, node_3_state ? LOW : HIGH);   // Valve Relay (Active LOW)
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

    pinMode(PIN_node_0, INPUT_PULLUP);  // Float Switch Bottom
    pinMode(PIN_node_1, INPUT_PULLDOWN);  // Float Switch Top
    pinMode(PIN_node_2, OUTPUT);
    digitalWrite(PIN_node_2, LOW);   // Pump Relay — OFF
    pinMode(PIN_node_3, OUTPUT);
    digitalWrite(PIN_node_3, HIGH);  // Valve Relay — OFF (Active LOW)
    node_4_lastToggle = millis();  // Blink Timer
    node_5_lastToggle = millis();  // One Shot Delay
    node_7_timer = millis();  // EC Process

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
