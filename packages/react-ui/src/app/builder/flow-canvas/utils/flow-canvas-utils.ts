import { t } from 'i18next';

import { flowRunUtils } from '@/features/flow-runs/lib/flow-run-utils';
import {
  FlowAction,
  FlowActionType,
  FlowOperationType,
  FlowRun,
  flowStructureUtil,
  FlowVersion,
  isNil,
  LoopOnItemsAction,
  RouterAction,
  StepLocationRelativeToParent,
  FlowTrigger,
  FlowTriggerType,
  triggerCompatibility,
} from '@activepieces/shared';

import { flowUtilConsts } from './consts';
import {
  ApBigAddButtonNode,
  ApButtonData,
  ApEdge,
  ApEdgeType,
  ApGraph,
  ApGraphEndNode,
  ApLoopReturnNode,
  ApMergeNode,
  ApNode,
  ApNodeType,
  ApStepNode,
  ApRouterEndEdge,
  ApRouterStartEdge,
  ApStraightLineEdge,
} from './types';

const createBigAddButtonGraph: (
  parentStep: LoopOnItemsAction | RouterAction,
  nodeData: ApBigAddButtonNode['data'],
) => ApGraph = (parentStep, nodeData) => {
  const bigAddButtonNode: ApBigAddButtonNode = {
    id: `${parentStep.name}-big-add-button-${nodeData.edgeId}`,
    type: ApNodeType.BIG_ADD_BUTTON,
    position: { x: 0, y: 0 },
    data: nodeData,
    selectable: false,
    style: {
      pointerEvents: 'all',
    },
  };
  const graphEndNode: ApGraphEndNode = {
    id: `${parentStep.name}-subgraph-end-${nodeData.edgeId}`,
    type: ApNodeType.GRAPH_END_WIDGET as const,
    position: {
      x: flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
      y:
        flowUtilConsts.AP_NODE_SIZE.STEP.height +
        flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
    },
    data: {},
    selectable: false,
  };

  const straightLineEdge: ApStraightLineEdge = {
    id: `big-button-straight-line-for${nodeData.edgeId}`,
    source: `${parentStep.name}-big-add-button-${nodeData.edgeId}`,
    target: `${parentStep.name}-subgraph-end-${nodeData.edgeId}`,
    type: ApEdgeType.STRAIGHT_LINE as const,
    data: {
      drawArrowHead: false,
      hideAddButton: true,
      parentStepName: parentStep.name,
    },
  };
  return {
    nodes: [bigAddButtonNode, graphEndNode],
    edges: [straightLineEdge],
  };
};

const createStepGraph: (
  step: FlowAction | FlowTrigger,
  graphHeight: number,
) => ApGraph = (step, graphHeight) => {
  const stepNode: ApStepNode = {
    id: step.name,
    type: ApNodeType.STEP as const,
    position: { x: 0, y: 0 },
    data: {
      step,
    },
    selectable: step.name !== 'trigger',
    draggable: true,
    style: {
      pointerEvents: 'all',
    },
  };

  const graphEndNode: ApGraphEndNode = {
    id: `${step.name}-subgraph-end`,
    type: ApNodeType.GRAPH_END_WIDGET as const,
    position: {
      x: flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
      y: graphHeight,
    },
    data: {},
    selectable: false,
  };

  const straightLineEdge: ApStraightLineEdge = {
    id: `${step.name}-${step.nextAction?.name ?? 'graph-end'}-edge`,
    source: step.name,
    target: `${step.name}-subgraph-end`,
    type: ApEdgeType.STRAIGHT_LINE as const,
    data: {
      drawArrowHead: !isNil(step.nextAction),
      parentStepName: step.name,
    },
  };
  return {
    nodes: [stepNode, graphEndNode],
    edges:
      step.type !== FlowActionType.LOOP_ON_ITEMS &&
      step.type !== FlowActionType.ROUTER
        ? [straightLineEdge]
        : [],
  };
};

const buildGraph: (step: FlowAction | FlowTrigger | undefined) => ApGraph = (
  step,
) => {
  if (isNil(step)) {
    return {
      nodes: [],
      edges: [],
    };
  }

  const graph: ApGraph = createStepGraph(
    step,
    flowUtilConsts.AP_NODE_SIZE.STEP.height +
      flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
  );
  const childGraph =
    step.type === FlowActionType.LOOP_ON_ITEMS
      ? buildLoopChildGraph(step)
      : step.type === FlowActionType.ROUTER
      ? buildRouterChildGraph(step)
      : null;

  const graphWithChild = childGraph ? mergeGraph(graph, childGraph) : graph;
  const nextStepGraph = buildGraph(step.nextAction);
  return mergeGraph(
    graphWithChild,
    offsetGraph(nextStepGraph, {
      x: 0,
      y: calculateGraphBoundingBox(graphWithChild).height,
    }),
  );
};

function offsetGraph(
  graph: ApGraph,
  offset: { x: number; y: number },
): ApGraph {
  return {
    nodes: graph.nodes.map((node) => ({
      ...node,
      position: {
        x: node.position.x + offset.x,
        y: node.position.y + offset.y,
      },
    })),
    edges: graph.edges,
  };
}

function mergeGraph(graph1: ApGraph, graph2: ApGraph): ApGraph {
  return {
    nodes: [...graph1.nodes, ...graph2.nodes],
    edges: [...graph1.edges, ...graph2.edges],
  };
}

function createFocusStepInGraphParams(stepName: string) {
  return {
    nodes: [{ id: stepName }],
    duration: 1000,
    maxZoom: 1.25,
    minZoom: 1.25,
  };
}

const calculateGraphBoundingBox = (graph: ApGraph) => {
  const minX = Math.min(
    ...graph.nodes
      .filter((node) => flowUtilConsts.doesNodeAffectBoundingBox(node.type))
      .map((node) => node.position.x),
  );
  const minY = Math.min(...graph.nodes.map((node) => node.position.y));
  const maxX = Math.max(
    ...graph.nodes
      .filter((node) => flowUtilConsts.doesNodeAffectBoundingBox(node.type))
      .map((node) => node.position.x + flowUtilConsts.AP_NODE_SIZE.STEP.width),
  );
  const maxY = Math.max(...graph.nodes.map((node) => node.position.y));
  const width = maxX - minX;
  const height = maxY - minY;

  return {
    width,
    height,
    left: -minX + flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
    right: maxX - flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
    top: minY,
    bottom: maxY,
  };
};

const buildLoopChildGraph: (step: LoopOnItemsAction) => ApGraph = (step) => {
  const childGraph = step.firstLoopAction
    ? buildGraph(step.firstLoopAction)
    : createBigAddButtonGraph(step, {
        parentStepName: step.name,
        stepLocationRelativeToParent: StepLocationRelativeToParent.INSIDE_LOOP,
        edgeId: `${step.name}-loop-start-edge`,
      });

  const childGraphBoundingBox = calculateGraphBoundingBox(childGraph);
  const deltaLeftX =
    -(
      childGraphBoundingBox.width +
      flowUtilConsts.AP_NODE_SIZE.STEP.width +
      flowUtilConsts.HORIZONTAL_SPACE_BETWEEN_NODES -
      flowUtilConsts.AP_NODE_SIZE.STEP.width / 2 -
      childGraphBoundingBox.right
    ) /
      2 -
    flowUtilConsts.AP_NODE_SIZE.STEP.width / 2;

  const loopReturnNode: ApLoopReturnNode = {
    id: `${step.name}-loop-return-node`,
    type: ApNodeType.LOOP_RETURN_NODE,
    position: {
      x: deltaLeftX + flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
      y:
        flowUtilConsts.AP_NODE_SIZE.STEP.height +
        flowUtilConsts.VERTICAL_OFFSET_BETWEEN_LOOP_AND_CHILD +
        childGraphBoundingBox.height / 2,
    },
    data: {},
    selectable: false,
  };
  const childGraphAfterOffset = offsetGraph(childGraph, {
    x:
      deltaLeftX +
      flowUtilConsts.AP_NODE_SIZE.STEP.width +
      flowUtilConsts.HORIZONTAL_SPACE_BETWEEN_NODES +
      childGraphBoundingBox.left,
    y:
      flowUtilConsts.VERTICAL_OFFSET_BETWEEN_LOOP_AND_CHILD +
      flowUtilConsts.AP_NODE_SIZE.STEP.height,
  });
  const edges: ApEdge[] = [
    {
      id: `${step.name}-loop-start-edge`,
      source: step.name,
      target: `${childGraph.nodes[0].id}`,
      type: ApEdgeType.LOOP_START_EDGE as const,
      data: {
        isLoopEmpty: isNil(step.firstLoopAction),
      },
    },
    {
      id: `${step.name}-loop-return-node`,
      source: `${childGraph.nodes[childGraph.nodes.length - 1].id}`,
      target: `${step.name}-loop-return-node`,
      type: ApEdgeType.LOOP_RETURN_EDGE as const,
      data: {
        parentStepName: step.name,
        isLoopEmpty: isNil(step.firstLoopAction),
        drawArrowHeadAfterEnd: !isNil(step.nextAction),
        verticalSpaceBetweenReturnNodeStartAndEnd:
          childGraphBoundingBox.height +
          flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
      },
    },
  ];

  const subgraphEndSubNode: ApGraphEndNode = {
    id: `${step.name}-loop-subgraph-end`,
    type: ApNodeType.GRAPH_END_WIDGET,
    position: {
      x: flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
      y:
        flowUtilConsts.AP_NODE_SIZE.STEP.height +
        flowUtilConsts.VERTICAL_OFFSET_BETWEEN_LOOP_AND_CHILD +
        childGraphBoundingBox.height +
        flowUtilConsts.ARC_LENGTH +
        flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
    },
    data: {},
    selectable: false,
  };

  return {
    nodes: [loopReturnNode, ...childGraphAfterOffset.nodes, subgraphEndSubNode],
    edges: [...edges, ...childGraphAfterOffset.edges],
  };
};

const buildRouterChildGraph = (step: RouterAction) => {
  const childGraphs = step.children.map((branch, index) => {
    return branch
      ? buildGraph(branch)
      : createBigAddButtonGraph(step, {
          parentStepName: step.name,
          stepLocationRelativeToParent:
            StepLocationRelativeToParent.INSIDE_BRANCH,
          branchIndex: index,
          edgeId: `${step.name}-branch-${index}-start-edge`,
        });
  });

  const childGraphsAfterOffset = offsetRouterChildSteps(childGraphs);

  const maxHeight = Math.max(
    ...childGraphsAfterOffset.map((cg) => calculateGraphBoundingBox(cg).height),
  );

  const subgraphEndSubNode: ApGraphEndNode = {
    id: `${step.name}-branch-subgraph-end`,
    type: ApNodeType.GRAPH_END_WIDGET,
    position: {
      x: flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
      y:
        flowUtilConsts.AP_NODE_SIZE.STEP.height +
        flowUtilConsts.VERTICAL_OFFSET_BETWEEN_ROUTER_AND_CHILD +
        maxHeight +
        flowUtilConsts.ARC_LENGTH +
        flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
    },
    data: {},
    selectable: false,
  };
  const edges: ApEdge[] = childGraphsAfterOffset
    .map((childGraph, branchIndex) => {
      return [
        {
          id: `${step.name}-branch-${branchIndex}-start-edge`,
          source: step.name,
          target: `${childGraph.nodes[0].id}`,
          type: ApEdgeType.ROUTER_START_EDGE as const,
          data: {
            isBranchEmpty: isNil(step.children[branchIndex]),
            label:
              step.settings.branches[branchIndex]?.branchName ??
              `${t('Branch')} ${branchIndex + 1} (missing branch)`,
            branchIndex,
            stepLocationRelativeToParent:
              StepLocationRelativeToParent.INSIDE_BRANCH as const,
            drawHorizontalLine:
              branchIndex === 0 ||
              branchIndex === childGraphsAfterOffset.length - 1,
            drawStartingVerticalLine: branchIndex === 0,
          },
        },
        {
          id: `${step.name}-branch-${branchIndex}-end-edge`,
          source: `${childGraph.nodes.at(-1)!.id}`,
          target: subgraphEndSubNode.id,
          type: ApEdgeType.ROUTER_END_EDGE as const,
          data: {
            drawEndingVerticalLine: branchIndex === 0,
            verticalSpaceBetweenLastNodeInBranchAndEndLine:
              subgraphEndSubNode.position.y -
              childGraph.nodes.at(-1)!.position.y -
              flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS -
              flowUtilConsts.ARC_LENGTH,
            drawHorizontalLine:
              branchIndex === 0 ||
              branchIndex === childGraphsAfterOffset.length - 1,
            routerOrBranchStepName: step.name,
            isNextStepEmpty: isNil(step.nextAction),
          },
        },
      ];
    })
    .flat();

  return {
    nodes: [
      ...childGraphsAfterOffset.map((cg) => cg.nodes).flat(),
      subgraphEndSubNode,
    ],
    edges: [...childGraphsAfterOffset.map((cg) => cg.edges).flat(), ...edges],
  };
};

const buildMultipleTriggersGraph = (triggers: FlowTrigger[]): ApGraph => {
  // SAFETY CHECK: Never allow this function to run with less than 2 triggers
  if (triggers.length < 2) {
    console.error('[ERROR buildMultipleTriggersGraph] Called with less than 2 triggers! Falling back to single trigger graph.');
    // Fall back to single trigger graph
    return buildGraph(triggers[0]);
  }
  
  // SIMPLE APPROACH: Build each trigger's flow independently, then merge them
  // No router-like branching - just simple direct connections
  
  // Calculate total width of all triggers for even spacing
  const totalTriggersWidth = triggers.length * flowUtilConsts.AP_NODE_SIZE.STEP.width + 
    (triggers.length - 1) * flowUtilConsts.HORIZONTAL_SPACE_BETWEEN_NODES;
  const startX = -totalTriggersWidth / 2;
  
  // Build trigger nodes - place them side by side with even spacing
  const triggerNodes: ApStepNode[] = triggers.map((trigger, index) => {
    return {
      id: trigger.name,
      type: ApNodeType.STEP as const,
      position: { 
        x: startX + index * (flowUtilConsts.AP_NODE_SIZE.STEP.width + flowUtilConsts.HORIZONTAL_SPACE_BETWEEN_NODES),
        y: 0 
      },
      data: {
        step: trigger,
      },
      selectable: true,
      draggable: true,
      style: {
        pointerEvents: 'all',
      },
    };
  });
  
  // Find the first common action where all triggers converge (if any)
  const findFirstCommonAction = (): FlowAction | undefined => {
    if (triggers.length === 0) return undefined;
    
    const getActionsFromTrigger = (trigger: FlowTrigger): FlowAction[] => {
      const actions: FlowAction[] = [];
      let current: FlowAction | undefined = trigger.nextAction;
      while (current) {
        actions.push(current);
        current = current.nextAction;
      }
      return actions;
    };
    
    const firstTriggerActions = getActionsFromTrigger(triggers[0]);
    if (firstTriggerActions.length === 0) return undefined;
    
    for (const action of firstTriggerActions) {
      const actionName = action.name;
      const isInAllTriggers = triggers.every(trigger => {
        const triggerActions = getActionsFromTrigger(trigger);
        return triggerActions.some(a => a.name === actionName);
      });
      
      if (isInAllTriggers) {
        return action;
      }
    }
    
    return undefined;
  };
  
  const firstCommonAction = findFirstCommonAction();
  
  // Build graphs for each trigger's unique path (before common action)
  type TriggerGraph = {
    nodes: ApNode[];
    edges: ApEdge[];
    hasActions: boolean;
    lastAction?: FlowAction;
  };
  
  const triggerGraphs: TriggerGraph[] = triggers.map((trigger, index) => {
    if (!trigger.nextAction) {
      // No next action - return empty graph, we'll add button later
      return {
        nodes: [] as ApNode[],
        edges: [] as ApEdge[],
        hasActions: false,
      };
    }
    
    // Check if this trigger goes directly to common action
    if (firstCommonAction && trigger.nextAction.name === firstCommonAction.name) {
      return {
        nodes: [] as ApNode[],
        edges: [] as ApEdge[],
        hasActions: false,
      };
    }
    
    // Collect actions until we reach common action
    let currentAction: FlowAction | undefined = trigger.nextAction;
    const uniqueActions: FlowAction[] = [];
    
    while (currentAction) {
      if (firstCommonAction && currentAction.name === firstCommonAction.name) {
        break;
      }
      uniqueActions.push(currentAction);
      currentAction = currentAction.nextAction;
      if (uniqueActions.length > 100) break; // Safety
    }
    
    if (uniqueActions.length === 0) {
      return {
        nodes: [] as ApNode[],
        edges: [] as ApEdge[],
        hasActions: false,
      };
    }
    
    // Build graph from first unique action
    const uniqueFlowGraph = buildGraph(uniqueActions[0]);
    
    // Offset to position below trigger
    const offsetY = flowUtilConsts.AP_NODE_SIZE.STEP.height + flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS;
    const offsetX = triggerNodes[index].position.x;
    
    return {
      nodes: offsetGraph(uniqueFlowGraph, { x: offsetX, y: offsetY }).nodes,
      edges: offsetGraph(uniqueFlowGraph, { x: offsetX, y: offsetY }).edges,
      hasActions: true,
      lastAction: uniqueActions[uniqueActions.length - 1],
    };
  });
  
  // Build common flow graph (shared by all triggers)
  const commonFlowGraph = firstCommonAction ? buildGraph(firstCommonAction) : {
    nodes: [],
    edges: [],
  };
  
  // Position common flow below all trigger branches
  const maxTriggerBranchHeight = Math.max(
    ...triggerGraphs.map(g => calculateGraphBoundingBox(g).height),
    0
  );
  const commonFlowOffsetY = flowUtilConsts.AP_NODE_SIZE.STEP.height + 
    flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS + 
    maxTriggerBranchHeight + 
    flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS;
  const commonFlowOffsetX = 0; // Center it
  
  const offsetCommonFlow = offsetGraph(commonFlowGraph, {
    x: commonFlowOffsetX,
    y: commonFlowOffsetY,
  });
  
  // Create edges from triggers to their first actions
  const triggerToActionEdges: ApEdge[] = [];
  
  triggerGraphs.forEach((triggerGraph, index) => {
    const trigger = triggers[index];
    const triggerNode = triggerNodes[index];
    
    if (trigger.nextAction) {
      if (triggerGraph.hasActions) {
        // Trigger has unique actions - connect to first unique action
        const firstActionNode = triggerGraph.nodes.find(node => 
          node.type === ApNodeType.STEP && 
          node.data.step?.name === trigger.nextAction?.name
        );
        
        if (firstActionNode) {
          triggerToActionEdges.push({
            id: `${trigger.name}-to-${trigger.nextAction.name}-edge`,
            source: triggerNode.id,
            target: firstActionNode.id,
            type: ApEdgeType.STRAIGHT_LINE as const,
            data: {
              drawArrowHead: true,
              parentStepName: trigger.name,
            },
          });
        }
      } else if (firstCommonAction) {
        // Trigger goes directly to common action
        const firstCommonNode = offsetCommonFlow.nodes.find(node => 
          node.type === ApNodeType.STEP && 
          node.data.step?.name === firstCommonAction.name
        );
        
        if (firstCommonNode) {
          triggerToActionEdges.push({
            id: `${trigger.name}-to-${firstCommonAction.name}-edge`,
            source: triggerNode.id,
            target: firstCommonNode.id,
            type: ApEdgeType.STRAIGHT_LINE as const,
            data: {
              drawArrowHead: true,
              parentStepName: trigger.name,
            },
          });
        }
      } else {
        // No actions - add button
        const addButtonGraph = createBigAddButtonGraph(trigger as any, {
          parentStepName: trigger.name,
          stepLocationRelativeToParent: StepLocationRelativeToParent.AFTER,
          edgeId: `${trigger.name}-add-button-edge`,
        });
        
        const addButtonNode = addButtonGraph.nodes.find(node => 
          node.type === ApNodeType.BIG_ADD_BUTTON
        );
        
        if (addButtonNode) {
          addButtonNode.position = {
            x: triggerNode.position.x,
            y: flowUtilConsts.AP_NODE_SIZE.STEP.height + flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
          };
          
          triggerGraph.nodes.push(addButtonNode);
          triggerGraph.edges.push(...addButtonGraph.edges);
          
          triggerToActionEdges.push({
            id: `${trigger.name}-to-add-button-edge`,
            source: triggerNode.id,
            target: addButtonNode.id,
            type: ApEdgeType.STRAIGHT_LINE as const,
            data: {
              drawArrowHead: false,
              parentStepName: trigger.name,
            },
          });
        }
      }
    }
  });
  
  // Create edges from trigger branches to common flow (if they have unique actions)
  const branchToCommonEdges: ApEdge[] = [];
  
  triggerGraphs.forEach((triggerGraph, index) => {
    if (triggerGraph.hasActions && triggerGraph.lastAction && firstCommonAction) {
      const lastNodeInBranch = triggerGraph.nodes
        .filter(node => node.type === ApNodeType.STEP)
        .find(node => node.data.step?.name === triggerGraph.lastAction?.name);
      
      const firstCommonNode = offsetCommonFlow.nodes.find(node => 
        node.type === ApNodeType.STEP && 
        node.data.step?.name === firstCommonAction.name
      );
      
      if (lastNodeInBranch && firstCommonNode) {
        branchToCommonEdges.push({
          id: `${triggerGraph.lastAction.name}-to-${firstCommonAction.name}-edge`,
          source: lastNodeInBranch.id,
          target: firstCommonNode.id,
          type: ApEdgeType.STRAIGHT_LINE as const,
          data: {
            drawArrowHead: true,
            parentStepName: triggers[index].name,
          },
        });
      }
    }
  });
  
  // Collect all nodes and edges
  const allNodes: ApNode[] = [
    ...triggerNodes,
    ...triggerGraphs.flatMap(g => g.nodes),
    ...offsetCommonFlow.nodes.filter(n => n.type !== ApNodeType.GRAPH_END_WIDGET),
  ];
  
  const allEdges: ApEdge[] = [
    ...triggerToActionEdges,
    ...triggerGraphs.flatMap(g => g.edges),
    ...branchToCommonEdges,
    ...offsetCommonFlow.edges,
  ];
  
  // Find or create the graph end widget
  const allStepNodes = allNodes.filter(node => node.type === ApNodeType.STEP) as ApStepNode[];
  const lastStepNode = allStepNodes.reduce((last, current) => {
    if (!last) return current;
    return current.position.y > last.position.y ? current : last;
  }, undefined as ApStepNode | undefined);
  
  let graphEndWidget: ApGraphEndNode;
  if (lastStepNode) {
    graphEndWidget = {
      id: 'flow-end-widget',
      type: ApNodeType.GRAPH_END_WIDGET,
      position: {
        x: lastStepNode.position.x + flowUtilConsts.AP_NODE_SIZE.STEP.width / 2,
        y: lastStepNode.position.y + 
           flowUtilConsts.AP_NODE_SIZE.STEP.height + 
           flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
      },
      data: {
        showWidget: true,
      },
      selectable: false,
    };
  } else {
    // No steps - place end widget below triggers
    const centerX = triggerNodes.length > 0 
      ? triggerNodes[Math.floor(triggerNodes.length / 2)].position.x
      : 0;
    graphEndWidget = {
      id: 'flow-end-widget',
      type: ApNodeType.GRAPH_END_WIDGET,
      position: {
        x: centerX,
        y: flowUtilConsts.AP_NODE_SIZE.STEP.height + flowUtilConsts.VERTICAL_SPACE_BETWEEN_STEPS,
      },
      data: {
        showWidget: true,
      },
      selectable: false,
    };
  }
  
  allNodes.push(graphEndWidget);
  
  return {
    nodes: allNodes,
    edges: allEdges,
  };
};

const offsetRouterChildSteps = (childGraphs: ApGraph[]) => {
  const childGraphsBoundingBoxes = childGraphs.map((childGraph) =>
    calculateGraphBoundingBox(childGraph),
  );
  const totalWidth =
    childGraphsBoundingBoxes.reduce((acc, current) => acc + current.width, 0) +
    flowUtilConsts.HORIZONTAL_SPACE_BETWEEN_NODES * (childGraphs.length - 1);
  let deltaLeftX =
    -(
      totalWidth -
      childGraphsBoundingBoxes[0].left -
      childGraphsBoundingBoxes[childGraphs.length - 1].right
    ) /
      2 -
    childGraphsBoundingBoxes[0].left;

  return childGraphsBoundingBoxes.map((childGraphBoundingBox, index) => {
    const x = deltaLeftX + childGraphBoundingBox.left;
    deltaLeftX +=
      childGraphBoundingBox.width +
      flowUtilConsts.HORIZONTAL_SPACE_BETWEEN_NODES;
    return offsetGraph(childGraphs[index], {
      x,
      y:
        flowUtilConsts.AP_NODE_SIZE.STEP.height +
        flowUtilConsts.VERTICAL_OFFSET_BETWEEN_ROUTER_AND_CHILD,
    });
  });
};

const createAddOperationFromAddButtonData = (data: ApButtonData) => {
  if (
    data.stepLocationRelativeToParent ===
    StepLocationRelativeToParent.INSIDE_BRANCH
  ) {
    return {
      type: FlowOperationType.ADD_ACTION,
      actionLocation: {
        parentStep: data.parentStepName,
        stepLocationRelativeToParent: data.stepLocationRelativeToParent,
        branchIndex: data.branchIndex,
      },
    } as const;
  }
  return {
    type: FlowOperationType.ADD_ACTION,
    actionLocation: {
      parentStep: data.parentStepName,
      stepLocationRelativeToParent: data.stepLocationRelativeToParent,
    },
  } as const;
};

const isSkipped = (stepName: string, trigger: FlowTrigger) => {
  const step = flowStructureUtil.getStep(stepName, trigger);
  if (
    isNil(step) ||
    step.type === FlowTriggerType.EMPTY ||
    step.type === FlowTriggerType.PIECE
  ) {
    return false;
  }
  const skippedParents = flowStructureUtil
    .findPathToStep(trigger, stepName)
    .filter(
      (stepInPath) =>
        stepInPath.type === FlowActionType.LOOP_ON_ITEMS ||
        stepInPath.type === FlowActionType.ROUTER,
    )
    .filter((routerOrLoop) =>
      flowStructureUtil.isChildOf(routerOrLoop, stepName),
    )
    .filter((parent) => parent.skip);

  return skippedParents.length > 0 || !!step.skip;
};

const getStepStatus = (
  stepName: string | undefined,
  run: FlowRun | null,
  loopIndexes: Record<string, number>,
  flowVersion: FlowVersion,
) => {
  if (isNil(run) || isNil(stepName) || isNil(run.steps)) {
    return undefined;
  }
  const stepOutput = flowRunUtils.extractStepOutput(
    stepName,
    loopIndexes,
    run.steps,
    flowVersion.trigger,
  );
  return stepOutput?.status;
};

export const flowCanvasUtils = {
  convertFlowVersionToGraph(version: FlowVersion, multipleTriggersEnabled: boolean = false): ApGraph {
    // Get triggers using compatibility helper
    const triggers = triggerCompatibility.getTriggers(version, multipleTriggersEnabled);
    
    console.debug('[DEBUG convertFlowVersionToGraph]', {
      multipleTriggersEnabled,
      triggersCount: triggers.length,
      versionTriggersCount: version.triggers?.length ?? 0,
      hasTriggersArray: !!version.triggers,
      triggersArrayIsArray: Array.isArray(version.triggers),
    });
    
    // CRITICAL: Only use multiple triggers graph if we ACTUALLY have 2+ triggers
    // Even if feature flag is enabled, single trigger should use standard graph
    // Must check BOTH version.triggers.length AND triggers.length to be absolutely sure
    const actualTriggerCount = triggers.length;
    const versionTriggerCount = version.triggers?.length ?? 0;
    
    const hasMultipleTriggers = multipleTriggersEnabled && 
      version.triggers && 
      Array.isArray(version.triggers) && 
      versionTriggerCount > 1 &&  // Must be > 1, not >= 1
      actualTriggerCount > 1;     // Must be > 1, not >= 1
    
    console.debug('[DEBUG convertFlowVersionToGraph] Decision:', {
      hasMultipleTriggers,
      actualTriggerCount,
      versionTriggerCount,
      willUseMultipleTriggersGraph: hasMultipleTriggers,
    });
    
    // ABSOLUTE CHECK: Never use multiple triggers graph with just one trigger
    if (hasMultipleTriggers && actualTriggerCount > 1 && versionTriggerCount > 1) {
      console.debug('[DEBUG convertFlowVersionToGraph] Using multiple triggers graph');
      return buildMultipleTriggersGraph(triggers);
    }
    
    // Single trigger (backward compatible) or feature flag disabled
    // Use standard buildGraph which creates a simple linear flow
    console.debug('[DEBUG convertFlowVersionToGraph] Using single trigger graph');
    const graph = buildGraph(triggers[0]);
    const graphEndWidget = graph.nodes.findLast(
      (node) => node.type === ApNodeType.GRAPH_END_WIDGET,
    ) as ApGraphEndNode;
    if (graphEndWidget) {
      graphEndWidget.data.showWidget = true;
    } else {
      console.warn('Flow end widget not found');
    }
    return graph;
  },
  createFocusStepInGraphParams,
  calculateGraphBoundingBox,
  createAddOperationFromAddButtonData,
  isSkipped,
  getStepStatus,
};
