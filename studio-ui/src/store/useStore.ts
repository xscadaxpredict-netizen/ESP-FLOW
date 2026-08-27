import { create } from 'zustand';
import {
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  addEdge,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react';

export interface SequenceStep {
  name: string;
  duration: number;
  outputs: Record<string, boolean>; // e.g. { "node_2": true, "node_3": false }
  advanceType?: string;
  advanceNodeId?: string;
}

export type NodeData = {
  label: string;
  type: string;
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
  // Generic catch-all
  [key: string]: any;
};

export type AppNode = Node<NodeData>;

type AppState = {
  nodes: AppNode[];
  edges: Edge[];
  selectedNodeId: string | null;
  projectName: string;
  onNodesChange: OnNodesChange<AppNode>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (node: AppNode) => void;
  removeNode: (nodeId: string) => void;
  updateNodeData: (nodeId: string, data: Partial<NodeData>) => void;
  setSelectedNodeId: (id: string | null) => void;
  setProjectName: (name: string) => void;
  serializeProject: () => any;
  serializeCanvas: () => any;
  loadCanvas: (data: { nodes: AppNode[]; edges: Edge[]; projectName?: string }) => void;
  clearCanvas: () => void;
};

export const useStore = create<AppState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  projectName: 'Untitled Project',

  onNodesChange: (changes: NodeChange<AppNode>[]) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes: EdgeChange[]) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection: Connection) => {
    set({ edges: addEdge(connection, get().edges) });
  },

  addNode: (node: AppNode) => {
    set({ nodes: [...get().nodes, node] });
  },

  removeNode: (nodeId: string) => {
    // Scrub ghost references from all sequence nodes that may reference the deleted node
    const cleanedNodes = get().nodes
      .filter((n) => n.id !== nodeId)
      .map((n) => {
        if (n.data.type === 'sequence' && n.data.steps) {
          const cleanedSteps = n.data.steps.map((step: any) => {
            const cleanedStep = { ...step };
            // Clear advanceNodeId if it points to the deleted node
            if (cleanedStep.advanceNodeId === nodeId) {
              cleanedStep.advanceNodeId = '';
              cleanedStep.advanceType = 'duration';
              cleanedStep.duration = cleanedStep.duration || 1000;
            }
            // Remove the deleted node from step outputs
            if (cleanedStep.outputs && cleanedStep.outputs[nodeId] !== undefined) {
              const { [nodeId]: _removed, ...restOutputs } = cleanedStep.outputs;
              cleanedStep.outputs = restOutputs;
            }
            return cleanedStep;
          });
          return { ...n, data: { ...n.data, steps: cleanedSteps } };
        }
        return n;
      });

    set({
      nodes: cleanedNodes,
      edges: get().edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: get().selectedNodeId === nodeId ? null : get().selectedNodeId,
    });
  },

  updateNodeData: (nodeId: string, data: Partial<NodeData>) => {
    set({
      nodes: get().nodes.map((node) => {
        if (node.id === nodeId) {
          return { ...node, data: { ...node.data, ...data } };
        }
        return node;
      }),
    });
  },

  setSelectedNodeId: (id: string | null) => {
    set({ selectedNodeId: id });
  },

  setProjectName: (name: string) => {
    set({ projectName: name });
  },

  serializeProject: () => {
    const { nodes, edges } = get();
    return {
      version: '5.0',
      hardware: { platform: 'esp32' },
      tasks: nodes.map((n) => ({
        id: n.id,
        type: n.data.type,
        label: n.data.label,
        config: {
          // Digital Input
          gpio: n.data.gpio,
          pullMode: n.data.pullMode,
          activeState: n.data.activeState,
          // Relay Output
          outputType: n.data.outputType,
          i2cChannel: n.data.i2cChannel,
          activeLow: n.data.activeLow,
          // Timer
          onTime: n.data.onTime,
          offTime: n.data.offTime,
          timerType: n.data.timerType,
          // Condition
          logic: n.data.logic,
          // Sequence
          steps: n.data.steps,
          loop: n.data.loop,
        },
      })),
      flow: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
      })),
    };
  },

  serializeCanvas: () => {
    const { nodes, edges, projectName } = get();
    return { projectName, nodes, edges };
  },

  loadCanvas: (data) => {
    set({
      nodes: data.nodes || [],
      edges: data.edges || [],
      projectName: data.projectName || 'Untitled Project',
      selectedNodeId: null,
    });
  },

  clearCanvas: () => {
    set({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      projectName: 'Untitled Project',
    });
  },
}));
