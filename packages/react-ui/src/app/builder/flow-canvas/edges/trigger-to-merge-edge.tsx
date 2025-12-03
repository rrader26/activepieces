import { BaseEdge, EdgeProps } from '@xyflow/react';
import React from 'react';

import { StepLocationRelativeToParent } from '@activepieces/shared';

import { flowUtilConsts } from '../utils/consts';
import { ApStraightLineEdge } from '../utils/types';

import { ApAddButton } from './add-button';

/**
 * Edge for connecting triggers to merge node
 * Uses router branch pattern: all triggers converge horizontally at merge node's top
 * Pattern: down from trigger -> arc horizontal -> horizontal line -> connect to merge node
 */
export const ApTriggerToMergeCanvasEdge = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  id,
  source,
}: EdgeProps & ApStraightLineEdge) => {
  // React Flow provides sourceX/sourceY and targetX/targetY as handle positions
  // Start from bottom of trigger (matching router-end-edge start pattern)
  const lineStartX = sourceX;
  const lineStartY = sourceY + flowUtilConsts.AP_NODE_SIZE.STEP.height / 2;
  
  // Target is the top handle of merge node (all triggers converge here at same Y)
  const mergePointX = targetX;
  const mergePointY = targetY; // All horizontal lines converge at this Y
  
  // Calculate distances (matching router-end-edge exactly)
  const horizontalToMerge = mergePointX - lineStartX;
  const distanceToMerge = Math.abs(horizontalToMerge);
  
  // Calculate vertical space to reach merge line (where all horizontal lines meet)
  // All triggers must converge at exactly mergePointY
  const currentY = lineStartY + flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEP_AND_LINE;
  const verticalToMergeLine = mergePointY - currentY;
  
  // Build path exactly like router-end-edge: down to merge line, arc horizontal, horizontal line
  let path = `M ${lineStartX} ${lineStartY}`;
  
  // Vertical line down from source (with spacing)
  path += ` v ${flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEP_AND_LINE}`;
  
  // Continue down to reach the merge line Y (where all horizontal lines converge)
  if (verticalToMergeLine > 0) {
    path += ` v ${verticalToMergeLine}`;
  }
  
  // Now we're at Y = mergePointY, need to go horizontally to mergePointX
  // Horizontal line to merge point (with arcs, exactly like router-end-edge)
  if (distanceToMerge >= flowUtilConsts.ARC_LENGTH) {
    // Arc to turn horizontal (matching router-end-edge)
    if (horizontalToMerge > 0) {
      path += flowUtilConsts.ARC_RIGHT_DOWN;
    } else {
      path += flowUtilConsts.ARC_LEFT_DOWN;
    }
    // Horizontal line to merge point
    const horizontalLength = distanceToMerge - 2 * flowUtilConsts.ARC_LENGTH;
    if (horizontalLength > 0) {
      path += ` h ${horizontalToMerge > 0 ? horizontalLength : -horizontalLength}`;
    }
    // After the horizontal line and arc, we should be at (mergePointX, mergePointY)
    // No additional connection needed - we're already at the merge point
  } else if (distanceToMerge > 0) {
    // Small distance, use diagonal to merge point
    path += ` L ${mergePointX} ${mergePointY}`;
  }
  // If distanceToMerge is 0, we're already at mergePointX, just need to ensure we're at mergePointY
  // But we should already be there from the vertical line above
  
  // Add arrow pointing to merge node
  if (data.drawArrowHead) {
    path += ` ${flowUtilConsts.ARROW_DOWN}`;
  }

  // Calculate add button position (midpoint of horizontal segment, like router pattern)
  const addButtonX = lineStartX + horizontalToMerge / 2;
  const addButtonY = mergePointY;

  return (
    <>
      <BaseEdge
        path={path}
        style={{ strokeWidth: `${flowUtilConsts.LINE_WIDTH}px` }}
      />
      {!data.hideAddButton && distanceToMerge > flowUtilConsts.ARC_LENGTH * 2 && (
        <foreignObject
          x={addButtonX - flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.width / 2}
          y={addButtonY - flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.height / 2}
          width={flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.width}
          height={flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.height}
          className="overflow-visible cursor-default"
        >
          <ApAddButton
            edgeId={id}
            parentStepName={source}
            stepLocationRelativeToParent={StepLocationRelativeToParent.AFTER}
          />
        </foreignObject>
      )}
    </>
  );
};
