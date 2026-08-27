import React, { useState } from 'react';
import { useStore, AppNode, SequenceStep } from '../store/useStore';
import { Play, PanelRightClose, PanelRightOpen, Trash2, Plus, ChevronDown, ChevronRight, ArrowUp, ArrowDown, PlusCircle } from 'lucide-react';

// ─── Per-node-type property editors ────────────────────────────────────────

const DigitalInputProps: React.FC<{ nodeId: string; data: any; update: Function; allNodes: AppNode[] }> = ({ nodeId, data, update }) => (
  <>
    <div className="form-group">
      <label>GPIO Pin</label>
      <input
        type="number"
        value={data.gpio ?? ''}
        onChange={(e) => update(nodeId, { gpio: parseInt(e.target.value, 10) })}
        placeholder="e.g. 4"
      />
    </div>
    <div className="form-group">
      <label>Pull Mode</label>
      <select
        value={data.pullMode || 'INPUT_PULLUP'}
        onChange={(e) => update(nodeId, { pullMode: e.target.value })}
      >
        <option value="INPUT_PULLUP">Pull-Up</option>
        <option value="INPUT_PULLDOWN">Pull-Down</option>
        <option value="INPUT">None (Floating)</option>
      </select>
    </div>
    <div className="form-group">
      <label>Active State</label>
      <select
        value={data.activeState || 'LOW'}
        onChange={(e) => update(nodeId, { activeState: e.target.value })}
      >
        <option value="LOW">Active LOW</option>
        <option value="HIGH">Active HIGH</option>
      </select>
    </div>
  </>
);

const RelayOutputProps: React.FC<{ nodeId: string; data: any; update: Function; allNodes: AppNode[] }> = ({ nodeId, data, update }) => (
  <>
    <div className="form-group">
      <label>Output Type</label>
      <select
        value={data.outputType || 'GPIO'}
        onChange={(e) => update(nodeId, { outputType: e.target.value })}
      >
        <option value="GPIO">Direct GPIO</option>
        <option value="I2C_EXPANDER">I2C Expander</option>
      </select>
    </div>
    {(data.outputType === 'GPIO' || !data.outputType) && (
      <div className="form-group">
        <label>GPIO Pin</label>
        <input
          type="number"
          value={data.gpio ?? ''}
          onChange={(e) => update(nodeId, { gpio: parseInt(e.target.value, 10) })}
          placeholder="e.g. 15"
        />
      </div>
    )}
    {data.outputType === 'I2C_EXPANDER' && (
      <div className="form-group">
        <label>I2C Channel (1–8)</label>
        <input
          type="number"
          value={data.i2cChannel ?? ''}
          onChange={(e) => update(nodeId, { i2cChannel: parseInt(e.target.value, 10) })}
          placeholder="e.g. 1"
          min="1"
          max="8"
        />
      </div>
    )}
    <div className="form-group">
      <label>Active LOW</label>
      <select
        value={data.activeLow ? 'true' : 'false'}
        onChange={(e) => update(nodeId, { activeLow: e.target.value === 'true' })}
      >
        <option value="false">No (Active HIGH)</option>
        <option value="true">Yes (Active LOW)</option>
      </select>
    </div>
  </>
);

const TimerProps: React.FC<{ nodeId: string; data: any; update: Function; allNodes: AppNode[] }> = ({ nodeId, data, update }) => (
  <>
    <div className="form-group">
      <label>Timer Type</label>
      <select
        value={data.timerType || 'cyclic'}
        onChange={(e) => update(nodeId, { timerType: e.target.value })}
      >
        <option value="cyclic">Cyclic (Loop)</option>
        <option value="acyclic">Acyclic (One-shot)</option>
      </select>
    </div>
    {['cyclic', 'acyclic'].includes(data.timerType || 'cyclic') && (
      <div className="form-group">
        <label>ON Time (ms)</label>
        <input
          type="number"
          value={data.onTime ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            if (val === '') {
              update(nodeId, { onTime: undefined });
            } else {
              const parsed = parseInt(val, 10);
              update(nodeId, { onTime: isNaN(parsed) ? undefined : Math.max(0, parsed) });
            }
          }}
          placeholder="e.g. 1000"
          min="0"
        />
      </div>
    )}
    {(data.timerType || 'cyclic') === 'cyclic' && (
      <div className="form-group">
        <label>OFF Time (ms)</label>
        <input
          type="number"
          value={data.offTime ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            if (val === '') {
              update(nodeId, { offTime: undefined });
            } else {
              const parsed = parseInt(val, 10);
              update(nodeId, { offTime: isNaN(parsed) ? undefined : Math.max(0, parsed) });
            }
          }}
          placeholder="e.g. 1000"
          min="0"
        />
      </div>
    )}
  </>
);

const ConditionProps: React.FC<{ nodeId: string; data: any; update: Function; allNodes: AppNode[] }> = ({ nodeId, data, update }) => (
  <>
    <div className="form-group">
      <label>Logic Gate</label>
      <select
        value={data.logic || 'AND'}
        onChange={(e) => update(nodeId, { logic: e.target.value })}
      >
        <option value="AND">AND — All inputs must be true</option>
        <option value="OR">OR — Any input can be true</option>
        <option value="NOT">NOT — Inverts single input</option>
      </select>
    </div>
  </>
);

const SequenceProps: React.FC<{ nodeId: string; data: any; update: Function; allNodes: AppNode[] }> = ({ nodeId, data, update, allNodes }) => {
  const steps: SequenceStep[] = data.steps || [];
  const [collapsedSteps, setCollapsedSteps] = useState<Record<number, boolean>>({});
  const edges = useStore((s) => s.edges);

  // Only show relays/timers/inputs that are actually connected to this sequence node
  const connectedTargetIds = new Set(edges.filter(e => e.source === nodeId).map(e => e.target));
  const connectedSourceIds = new Set(edges.filter(e => e.target === nodeId).map(e => e.source));

  const actionableOutputs = allNodes.filter(n => 
    ['relay_output', 'timer'].includes(n.data.type as string) && connectedTargetIds.has(n.id)
  );
  const inputNodes = allNodes.filter(n => 
    ['digital_input', 'condition', 'timer'].includes(n.data.type as string) && n.id !== nodeId && connectedSourceIds.has(n.id)
  );

  const toggleCollapse = (idx: number) => {
    setCollapsedSteps(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const addStep = () => {
    update(nodeId, {
      steps: [...steps, { name: `Step ${steps.length + 1}`, advanceType: 'duration', duration: 1000, outputs: {} }]
    });
  };

  const insertStepAt = (index: number) => {
    const newSteps = [...steps];
    newSteps.splice(index, 0, { name: `Step ${steps.length + 1}`, advanceType: 'duration', duration: 1000, outputs: {} });
    update(nodeId, { steps: newSteps });
  };

  const removeStep = (index: number) => {
    const newSteps = [...steps];
    newSteps.splice(index, 1);
    update(nodeId, { steps: newSteps });
  };

  const moveStep = (idx: number, direction: 'up' | 'down') => {
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === steps.length - 1) return;
    
    const newSteps = [...steps];
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    
    // Swap steps
    const temp = newSteps[idx];
    newSteps[idx] = newSteps[targetIdx];
    newSteps[targetIdx] = temp;
    
    // Swap collapse states to follow the step
    setCollapsedSteps(prev => ({
      ...prev,
      [idx]: prev[targetIdx] || false,
      [targetIdx]: prev[idx] || false
    }));
    
    update(nodeId, { steps: newSteps });
  };

  const updateStep = (index: number, field: string, value: any) => {
    const updatedSteps = steps.map((s, i) => (i === index ? { ...s, [field]: value } : s));
    update(nodeId, { steps: updatedSteps });
  };

  const toggleOutput = (stepIndex: number, relayId: string) => {
    const updatedSteps = steps.map((s, i) => {
      if (i === stepIndex) {
        return { ...s, outputs: { ...s.outputs, [relayId]: !s.outputs[relayId] } };
      }
      return s;
    });
    update(nodeId, { steps: updatedSteps });
  };

  return (
    <>
      <div className="form-group">
        <label>Loop Sequence</label>
        <select
          value={data.loop ? 'true' : 'false'}
          onChange={(e) => update(nodeId, { loop: e.target.value === 'true' })}
        >
          <option value="false">No (Stop after last step)</option>
          <option value="true">Yes (Restart continuously)</option>
        </select>
      </div>

      <div className="sequence-steps">
        <label>Sequence Steps</label>
        {steps.length === 0 && <p className="empty-text">No steps defined. Add one!</p>}
        
        {steps.map((step, idx) => (
          <React.Fragment key={idx}>
            <div className="step-card">
              <div className="step-header">
                <button 
                  className="step-collapse-btn" 
                  onClick={() => toggleCollapse(idx)}
                  title={collapsedSteps[idx] ? "Expand Step" : "Collapse Step"}
                >
                  {collapsedSteps[idx] ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                </button>
                <span className="step-index">{idx + 1}</span>
                <input 
                  type="text" 
                  value={step.name || ''} 
                  onChange={(e) => updateStep(idx, 'name', e.target.value)}
                  placeholder="Step Name"
                />
                
                <div className="step-actions">
                  <button onClick={() => moveStep(idx, 'up')} disabled={idx === 0} title="Move Up"><ArrowUp size={14} /></button>
                  <button onClick={() => moveStep(idx, 'down')} disabled={idx === steps.length - 1} title="Move Down"><ArrowDown size={14} /></button>
                  <button onClick={() => removeStep(idx)} className="delete-btn" title="Remove step"><Trash2 size={14} /></button>
                </div>
              </div>
              
              {!collapsedSteps[idx] && (
                <div className="step-body">
                  {/* Advance Condition Section */}
                  <div className="step-section">
                    <span className="section-label">Advance Condition</span>
                    <select 
                      className="node-select"
                      value={step.advanceType || 'duration'}
                      onChange={(e) => updateStep(idx, 'advanceType', e.target.value)}
                    >
                      <option value="duration">Time Duration</option>
                      <option value="node">Wait for Node (Signal)</option>
                    </select>

                    {(!step.advanceType || step.advanceType === 'duration') && (
                      <div className="duration-input">
                        <input 
                          type="number" 
                          value={step.duration ?? ''} 
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '') {
                              updateStep(idx, 'duration', '');
                            } else {
                              const parsed = parseInt(val, 10);
                              updateStep(idx, 'duration', isNaN(parsed) ? 0 : Math.max(0, parsed));
                            }
                          }}
                          min="0"
                        />
                        <span className="unit">ms</span>
                      </div>
                    )}

                    {step.advanceType === 'node' && (() => {
                      const selectedExists = !step.advanceNodeId || inputNodes.some(n => n.id === step.advanceNodeId);
                      return (
                        <select 
                          value={selectedExists ? (step.advanceNodeId || '') : ''}
                          onChange={(e) => updateStep(idx, 'advanceNodeId', e.target.value)}
                          className={`node-select${!selectedExists ? ' node-select--invalid' : ''}`}
                        >
                          <option value="" disabled>Select a node...</option>
                          {!selectedExists && (
                            <option value="" disabled style={{ color: '#ef4444' }}>
                              ⚠ Previously selected node was deleted
                            </option>
                          )}
                          {inputNodes.map(n => (
                            <option key={n.id} value={n.id}>
                              {n.data.label || n.id} ({n.data.type})
                            </option>
                          ))}
                        </select>
                      );
                    })()}
                  </div>
                  
                  {/* Outputs Section */}
                  <div className="step-section">
                    <span className="section-label">Set Outputs (Relays & Timers)</span>
                    {actionableOutputs.length === 0 && <span className="empty-text">Connect relays or timers to this sequence</span>}
                    <div className="outputs-grid">
                      {actionableOutputs.map(r => (
                        <label key={r.id} className={`output-toggle ${step.outputs[r.id] ? 'active' : ''}`}>
                          <input 
                            type="checkbox" 
                            checked={!!step.outputs[r.id]}
                            onChange={() => toggleOutput(idx, r.id)}
                          />
                          <span className="toggle-indicator"></span>
                          <span className="toggle-label">{r.data.label || r.id}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Insert button between steps */}
            {idx < steps.length - 1 && (
              <div className="insert-step-divider">
                <button className="btn-insert-step" onClick={() => insertStepAt(idx + 1)} title="Insert Step Here">
                  <PlusCircle size={14} />
                </button>
                <div className="divider-line"></div>
              </div>
            )}
          </React.Fragment>
        ))}
        
        <button className="btn-add-step" onClick={addStep}>
          <Plus size={16} /> Add Step
        </button>
      </div>
    </>
  );
};

// Map node types → their property editors
const propertyEditors: Record<string, React.FC<{ nodeId: string; data: any; update: Function; allNodes: AppNode[] }>> = {
  digital_input: DigitalInputProps,
  relay_output: RelayOutputProps,
  timer: TimerProps,
  condition: ConditionProps,
  sequence: SequenceProps,
};

// ─── Main Properties Panel ─────────────────────────────────────────────────

export const PropertiesPanel: React.FC = () => {
  const { nodes, selectedNodeId, updateNodeData, removeNode, serializeProject } = useStore();
  const [collapsed, setCollapsed] = useState(false);
  const [panelWidth, setPanelWidth] = useState(300);
  const isDragging = React.useRef(false);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  const startResize = () => {
    isDragging.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging.current) return;
    const newWidth = window.innerWidth - e.clientX;
    if (newWidth >= 250 && newWidth <= 800) {
      setPanelWidth(newWidth);
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  const [building, setBuilding] = useState(false);

  const handleBuild = async () => {
    const ir = serializeProject();
    console.log('Building project with IR:', JSON.stringify(ir, null, 2));

    setBuilding(true);
    try {
      // 1. Send the IR to the build endpoint
      const response = await fetch('http://localhost:3001/api/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ir),
      });
      const { jobId } = await response.json();

      // 2. Poll for completion
      let status = 'generating';
      while (status === 'generating') {
        await new Promise((r) => setTimeout(r, 500));
        const statusRes = await fetch(`http://localhost:3001/api/status/${jobId}`);
        const statusData = await statusRes.json();
        status = statusData.status;
      }

      // 3. Trigger the browser download
      if (status === 'completed') {
        window.open(`http://localhost:3001/api/download/${jobId}`, '_blank');
      } else {
        alert('Build failed. Check the server logs.');
      }
    } catch (error) {
      console.error('Error triggering build:', error);
      alert('Failed to build. Is the backend running?');
    }
    setBuilding(false);
  };

  const Editor = selectedNode ? propertyEditors[selectedNode.data.type] : undefined;

  return (
    <div className={`properties-wrapper ${collapsed ? 'properties-wrapper--collapsed' : ''}`}>
      {!collapsed && (
        <div 
          className="panel-resize-handle" 
          onMouseDown={startResize}
          title="Drag to resize"
        />
      )}
      <button
        className="panel-edge-toggle"
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Expand properties' : 'Collapse properties'}
      >
        {collapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}
      </button>
      <div 
        className="properties-panel glass-panel"
        style={{ width: collapsed ? 0 : panelWidth }}
      >
        {!collapsed && (
          <>
            <h2>Properties</h2>

            {!selectedNode ? (
              <div className="empty-state">Select a node to edit its properties</div>
            ) : (
              <div className="properties-form">
                <div className="form-group">
                  <label>Label</label>
                  <input
                    type="text"
                    value={selectedNode.data.label || ''}
                    onChange={(e) => updateNodeData(selectedNode.id, { label: e.target.value })}
                  />
                </div>

                {Editor && (
                  <Editor
                    nodeId={selectedNode.id}
                    data={selectedNode.data}
                    update={updateNodeData}
                    allNodes={nodes}
                  />
                )}

                <button
                  className="btn-delete"
                  onClick={() => removeNode(selectedNode.id)}
                  title="Delete this node"
                >
                  <Trash2 size={16} />
                  Delete Node
                </button>
              </div>
            )}

            <button className="btn-build" onClick={handleBuild} disabled={building}>
              <Play size={18} />
              {building ? 'Generating...' : 'Build Firmware'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
