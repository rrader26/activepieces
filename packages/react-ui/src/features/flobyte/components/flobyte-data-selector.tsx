import { t } from 'i18next';
import { SearchXIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronRight } from 'lucide-react';
import { dataSelectorUtils } from '@/app/builder/data-selector/utils';
import { isObject } from '@activepieces/shared';

type FlobyteNode = {
    id: string;
    data: {
        name?: string;
        label?: string;
        outputParams?: Array<{ name: string; label?: string; type?: string }>;
        icon?: string;
        [key: string]: any;
    };
};

type FlobyteDataSelectorNode = {
    key: string;
    label: string;
    icon?: string;
    propertyPath: string;
    children?: FlobyteDataSelectorNode[];
    value?: any;
};

type FlobyteDataSelectorProps = {
    nodes: FlobyteNode[];
    currentNodeId?: string;
    flowId?: string;
    nodeTestResults?: Record<string, any>; // nodeId -> test output
    onSelect: (propertyPath: string) => void;
    parentHeight: number;
    parentWidth: number;
};

const inputWithMentionsCssClass = 'ap-text-with-mentions';
const dataSelectorCssClassSelector = 'ap-data-selector';

const doesElementHaveAnInputThatUsesMentions = (
    element: Element | null,
): boolean => {
    if (!element) {
        return false;
    }
    if (element.classList.contains(inputWithMentionsCssClass)) {
        return true;
    }
    const parent = element.parentElement;
    if (parent) {
        return doesElementHaveAnInputThatUsesMentions(parent);
    }
    return false;
};

const buildDataSelectorTree = (
    nodes: FlobyteNode[],
    currentNodeId?: string,
    nodeTestResults?: Record<string, any>,
): FlobyteDataSelectorNode[] => {
    return nodes
        .filter((node) => node.id !== currentNodeId && node.data)
        .map((node, index) => {
            const nodeId = node.id;
            const nodeLabel = node.data?.label || node.data?.name || nodeId;
            const nodeIcon = node.data?.icon;
            const displayIndex = index + 1;

            // Get test result for this node
            const testResult = nodeTestResults?.[nodeId];
            const testOutput = testResult?.output || testResult?.events || testResult;

            let children: FlobyteDataSelectorNode[] = [];

            // If we have test output, use traverseOutput to build the tree (like Activepieces)
            if (testOutput !== undefined && testOutput !== null) {
                try {
                    // For trigger events, the output is an array of events with payload
                    // We need to handle this specially - use the first event's payload as the output structure
                    let dataToTraverse = testOutput;
                    if (Array.isArray(testOutput) && testOutput.length > 0) {
                        // If it's an array of trigger events, use the first event's payload
                        const firstEvent = testOutput[0];
                        if (firstEvent && firstEvent.payload) {
                            dataToTraverse = firstEvent.payload;
                        } else if (firstEvent && typeof firstEvent === 'object') {
                            // If the event itself is the data, use it
                            dataToTraverse = firstEvent;
                        }
                    }
                    
                    // Check if the data is empty (empty object or empty array)
                    const isEmpty = (
                        (typeof dataToTraverse === 'object' && dataToTraverse !== null && 
                         !Array.isArray(dataToTraverse) && Object.keys(dataToTraverse).length === 0) ||
                        (Array.isArray(dataToTraverse) && dataToTraverse.length === 0)
                    );
                    
                    if (isEmpty) {
                        // Empty output - show a message or just the output node
                        children = [{
                            key: `${nodeId}.output`,
                            label: 'output (empty)',
                            propertyPath: `${nodeId}.output`,
                        }];
                    } else {
                        // Use Activepieces' traverseOutput to build the tree from test results
                        const treeNode = dataSelectorUtils.traverseOutput(
                            nodeLabel,
                            [nodeId, 'output'],
                            dataToTraverse,
                            false, // zipArraysOfProperties
                            true,  // insertable
                        );
                        
                        // Recursively convert Activepieces tree node to Flobyte format
                        const convertTreeNode = (node: any): FlobyteDataSelectorNode => {
                            const children = node.children?.map(convertTreeNode) || undefined;
                            return {
                                key: node.key,
                                label: node.data?.displayName || node.data?.value?.toString() || 'output',
                                propertyPath: node.data?.propertyPath || `${nodeId}.output`,
                                children,
                            };
                        };
                        
                        // If the root node has children, use them; otherwise create a single output node
                        if (treeNode.children && treeNode.children.length > 0) {
                            children = treeNode.children.map(convertTreeNode);
                        } else {
                            // No children, just the output value
                            children = [{
                                key: `${nodeId}.output`,
                                label: 'output',
                                propertyPath: `${nodeId}.output`,
                            }];
                        }
                    }
                } catch (error) {
                    console.error('[FlobyteDataSelector] Error building tree from test result:', error, {
                        nodeId,
                        testResult,
                        testOutput,
                    });
                    // Fall back to default output
                    children = [{
                        key: `${nodeId}.output`,
                        label: 'output',
                        propertyPath: `${nodeId}.output`,
                    }];
                }
            } else {
                // No test result, use output parameters or default
                if (node.data?.outputParams && node.data.outputParams.length > 0) {
                    node.data.outputParams.forEach((output: any) => {
                        const outputName = output.name || output.label;
                        children.push({
                            key: `${nodeId}.output.${outputName}`,
                            label: outputName,
                            propertyPath: `${nodeId}.output.${outputName}`,
                        });
                    });
                } else {
                    // Default output
                    children.push({
                        key: `${nodeId}.output`,
                        label: 'output',
                        propertyPath: `${nodeId}.output`,
                    });
                }
            }

            return {
                key: nodeId,
                label: `${displayIndex}. ${nodeLabel}`,
                icon: nodeIcon,
                propertyPath: `${nodeId}.output`,
                children,
            };
        });
};

const filterNodes = (
    nodes: FlobyteDataSelectorNode[],
    searchTerm: string,
): FlobyteDataSelectorNode[] => {
    if (!searchTerm) return nodes;

    const filtered: FlobyteDataSelectorNode[] = [];
    const lowerSearch = searchTerm.toLowerCase();

    nodes.forEach((node) => {
        const matches = node.label.toLowerCase().includes(lowerSearch);
        const filteredChildren = node.children
            ? filterNodes(node.children, searchTerm)
            : [];

        if (matches || filteredChildren.length > 0) {
            filtered.push({
                ...node,
                children: filteredChildren.length > 0 ? filteredChildren : node.children,
            });
        }
    });

    return filtered;
};

const DataSelectorNodeContent = ({
    node,
    expanded,
    setExpanded,
    depth,
    onSelect,
}: {
    node: FlobyteDataSelectorNode;
    expanded: boolean;
    setExpanded: (expanded: boolean) => void;
    depth: number;
    onSelect: (propertyPath: string) => void;
}) => {
    const hasChildren = node.children && node.children.length > 0;
    // All nodes with a propertyPath can be selected (including parent nodes)
    const isSelectable = !!node.propertyPath;

    const handleChevronClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setExpanded(!expanded);
    };

    const handleRowClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        // Clicking anywhere on the row (except chevron) selects the node
        if (isSelectable && node.propertyPath) {
            console.log('[DataSelectorNodeContent] Click on selectable node:', node.propertyPath);
            onSelect(node.propertyPath);
        }
    };

    return (
        <div
            tabIndex={0}
            onClick={handleRowClick}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleRowClick(e as any);
                }
            }}
            className="w-full max-w-full select-none focus:outline-none hover:bg-accent focus:bg-accent focus:bg-opacity-75 hover:bg-opacity-75 cursor-pointer group"
        >
            <div className="flex-grow max-w-full flex items-center gap-2 min-h-[48px] pr-3 select-none">
                <div
                    style={{
                        minWidth: `${depth * 20 + (depth === 0 ? 0 : 12) + 18}px`,
                    }}
                ></div>
                {hasChildren && (
                    <ChevronRight
                        className={cn(
                            'h-4 w-4 transition-transform flex-shrink-0 cursor-pointer',
                            expanded && 'transform rotate-90',
                        )}
                        onClick={handleChevronClick}
                    />
                )}
                {node.icon && (
                    <div className="flex-shrink-0">
                        <img
                            src={node.icon}
                            alt={node.label}
                            className="w-4 h-4 object-contain dark:invert"
                        />
                    </div>
                )}
                <div 
                    className="truncate flex-1"
                    title={isSelectable ? `Click to insert: ${node.propertyPath}` : node.label}
                >
                    {node.label}
                </div>
                {node.value !== undefined && (
                    <>
                        <div className="flex-shrink-0">:</div>
                        <div className="flex-1 text-primary truncate">
                            {String(node.value)}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

const DataSelectorNode = ({
    node,
    depth,
    searchTerm,
    onSelect,
}: {
    node: FlobyteDataSelectorNode;
    depth: number;
    searchTerm: string;
    onSelect: (propertyPath: string) => void;
}) => {
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        if (searchTerm && depth <= 1) {
            setExpanded(true);
        } else if (!searchTerm) {
            setExpanded(false);
        }
    }, [searchTerm, depth]);

    return (
        <Collapsible
            className="w-full"
            open={expanded}
            onOpenChange={setExpanded}
        >
            <CollapsibleTrigger asChild className="w-full relative">
                <DataSelectorNodeContent
                    node={node}
                    expanded={expanded}
                    setExpanded={setExpanded}
                    depth={depth}
                    onSelect={onSelect}
                />
            </CollapsibleTrigger>
            <CollapsibleContent className="w-full">
                {node.children && node.children.length > 0 && (
                    <div className="flex flex-col">
                        {node.children.map((child) => (
                            <DataSelectorNode
                                depth={depth + 1}
                                node={child}
                                key={child.key}
                                searchTerm={searchTerm}
                                onSelect={onSelect}
                            />
                        ))}
                    </div>
                )}
            </CollapsibleContent>
        </Collapsible>
    );
};

export const FlobyteDataSelector: React.FC<FlobyteDataSelectorProps> = ({
    nodes,
    currentNodeId,
    flowId,
    nodeTestResults = {},
    onSelect,
    parentHeight,
    parentWidth,
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [showDataSelector, setShowDataSelector] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    
    // Import the CSS class constant
    const dataSelectorCssClass = 'ap-data-selector';
    const [availableVariables, setAvailableVariables] = useState<Array<{
        nodeId: string;
        nodeName: string;
        nodeLabel: string;
        variablePath: string;
        displayPath: string;
        type?: string;
        description?: string;
    }>>([]);
    const [loadingVariables, setLoadingVariables] = useState(false);

    // Load available variables from API if flowId and currentNodeId are provided
    // BUT only if we don't have test results (test results take priority)
    useEffect(() => {
        // If we have test results, don't load from API - use test results instead
        const hasTestResults = nodeTestResults && Object.keys(nodeTestResults).length > 0;
        if (hasTestResults) {
            setAvailableVariables([]);
            setLoadingVariables(false);
            return;
        }
        
        if (flowId && currentNodeId) {
            setLoadingVariables(true);
            import('@/features/flobyte/lib/flobyte-api').then(({ flobyteApi }) => {
                flobyteApi.getAvailableVariables(flowId, currentNodeId)
                    .then((vars) => {
                        setAvailableVariables(vars);
                        setLoadingVariables(false);
                    })
                    .catch((error) => {
                        console.error('[FlobyteDataSelector] Failed to load variables:', error);
                        setLoadingVariables(false);
                        // Fall back to building from nodes
                        setAvailableVariables([]);
                    });
            });
        } else {
            // Fall back to building from nodes
            setAvailableVariables([]);
        }
    }, [flowId, currentNodeId, nodes, nodeTestResults]);

    // Build data selector structure from available variables or nodes
    const dataSelectorStructure = useMemo(() => {
        console.log('[FlobyteDataSelector] Building structure:', {
            availableVariablesCount: availableVariables.length,
            nodesCount: nodes.length,
            currentNodeId,
            nodeTestResultsKeys: Object.keys(nodeTestResults || {}),
            nodeTestResults: nodeTestResults,
        });
        
        if (availableVariables.length > 0) {
            // Build tree from API variables
            const nodeMap = new Map<string, FlobyteDataSelectorNode>();
            
            availableVariables.forEach((variable) => {
                if (!nodeMap.has(variable.nodeId)) {
                    const node = nodes.find((n) => n.id === variable.nodeId);
                    nodeMap.set(variable.nodeId, {
                        key: variable.nodeId,
                        label: variable.nodeLabel,
                        icon: node?.data?.icon,
                        propertyPath: `${variable.nodeId}.output`,
                        children: [],
                    });
                }
                
                const node = nodeMap.get(variable.nodeId)!;
                const pathParts = variable.variablePath.split('.');
                if (pathParts.length > 2) {
                    // Has nested path (e.g., nodeId.output.propertyName)
                    const propertyName = pathParts.slice(2).join('.');
                    if (!node.children) {
                        node.children = [];
                    }
                    node.children.push({
                        key: variable.variablePath,
                        label: propertyName,
                        propertyPath: variable.variablePath,
                        value: variable.type,
                    });
                }
            });
            
            return Array.from(nodeMap.values());
        } else {
            // Fall back to building from nodes with test results
            return buildDataSelectorTree(nodes, currentNodeId, nodeTestResults);
        }
    }, [availableVariables, nodes, currentNodeId, nodeTestResults]);

    const filteredNodes = filterNodes(dataSelectorStructure, searchTerm);

    const checkFocus = useCallback(() => {
        const activeElement = document.activeElement;
        // Check if the active element is a code input (should not show data selector)
        const isCodeInput = activeElement?.closest('.code-input, [data-code-input="true"]');
        if (isCodeInput) {
            setShowDataSelector(false);
            return;
        }
        
        const isTextMentionInputFocused =
            (!containerRef.current ||
                containerRef.current.contains(activeElement)) ||
            doesElementHaveAnInputThatUsesMentions(activeElement);
        
        if (isTextMentionInputFocused && activeElement) {
            // Find the input element that uses mentions
            const inputElement = activeElement.closest('.ap-text-with-mentions') as HTMLElement;
            if (inputElement) {
                const rect = inputElement.getBoundingClientRect();
                const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
                
                const dataSelectorWidth = 450;
                const gap = 20;
                let left = rect.left + scrollLeft - dataSelectorWidth - gap;
                
                // Ensure it doesn't go off the left edge of the screen
                if (left < scrollLeft + 10) {
                    left = rect.right + scrollLeft + gap; // Position to the right instead
                }
                
                // Ensure it doesn't go off the bottom of the screen
                let top = rect.top + scrollTop;
                const dataSelectorHeight = 450;
                const viewportHeight = window.innerHeight;
                if (top + dataSelectorHeight > scrollTop + viewportHeight - 20) {
                    top = scrollTop + viewportHeight - dataSelectorHeight - 20;
                }
                
                setPosition({
                    top: Math.max(scrollTop + 10, top),
                    left: left,
                });
            }
        }
        
        setShowDataSelector(isTextMentionInputFocused);
    }, []);

    useEffect(() => {
        document.addEventListener('focusin', checkFocus);
        document.addEventListener('focusout', checkFocus);

        return () => {
            document.removeEventListener('focusin', checkFocus);
            document.removeEventListener('focusout', checkFocus);
        };
    }, [checkFocus]);

    return (
        <div
            ref={containerRef}
            tabIndex={-1} // Use -1 to prevent focus stealing, allowing typing in the input
            style={{
                position: 'fixed',
                top: `${position.top}px`,
                left: `${position.left}px`,
            }}
            className={cn(
                'z-50 transition-all border border-solid border-outline overflow-x-hidden bg-background shadow-lg rounded-md',
                {
                    'opacity-0 pointer-events-none': !showDataSelector,
                },
                dataSelectorCssClassSelector,
            )}
        >
            <div className="text-lg items-center font-semibold px-5 py-2 flex gap-2">
                {t('Data Selector')}
                <div className="flex-grow"></div>
            </div>
            <div
                style={{
                    height: '450px',
                    width: '450px',
                }}
                className="transition-all overflow-hidden"
            >
                <div className="flex items-center gap-2 px-5 py-2">
                    <Input
                        placeholder={t('Search')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <ScrollArea className="transition-all h-[calc(100%-56px)] w-full">
                    {filteredNodes &&
                        filteredNodes.map((node) => (
                            <DataSelectorNode
                                depth={0}
                                key={node.key}
                                node={node}
                                searchTerm={searchTerm}
                                onSelect={onSelect}
                            />
                        ))}
                    {filteredNodes.length === 0 && (
                        <div className="flex items-center justify-center gap-2 mt-5 flex-col">
                            <SearchXIcon className="w-[35px] h-[35px]" />
                            <div className="text-center font-semibold text-md">
                                {t('No matching data')}
                            </div>
                            <div className="text-center">
                                {t('Try adjusting your search')}
                            </div>
                        </div>
                    )}
                </ScrollArea>
            </div>
        </div>
    );
};

