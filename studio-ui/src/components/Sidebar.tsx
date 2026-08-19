import React, { useState, useMemo } from 'react';
import { 
  Radio, ToggleRight, Timer, GitBranch, ListOrdered, 
  PanelLeftClose, PanelLeftOpen, Search, ChevronDown, ChevronRight,
  Cpu, Network, Settings, Database
} from 'lucide-react';

const nodeCategories = [
  {
    id: 'io',
    name: 'Hardware I/O',
    icon: Cpu,
    nodes: [
      { type: 'digital_input', label: 'Digital Input', icon: Radio },
      { type: 'relay_output', label: 'Relay Output', icon: ToggleRight },
      // { type: 'analog_input', label: 'Analog Input', icon: Activity },
      // { type: 'pwm_output', label: 'PWM Output', icon: ActivitySquare },
    ]
  },
  {
    id: 'protocols',
    name: 'Protocols',
    icon: Network,
    nodes: [
      { type: 'modbus_master', label: 'Modbus RTU Master', icon: Database },
      { type: 'modbus_tcp', label: 'Modbus TCP Client', icon: Database },
      { type: 'modbus_read', label: 'Modbus Read', icon: Database },
      { type: 'modbus_write', label: 'Modbus Write', icon: Database },
    ]
  },
  {
    id: 'logic',
    name: 'Logic & Control',
    icon: Settings,
    nodes: [
      { type: 'condition', label: 'Condition (Logic)', icon: GitBranch },
      { type: 'comparator', label: 'Comparator', icon: GitBranch },
      // { type: 'pid_controller', label: 'PID Controller', icon: Settings },
      // { type: 'math', label: 'Math / Scale', icon: Percent },
    ]
  },
  {
    id: 'flow',
    name: 'Process Flow',
    icon: ListOrdered,
    nodes: [
      { type: 'sequence', label: 'Sequence', icon: ListOrdered },
      { type: 'timer', label: 'Timer', icon: Timer },
    ]
  }
];

export const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Keep track of which categories are open. Default to all open.
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(
    nodeCategories.reduce((acc, cat) => ({ ...acc, [cat.id]: true }), {})
  );

  const toggleCategory = (id: string) => {
    setOpenCategories(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const onDragStart = (event: React.DragEvent, nodeType: string, label: string) => {
    event.dataTransfer.setData('application/reactflow/type', nodeType);
    event.dataTransfer.setData('application/reactflow/label', label);
    event.dataTransfer.effectAllowed = 'move';
  };

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return nodeCategories;
    
    const query = searchQuery.toLowerCase();
    return nodeCategories.map(cat => ({
      ...cat,
      nodes: cat.nodes.filter(n => n.label.toLowerCase().includes(query) || n.type.toLowerCase().includes(query))
    })).filter(cat => cat.nodes.length > 0);
  }, [searchQuery]);

  return (
    <div className={`sidebar-wrapper ${collapsed ? 'sidebar-wrapper--collapsed' : ''}`}>
      <div className="sidebar glass-panel">
        {!collapsed && (
          <>
            <div className="sidebar-header">
              <h2>Node Library</h2>
            </div>
            
            <div className="sidebar-search">
              <Search size={14} className="search-icon" />
              <input 
                type="text" 
                placeholder="Search nodes..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="node-list">
              {filteredCategories.length === 0 && (
                <div className="empty-search">No nodes found.</div>
              )}
              
              {filteredCategories.map((category) => (
                <div key={category.id} className="node-category">
                  <div 
                    className="category-header" 
                    onClick={() => toggleCategory(category.id)}
                  >
                    {openCategories[category.id] || searchQuery ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <category.icon size={14} className="category-icon" />
                    <span>{category.name}</span>
                  </div>
                  
                  {(openCategories[category.id] || searchQuery) && (
                    <div className="category-nodes">
                      {category.nodes.map((nt) => (
                        <div
                          key={nt.type}
                          className="draggable-node"
                          onDragStart={(event) => onDragStart(event, nt.type, nt.label)}
                          draggable
                        >
                          <nt.icon size={16} />
                          {nt.label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <button
        className="panel-edge-toggle"
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
      </button>
    </div>
  );
};
