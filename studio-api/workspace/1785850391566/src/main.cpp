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

const int PIN_node_1 = 10;  // RSP Float Switch Bottom
bool node_1_state = false;

const int PIN_node_6 = 9;  // RSP Float Switch Top
bool node_6_state = false;


// --- Relay Outputs ---


const int PIN_node_4 = 1;  // RSP Relay

bool node_4_state = false;


const int PIN_node_5 = 2;  // EC Relay

bool node_5_state = false;


// --- Timers ---

// Timer
const uint32_t node_3_ON_TIME  = 30000;
const uint32_t node_3_OFF_TIME = 5000;
unsigned long   node_3_lastToggle = 0;
bool            node_3_state = true;  // Starts ON



// --- Conditions ---

bool node_2_state = false;  // RSP Condition (OR)


// --- Sequences ---

// Sequence State Machine
enum State_node_0 {


    node_0_STEP_0,

    node_0_STEP_1,

    node_0_STEP_2,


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


    node_1_state = (digitalRead(PIN_node_1) == HIGH);  // RSP Float Switch Bottom



    node_6_state = (digitalRead(PIN_node_6) == HIGH);  // RSP Float Switch Top


}


// ────────────────────────────────────────────────────────────────────────────
//  3. PROCESS LOGIC
// ────────────────────────────────────────────────────────────────────────────
void processLogic() {
    unsigned long now = millis();

    // ── Step 1: Evaluate Timers ──


    // Timer (Indefinite)
    if (node_3_state) {
        if (now - node_3_lastToggle >= node_3_ON_TIME) {
            node_3_state = false;
            node_3_lastToggle = now;
        }
    } else {
        if (now - node_3_lastToggle >= node_3_OFF_TIME) {
            node_3_state = true;
            node_3_lastToggle = now;
        }
    }



    // ── Step 2: Evaluate Conditions ──

    {
        // RSP Condition (OR)

        node_2_state = (node_1_state || node_3_state);

    }


    // ── Step 3: Evaluate Sequences (State Machines) ──

    // Sequence: Sequence
    switch (node_0_currentState) {


        case node_0_STEP_0:
            // Apply Outputs for step: Step 1
            
            node_4_state = false;
            
            node_5_state = false;
            

            // Advance Condition
            
            if (node_2_state == true) {
            
                node_0_timer = now;
                
                node_0_currentState = node_0_STEP_1;
                
            }
            break;

        case node_0_STEP_1:
            // Apply Outputs for step: Step 2
            
            node_4_state = true;
            
            node_5_state = false;
            

            // Advance Condition
            
            if (node_6_state == true) {
            
                node_0_timer = now;
                
                node_0_currentState = node_0_STEP_2;
                
            }
            break;

        case node_0_STEP_2:
            // Apply Outputs for step: Step 3
            
            node_4_state = false;
            
            node_5_state = true;
            

            // Advance Condition
            
            if (now - node_0_timer >= 30000) {
            
                node_0_timer = now;
                
                
                node_0_currentState = node_0_STEP_0; // Loop back
                
                
            }
            break;


        case node_0_IDLE:
        default:
            break;
    }


    // ── Step 4: Propagate Flow Edges to Relay Outputs (Overrides) ──

    {

        // RSP Relay — no input connected, relies on Sequence or keeps state

    }

    {

        // EC Relay — no input connected, relies on Sequence or keeps state

    }

}


// ────────────────────────────────────────────────────────────────────────────
//  4. UPDATE OUTPUTS
// ────────────────────────────────────────────────────────────────────────────
void updateOutputs() {



    digitalWrite(PIN_node_4, node_4_state ? HIGH : LOW);   // RSP Relay





    digitalWrite(PIN_node_5, node_5_state ? HIGH : LOW);   // EC Relay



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

    pinMode(PIN_node_1, INPUT_PULLDOWN);  // RSP Float Switch Bottom

    pinMode(PIN_node_6, INPUT_PULLDOWN);  // RSP Float Switch Top


    // --- Initialize Relay Outputs ---


    pinMode(PIN_node_4, OUTPUT);

    digitalWrite(PIN_node_4, LOW);   // RSP Relay — OFF




    pinMode(PIN_node_5, OUTPUT);

    digitalWrite(PIN_node_5, LOW);   // EC Relay — OFF




    // --- Initialize Timers & Sequences ---

    node_3_lastToggle = millis();  // Timer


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
