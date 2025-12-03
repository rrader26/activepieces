import { BaseEdge, EdgeProps } from '@xyflow/react';

import { StepLocationRelativeToParent } from '@activepieces/shared';

import { flowUtilConsts } from '../utils/consts';
import { ApConvergingTriggerEdge } from '../utils/types';

import { ApAddButton } from './add-button';

/**
 * Custom edge for multiple triggers converging into a single action
 * Modeled after router pattern: each trigger has its own connection line
 * that curves horizontally to merge at a single point, then continues down
 */
export const ApConvergingTriggerCanvasEdge = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  id,
  source,
}: EdgeProps & ApConvergingTriggerEdge) => {
  // Merge point where all triggers converge (centered at target X)
  const mergePointX = targetX;
  
  // Start point (bottom of trigger node, matching router pattern)
  const lineStartX = sourceX;
  const lineStartY = sourceY + flowUtilConsts.AP_NODE_SIZE.STEP.height;
  
  // Merge point Y - where all horizontal lines meet (at the top of the merge node)
  // The merge node is positioned at: STEP.height + VERTICAL_SPACE_BETWEEN_STEPS
  // So merge point should be at the top of the merge node
  const mergePointY = targetY; // Connect directly to merge node's top
  
  // Calculate distances
  const verticalDownFromSource = flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEP_AND_LINE;
  const horizontalToMerge = mergePointX - lineStartX;
  const distanceToMerge = Math.abs(horizontalToMerge);
  
  // Vertical line from merge point to target (only if isFirstTrigger is true)
  // For merge node connections, we stop at the merge point
  const verticalLineLength = targetY - mergePointY - flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEP_AND_LINE;
  const shouldDrawVerticalToTarget = data.isFirstTrigger === true; // Only first trigger draws the vertical line to action
  
  // Build path: down from source, horizontal to merge point, optionally down to target
  let path = `M ${lineStartX} ${lineStartY}`;
  
  // Calculate how far down we need to go before curving horizontally
  const verticalDownBeforeCurve = mergePointY - lineStartY - flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEP_AND_LINE;
  
  // Vertical line down from source (enough to reach merge point Y)
  if (verticalDownBeforeCurve > 0) {
    path += ` v ${verticalDownBeforeCurve}`;
  }
  
  // Horizontal line to merge point (with arcs for smooth curves, like router end edges)
  if (distanceToMerge >= flowUtilConsts.ARC_LENGTH) {
    // Arc to turn horizontal
    if (horizontalToMerge > 0) {
      path += flowUtilConsts.ARC_RIGHT_DOWN;
    } else {
      path += flowUtilConsts.ARC_LEFT_DOWN;
    }
    // Horizontal line to merge point
    const horizontalLength = distanceToMerge - 2 * flowUtilConsts.ARC_LENGTH;
    path += ` h ${horizontalToMerge > 0 ? horizontalLength : -horizontalLength}`;
    // Arc to turn vertical (down) - only if this edge continues to target
    if (shouldDrawVerticalToTarget) {
      if (horizontalToMerge > 0) {
        path += flowUtilConsts.ARC_LEFT_DOWN;
      } else {
        path += flowUtilConsts.ARC_RIGHT_DOWN;
      }
    } else {
      // Stop at merge point - add arrow if needed
      if (data.drawArrowHead) {
        path += ` ${flowUtilConsts.ARROW_DOWN}`;
      }
    }
  } else if (distanceToMerge > 0) {
    // Small distance, use diagonal line
    path += ` L ${mergePointX} ${mergePointY}`;
    if (data.drawArrowHead && !shouldDrawVerticalToTarget) {
      path += ` ${flowUtilConsts.ARROW_DOWN}`;
    }
  } else {
    // Already at merge point, just add arrow
    if (data.drawArrowHead && !shouldDrawVerticalToTarget) {
      path += ` ${flowUtilConsts.ARROW_DOWN}`;
    }
  }
  
  // Vertical line down to target (only on first trigger's edge)
  if (shouldDrawVerticalToTarget && verticalLineLength > 0) {
    path += ` v ${verticalLineLength}`;
    if (data.drawArrowHead) {
      path += ` ${flowUtilConsts.ARROW_DOWN}`;
    }
  }
  
  // Calculate add button positions
  // 1. Add button on each trigger's horizontal segment (midpoint) - all triggers get this
  const showAddButtonOnTriggerLine = !data.hideAddButton && distanceToMerge > flowUtilConsts.ARC_LENGTH * 2;
  const addButtonOnTriggerLineX = lineStartX + horizontalToMerge / 2;
  const addButtonOnTriggerLineY = mergePointY;
  
  // 2. Add button on the merged vertical line (only on first trigger's edge)
  const showAddButtonOnMergedLine = data.isFirstTrigger && shouldDrawVerticalToTarget;
  const addButtonOnMergedLineY = mergePointY + verticalLineLength / 2;

  return (
    <>
      <BaseEdge
        path={path}
        style={{ strokeWidth: `${flowUtilConsts.LINE_WIDTH}px` }}
      />
      {/* Add button on each trigger's connection line */}
      {showAddButtonOnTriggerLine && (
        <foreignObject
          x={addButtonOnTriggerLineX - flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.width / 2}
          y={addButtonOnTriggerLineY - flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.height / 2}
          width={flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.width}
          height={flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.height}
          className="overflow-visible cursor-default"
        >
          <ApAddButton
            edgeId={`${id}-trigger-line`}
            parentStepName={source}
            stepLocationRelativeToParent={StepLocationRelativeToParent.AFTER}
          />
        </foreignObject>
      )}
      {/* Add button on the merged vertical line (after all triggers converge) */}
      {showAddButtonOnMergedLine && (
        <foreignObject
          x={mergePointX - flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.width / 2}
          y={addButtonOnMergedLineY - flowUtilConsts.AP_NODE_SIZE.ADD_BUTTON.height / 2}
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
