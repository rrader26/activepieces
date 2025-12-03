import { Handle, NodeProps, Position } from '@xyflow/react';
import { Merge } from 'lucide-react';
import React from 'react';

import { cn } from '@/lib/utils';

import { flowUtilConsts } from '../utils/consts';
import { ApMergeNode } from '../utils/types';

/**
 * Merge node component - visual representation of where multiple triggers converge
 * Similar to router but in reverse (multiple inputs, one output)
 * 
 * Router pattern: Router node has source handle at bottom, connects to multiple branch nodes
 * Merge pattern: Multiple trigger nodes connect to merge node's target handle, merge node has source handle at bottom
 */
export const ApMergeCanvasNode = React.memo(
  ({ data }: NodeProps & Omit<ApMergeNode, 'position'>) => {
    return (
      <div
        style={{
          height: `${flowUtilConsts.AP_NODE_SIZE.STEP.height}px`,
          width: `${flowUtilConsts.AP_NODE_SIZE.STEP.width}px`,
          maxWidth: `${flowUtilConsts.AP_NODE_SIZE.STEP.width}px`,
        }}
        className={cn(
          'transition-all border-box rounded-sm border border-solid border-border relative hover:border-primary/70 bg-background',
        )}
      >
        {/* Content - centered merge icon */}
        <div className="px-3 h-full w-full overflow-hidden flex items-center justify-center">
          <div className="flex items-center justify-center gap-2">
            <Merge className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">Merge</span>
          </div>
        </div>
        
        {/* Target handle at top - accepts multiple incoming connections from triggers */}
        <Handle
          type="target"
          position={Position.Top}
          style={flowUtilConsts.HANDLE_STYLING}
        />
        
        {/* Source handle at bottom - single outgoing connection to first action */}
        <Handle
          type="source"
          position={Position.Bottom}
          style={flowUtilConsts.HANDLE_STYLING}
        />
      </div>
    );
  },
);

ApMergeCanvasNode.displayName = 'ApMergeCanvasNode';

