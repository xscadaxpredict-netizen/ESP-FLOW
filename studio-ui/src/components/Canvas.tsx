import React, { useCallback, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  MiniMap,
  ReactFlowProvider,
  Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useStore } from '../store/useStore';
import { CustomNode } from '../nodes/CustomNode';
import { ZoomToolbar } from './ZoomToolbar';

const nodeTypes = {
  custom: CustomNode,
};

let id = 0;
const getId = () => `node_${id++}`;

// Call this after loading a project to prevent ID collisions
export const syncNodeIdCounter = (nodes: any[]) => {
  let maxId = 0;
  for (const node of nodes) {
    const match = node.id?.match(/^node_(\d+)$/);
    if (match) {
      maxId = Math.max(maxId, parseInt(match[1], 10));
    }
  }
  id = maxId + 1;
};

function CanvasInner() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    setSelectedNodeId,
  } = useStore();

  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow/type');
      const label = event.dataTransfer.getData('application/reactflow/label');

      if (typeof type === 'undefined' || !type) {
        return;
      }

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const data: any = { label, type };
      
      // Setup defaults based on node type
      if (type === 'timer') {
        data.timerType = 'cyclic';
        data.onTime = 1000;
        data.offTime = 1000;
      } else if (type === 'digital_input') {
        data.pullMode = 'INPUT_PULLUP';
        data.activeState = 'LOW';
      } else if (type === 'relay_output') {
        data.outputType = 'GPIO';
        data.activeLow = false;
      } else if (type === 'condition') {
        data.logic = 'AND';
      } else if (type === 'sequence') {
        data.loop = false;
        data.steps = [];
      }

      const newNode: any = {
        id: getId(),
        type: 'custom',
        position,
        data,
      };

      addNode(newNode);
    },
    [reactFlowInstance, addNode],
  );

  const onNodeClick = (_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  };

  const onPaneClick = () => {
    setSelectedNodeId(null);
  };

  return (
    <div className="canvas-container" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={setReactFlowInstance}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ maxZoom: 1 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="rgba(255,255,255,0.06)" gap={24} size={1.5} />
        <MiniMap
          nodeColor={() => '#3b82f6'}
          maskColor="rgba(0, 0, 0, 0.65)"
          style={{
            background: 'rgba(23, 25, 33, 0.85)',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
          pannable
          zoomable
        />
      </ReactFlow>
      <ZoomToolbar />
    </div>
  );
}

export const Canvas: React.FC = () => {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
};
