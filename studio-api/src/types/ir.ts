export interface HardwareConfig {
  platform: string;
}

// --- Digital Input Node ---
export interface DigitalInputConfig {
  gpio?: number;
  pullMode?: 'INPUT_PULLUP' | 'INPUT_PULLDOWN' | 'INPUT';
  activeState?: 'LOW' | 'HIGH';
}

// --- Relay Output Node ---
export interface RelayOutputConfig {
  gpio?: number;
  outputType?: 'GPIO' | 'I2C_EXPANDER';
  i2cChannel?: number;
  activeLow?: boolean;
}

// --- Timer Node ---
export interface TimerConfig {
  onTime?: number;
  offTime?: number;
  timerType?: 'acyclic' | 'cyclic' | 'ton' | 'tof' | 'single' | 'indefinite';
}

// --- Condition Node ---
export interface ConditionConfig {
  logic?: 'AND' | 'OR' | 'NOT';
}

// --- Sequence Step ---
export interface SequenceStep {
  name: string;
  advanceType: 'duration' | 'node';    // How does this step advance?
  duration: number;                    // ms to stay in this step (if advanceType === 'duration')
  advanceNodeId?: string;              // Node ID to wait for (if advanceType === 'node')
  outputs: Record<string, boolean>;    // { relayNodeId: true/false }
}

// --- Sequence Node ---
export interface SequenceConfig {
  steps?: SequenceStep[];
  loop?: boolean;                      // restart after last step?
}

// Union config — each node type uses the fields it needs
export interface TaskConfig {
  // Digital Input
  gpio?: number;
  pullMode?: 'INPUT_PULLUP' | 'INPUT_PULLDOWN' | 'INPUT';
  activeState?: 'LOW' | 'HIGH';
  // Relay Output
  outputType?: 'GPIO' | 'I2C_EXPANDER';
  i2cChannel?: number;
  activeLow?: boolean;
  // Timer
  onTime?: number;
  offTime?: number;
  timerType?: 'acyclic' | 'cyclic' | 'ton' | 'tof' | 'single' | 'indefinite';
  // Condition
  logic?: 'AND' | 'OR' | 'NOT';
  // Sequence
  steps?: SequenceStep[];
  loop?: boolean;
}

export interface TaskNode {
  id: string;
  type: string;  // 'digital_input' | 'relay_output' | 'timer' | 'condition' | 'sequence'
  label: string;
  config: TaskConfig;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface ProjectIR {
  version: string;
  hardware: HardwareConfig;
  tasks: TaskNode[];
  flow: FlowEdge[];
}
