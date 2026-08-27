import React, { useState, useEffect, useRef } from 'react';
import { Save, FolderOpen, FilePlus, ChevronDown, X, Clock } from 'lucide-react';
import { useStore } from '../store/useStore';
import { syncNodeIdCounter } from './Canvas';

const API_BASE = 'http://localhost:3001';

interface SavedProject {
  name: string;
  savedAt: string;
}

export const Toolbar: React.FC = () => {
  const {
    projectName,
    setProjectName,
    serializeCanvas,
    loadCanvas,
    clearCanvas,
    nodes,
  } = useStore();

  const [showLoadDropdown, setShowLoadDropdown] = useState(false);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowLoadDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Ctrl+S keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleSave = async () => {
    const canvas = serializeCanvas();
    setSaving(true);
    try {
      const res = await fetch(API_BASE + '/api/canvas/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(canvas),
      });
      const data = await res.json();
      if (data.success) {
        // Brief visual feedback
        setTimeout(() => setSaving(false), 800);
      } else {
        alert(data.error || 'Save failed');
        setSaving(false);
      }
    } catch {
      alert('Failed to save. Is the backend running?');
      setSaving(false);
    }
  };

  const handleLoadList = async () => {
    setShowLoadDropdown(!showLoadDropdown);
    if (!showLoadDropdown) {
      setLoadingList(true);
      try {
        const res = await fetch(API_BASE + '/api/canvas/list');
        const data = await res.json();
        setProjects(data.projects || []);
      } catch {
        setProjects([]);
      }
      setLoadingList(false);
    }
  };

  const handleLoadProject = async (name: string) => {
    try {
      const res = await fetch(API_BASE + '/api/canvas/load/' + encodeURIComponent(name));
      const data = await res.json();
      if (data.canvas) {
        loadCanvas({
          nodes: data.canvas.nodes,
          edges: data.canvas.edges,
          projectName: data.projectName,
        });
        syncNodeIdCounter(data.canvas.nodes);
        setShowLoadDropdown(false);
      } else {
        alert('Failed to load project data');
      }
    } catch {
      alert('Failed to load. Is the backend running?');
    }
  };

  const handleNew = () => {
    if (nodes.length > 0) {
      const confirmed = window.confirm(
        'Create a new project? Any unsaved changes will be lost.'
      );
      if (!confirmed) return;
    }
    clearCanvas();
    syncNodeIdCounter([]);
  };

  const formatDate = (isoStr: string) => {
    const d = new Date(isoStr);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <button className="toolbar-btn" onClick={handleNew} title="New Project">
          <FilePlus size={16} />
          <span>New</span>
        </button>

        <button
          className={'toolbar-btn' + (saving ? ' toolbar-btn--saving' : '')}
          onClick={handleSave}
          title="Save Project (Ctrl+S)"
        >
          <Save size={16} />
          <span>{saving ? 'Saved!' : 'Save'}</span>
        </button>

        <div className="toolbar-dropdown-wrapper" ref={dropdownRef}>
          <button className="toolbar-btn" onClick={handleLoadList} title="Open Project">
            <FolderOpen size={16} />
            <span>Open</span>
            <ChevronDown size={12} />
          </button>

          {showLoadDropdown && (
            <div className="toolbar-dropdown">
              <div className="toolbar-dropdown-header">
                <span>Saved Projects</span>
                <button
                  className="toolbar-dropdown-close"
                  onClick={() => setShowLoadDropdown(false)}
                >
                  <X size={14} />
                </button>
              </div>
              <div className="toolbar-dropdown-list">
                {loadingList ? (
                  <div className="toolbar-dropdown-empty">Loading...</div>
                ) : projects.length === 0 ? (
                  <div className="toolbar-dropdown-empty">No saved projects</div>
                ) : (
                  projects.map((p) => (
                    <button
                      key={p.name}
                      className="toolbar-dropdown-item"
                      onClick={() => handleLoadProject(p.name)}
                    >
                      <span className="toolbar-dropdown-item-name">{p.name}</span>
                      <span className="toolbar-dropdown-item-date">
                        <Clock size={10} />
                        {formatDate(p.savedAt)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="toolbar-center">
        <input
          className="toolbar-project-name"
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="Project Name"
        />
      </div>

      <div className="toolbar-right" />
    </div>
  );
};
