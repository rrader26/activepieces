import { useReactFlow } from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import { FlowCanvas } from '@/app/builder/flow-canvas';
import { CanvasControls } from '@/app/builder/flow-canvas/canvas-controls';

export function TemplateCanvasPreview() {
  const [hasCanvasBeenInitialised, setHasCanvasBeenInitialised] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { fitView } = useReactFlow();

  // Fit view on mount
  useEffect(() => {
    if (hasCanvasBeenInitialised && containerRef.current) {
      setTimeout(() => {
        fitView({ padding: 0.2, duration: 300 });
      }, 100);
    }
  }, [hasCanvasBeenInitialised, fitView]);

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <FlowCanvas setHasCanvasBeenInitialised={setHasCanvasBeenInitialised} />
      {containerRef.current && hasCanvasBeenInitialised && (
        <CanvasControls
          canvasHeight={containerRef.current.clientHeight}
          canvasWidth={containerRef.current.clientWidth}
          hasCanvasBeenInitialised={hasCanvasBeenInitialised}
          selectedStep={null}
        />
      )}
    </div>
  );
}

