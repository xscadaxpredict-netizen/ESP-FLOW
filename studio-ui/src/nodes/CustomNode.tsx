import React from 'react';
import { Handle, Position, NodeProps, NodeResizer } from '@xyflow/react';
import { Radio, ToggleRight, Timer, GitBranch, ListOrdered } from 'lucide-react';

const icons: Record<string, React.FC<any>> = {
  digital_input: Radio,
  relay_output: ToggleRight,
  timer: Timer,
  condition: GitBranch,
  sequence: ListOrdered,
};

const typeColors: Record<string, string> = {
  digital_input: '#22d3ee',
  relay_output: '#a78bfa',
  timer: '#facc15',
  condition: '#f97316',
  sequence: '#ec4899',
};

const typeLabels: Record<string, string> = {
  digital_input: 'INPUT',
  relay_output: 'OUTPUT',
  timer: 'TIMER',
  condition: 'LOGIC',
  sequence: 'SEQ',
};

// Which node types accept incoming connections (target handle on top)
const hasTargetHandle = new Set(['relay_output', 'condition', 'sequence', 'timer']);
// Which node types produce outgoing connections (source handle on bottom)
const hasSourceHandle = new Set(['digital_input', 'timer', 'condition', 'sequence']);

export const CustomNode: React.FC<NodeProps> = ({ data, selected }) => {
  const nodeType = data.type as string;
  const Icon = icons[nodeType] || Radio;
  const accentColor = typeColors[nodeType] || '#3b82f6';
  const badge = typeLabels[nodeType] || 'NODE';

  return (
    <>
      <NodeResizer
        color={accentColor}
        isVisible={!!selected}
        minWidth={150}
        minHeight={70}
      />
      <div
        className={`custom-node ${selected ? 'selected' : ''}`}
        style={{ '--node-accent': accentColor } as React.CSSProperties}
      >
        {hasTargetHandle.has(nodeType) && (
          <Handle type="target" position={Position.Top} />
        )}

        <div className="custom-node-header">
          <div className="custom-node-icon" style={{ background: `${accentColor}22`, color: accentColor }}>
            <Icon size={14} />
          </div>
          <span className="custom-node-label">{data.label as string}</span>
          <span className="custom-node-badge" style={{ background: `${accentColor}22`, color: accentColor }}>
            {badge}
          </span>
        </div>

        <div className="custom-node-body">
          {/* Digital Input tags */}
          {nodeType === 'digital_input' && (
            <>
              {data.gpio != null && (
                <div className="node-tag"><span className="node-tag-key">GPIO</span><span className="node-tag-val">{data.gpio as number}</span></div>
              )}
              {data.pullMode && (
                <div className="node-tag"><span className="node-tag-key">Pull</span><span className="node-tag-val">{(data.pullMode as string).replace('INPUT_', '')}</span></div>
              )}
              {data.activeState && (
                <div className="node-tag"><span className="node-tag-key">Active</span><span className="node-tag-val">{data.activeState as string}</span></div>
              )}
            </>
          )}

          {/* Relay Output tags */}
          {nodeType === 'relay_output' && (
            <>
              {data.gpio != null && (
                <div className="node-tag"><span className="node-tag-key">GPIO</span><span className="node-tag-val">{data.gpio as number}</span></div>
              )}
              {data.outputType && (
                <div className="node-tag"><span className="node-tag-key">Type</span><span className="node-tag-val">{data.outputType as string}</span></div>
              )}
              {data.activeLow && (
                <div className="node-tag"><span className="node-tag-key">Logic</span><span className="node-tag-val">Active LOW</span></div>
              )}
            </>
          )}

          {/* Timer tags */}
          {nodeType === 'timer' && (
            <>
              {data.timerType && (
                <div className="node-tag"><span className="node-tag-key">Mode</span><span className="node-tag-val">{data.timerType === 'acyclic' || data.timerType === 'single' ? 'Acyclic' : 'Cyclic'}</span></div>
              )}
              {data.onTime != null && (
                <div className="node-tag"><span className="node-tag-key">ON</span><span className="node-tag-val">{data.onTime as number}ms</span></div>
              )}
              {(data.timerType === 'cyclic' || !data.timerType) && data.offTime != null && (
                <div className="node-tag"><span className="node-tag-key">OFF</span><span className="node-tag-val">{data.offTime as number}ms</span></div>
              )}
            </>
          )}

          {/* Condition tags */}
          {nodeType === 'condition' && (
            <div className="node-tag"><span className="node-tag-key">Gate</span><span className="node-tag-val">{(data.logic as string) || 'AND'}</span></div>
          )}

          {/* Sequence tags */}
          {nodeType === 'sequence' && (
            <>
              <div className="node-tag"><span className="node-tag-key">Steps</span><span className="node-tag-val">{(data.steps as any[]) ? (data.steps as any[]).length : 0}</span></div>
              <div className="node-tag"><span className="node-tag-key">Loop</span><span className="node-tag-val">{data.loop ? 'Yes' : 'No'}</span></div>
            </>
          )}
        </div>

        {hasSourceHandle.has(nodeType) && (
          <Handle type="source" position={Position.Bottom} />
        )}
      </div>
    </>
  );
};
