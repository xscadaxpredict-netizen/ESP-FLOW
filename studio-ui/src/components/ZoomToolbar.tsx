import React from 'react';
import { useReactFlow, useViewport } from '@xyflow/react';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';

export const ZoomToolbar: React.FC = () => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="zoom-toolbar">
      <button className="zoom-btn" onClick={() => zoomOut()} title="Zoom Out">
        <ZoomOut size={15} />
      </button>

      <div className="zoom-display" title="Current zoom level">
        {zoomPercent}%
      </div>

      <button className="zoom-btn" onClick={() => zoomIn()} title="Zoom In">
        <ZoomIn size={15} />
      </button>

      <div className="zoom-divider" />

      <button className="zoom-btn" onClick={() => fitView({ padding: 0.2 })} title="Fit to View">
        <Maximize size={15} />
      </button>
    </div>
  );
};
