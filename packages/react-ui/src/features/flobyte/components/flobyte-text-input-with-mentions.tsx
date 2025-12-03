import Document from '@tiptap/extension-document';
import HardBreak from '@tiptap/extension-hard-break';
import History from '@tiptap/extension-history';
import Mention, { MentionNodeAttrs } from '@tiptap/extension-mention';
import Paragraph from '@tiptap/extension-paragraph';
import Placeholder from '@tiptap/extension-placeholder';
import Text from '@tiptap/extension-text';
import { useEditor, EditorContent } from '@tiptap/react';
import React, { useMemo, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { isNil } from '@activepieces/shared';
import { useFlobyteMentionContext } from '../contexts/flobyte-mention-context';

// Import CSS from Activepieces
import '@/app/builder/piece-properties/text-input-with-mentions/tip-tap.css';

// Add custom styles for better text spacing
const customStyles = `
    .ap-text-with-mentions {
        min-height: 36px !important;
    }
    .ap-text-with-mentions .tiptap {
        line-height: 1.6 !important;
        letter-spacing: 0.01em !important;
        word-wrap: break-word !important;
        overflow-wrap: break-word !important;
        padding: 0 !important;
        margin: 0 !important;
        min-height: 20px !important;
    }
    .ap-text-with-mentions .tiptap p {
        margin: 0 !important;
        padding: 0 !important;
        word-wrap: break-word !important;
        overflow-wrap: break-word !important;
        line-height: 1.6 !important;
    }
    .ap-text-with-mentions .tiptap p + p {
        margin-top: 0.25em !important;
    }
    .ap-text-with-mentions .tiptap .mention {
        padding: 1px 4px !important;
        margin: 0 2px !important;
        display: inline-block !important;
        white-space: nowrap !important;
        border-radius: 3px !important;
    }
    .ap-text-with-mentions .tiptap p.is-editor-empty:first-child::before {
        white-space: normal !important;
        word-wrap: break-word !important;
        overflow-wrap: break-word !important;
        line-height: 1.6 !important;
    }
`;

// Inject styles if not already added
if (typeof document !== 'undefined' && !document.getElementById('flobyte-mention-styles')) {
    const styleSheet = document.createElement('style');
    styleSheet.id = 'flobyte-mention-styles';
    styleSheet.textContent = customStyles;
    document.head.appendChild(styleSheet);
}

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

type FlobyteTextInputWithMentionsProps = {
    className?: string;
    initialValue?: unknown;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    nodes: FlobyteNode[];
    currentNodeId?: string; // Exclude current node from mentions
};

const createExtensions = (placeholder?: string, mentionSuggestions: Array<{ id: string; label: string; icon?: string }> = []) => {
    return [
        Document,
        History,
        HardBreak,
        Placeholder.configure({
            placeholder,
        }),
        Paragraph.configure({
            HTMLAttributes: {},
        }),
        Text,
        Mention.configure({
            suggestion: {
                char: '@',
                items: ({ query }: { query: string }) => {
                    if (!query) return mentionSuggestions.slice(0, 10);
                    return mentionSuggestions
                        .filter((item) =>
                            item.label.toLowerCase().includes(query.toLowerCase())
                        )
                        .slice(0, 10);
                },
            },
            deleteTriggerWithBackspace: true,
            renderHTML({ node }) {
                const mentionAttrs: MentionNodeAttrs = node.attrs as unknown as MentionNodeAttrs;
                return generateMentionHtmlElement(mentionAttrs);
            },
        }),
    ];
};

function convertToText(value: unknown): string {
    if (isNil(value)) {
        return '';
    }
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number') {
        return value.toString();
    }
    return JSON.stringify(value);
}

type FlobyteMentionAttrs = {
    displayText: string;
    serverValue: string;
    logoUrl?: string;
};

function generateMentionHtmlElement(mentionAttrs: MentionNodeAttrs) {
    const mentionElement = document.createElement('span');
    
    // Parse the label which contains JSON with displayText, serverValue, and logoUrl
    let apMentionNodeAttrs: FlobyteMentionAttrs;
    try {
        apMentionNodeAttrs = JSON.parse(mentionAttrs.label || '{}');
    } catch {
        // Fallback if label is not JSON
        apMentionNodeAttrs = {
            displayText: mentionAttrs.label || mentionAttrs.id || '',
            serverValue: mentionAttrs.id || '',
        };
    }
    
    mentionElement.className =
        'inline-flex bg-muted/10 break-all my-1 mx-[1px] border border-[#9e9e9e] border-solid items-center gap-2 py-1 px-2 rounded-[3px] text-muted-foreground';
    mentionElement.dataset.id = mentionAttrs.id || '';
    mentionElement.dataset.label = mentionAttrs.label || '';
    mentionElement.dataset.displayText = apMentionNodeAttrs.displayText;
    mentionElement.dataset.type = 'mention';
    mentionElement.contentEditable = 'false';

    if (apMentionNodeAttrs.logoUrl) {
        const imgElement = document.createElement('img');
        imgElement.src = apMentionNodeAttrs.logoUrl;
        imgElement.className = 'object-contain w-4 h-4';
        mentionElement.appendChild(imgElement);
    } else {
        const emptyImagePlaceHolder = document.createElement('span');
        emptyImagePlaceHolder.className = 'h-4 -mr-2';
        mentionElement.appendChild(emptyImagePlaceHolder);
    }

    const mentiontextDiv = document.createTextNode(
        apMentionNodeAttrs.displayText,
    );
    mentionElement.setAttribute('serverValue', apMentionNodeAttrs.serverValue);

    mentionElement.appendChild(mentiontextDiv);
    return mentionElement;
}

function convertTextToTipTapJsonContent(
    userInputText: string,
    nodes: FlobyteNode[],
): Array<{
    type: 'paragraph';
    content: Array<{ type: string; text?: string; attrs?: any }>;
}> {
    // First, clean up any HTML tags that might be in the text
    let cleanText = userInputText;
    if (cleanText.includes('<') && cleanText.includes('>')) {
        // Remove HTML tags but preserve text content
        cleanText = cleanText.replace(/<[^>]*>/g, '').trim();
    }
    
    const VARIABLE_PATTERN = /\{\{([^}]+)\}\}/g;
    const inputSplitToNodesContent = cleanText
        .split(VARIABLE_PATTERN)
        .map((el) => el.split(/\n/))
        .flat(1)
        .filter((el) => el);

    return inputSplitToNodesContent.reduce<Array<{
        type: 'paragraph';
        content: Array<{ type: string; text?: string; attrs?: any }>;
    }>>(
        (result, node) => {
            if (node === '\n') {
                result.push({
                    type: 'paragraph',
                    content: [],
                });
            } else if (node.match(VARIABLE_PATTERN)) {
                const match = node.match(VARIABLE_PATTERN);
                if (match) {
                    const variablePath = match[0].replace(/\{\{|\}\}/g, '');
                    result[result.length - 1].content.push(
                        createMentionNodeFromText(variablePath, nodes),
                    );
                }
            } else {
                result[result.length - 1].content.push({
                    type: 'text',
                    text: node,
                });
            }
            return result;
        },
        [
            {
                content: [],
                type: 'paragraph',
            },
        ],
    );
}

function createMentionNodeFromText(
    variablePath: string,
    nodes: FlobyteNode[],
): { type: 'mention'; attrs: MentionNodeAttrs } {
    // Handle null or undefined variablePath
    if (!variablePath || typeof variablePath !== 'string') {
        variablePath = '';
    }
    
    // Parse variable path like "node_1.output.text" or "node_1.output" or just "question"
    const parts = variablePath.split('.');
    const nodeId = parts[0] || '';
    const outputPath = parts.slice(1).join('.');

    const node = nodes.find((n) => n.id === nodeId || n.data?.name === nodeId);
    
    let displayText: string;
    let logoUrl: string | undefined;
    
    if (node) {
        // Node reference found
        const nodeLabel = node.data?.label || node.data?.name || nodeId;
        logoUrl = node.data?.icon;
        
        // Find node index for display (like "1. Node Name")
        const nodeIndex = nodes.findIndex((n) => n.id === nodeId || n.data?.name === nodeId);
        const displayIndex = nodeIndex >= 0 ? nodeIndex + 1 : undefined;
        
        // Build display text
        displayText = nodeLabel;
        if (displayIndex !== undefined) {
            displayText = `${displayIndex}. ${nodeLabel}`;
        }
        if (outputPath) {
            displayText += ` ${outputPath}`;
        }
    } else {
        // Simple variable name (like "question")
        displayText = variablePath;
    }
    
    // Create mention attrs in the same format as Activepieces
    const mentionAttrs: FlobyteMentionAttrs = {
        displayText,
        serverValue: `{{${variablePath}}}`,
        logoUrl,
    };

    return {
        type: 'mention',
        attrs: {
            id: variablePath,
            label: JSON.stringify(mentionAttrs),
        },
    };
}

function convertTiptapJsonToText(jsonContent: any): string {
    if (!jsonContent || !jsonContent.content) {
        return '';
    }

    const convertNodes = (nodes: any[]): string => {
        return nodes
            .map((node: any) => {
                if (node.type === 'text') {
                    // Replace &nbsp; with normal space
                    return node.text ? node.text.replaceAll('\u00A0', ' ') : '';
                }
                if (node.type === 'mention') {
                    // Parse the label JSON to get serverValue
                    if (node.attrs?.label) {
                        try {
                            const mentionAttrs = JSON.parse(node.attrs.label);
                            return mentionAttrs.serverValue || `{{${node.attrs.id}}}`;
                        } catch {
                            return `{{${node.attrs.id}}}`;
                        }
                    }
                    return `{{${node.attrs.id}}}`;
                }
                if (node.type === 'hardBreak') {
                    return '\n';
                }
                if (node.type === 'paragraph' && node.content) {
                    return convertNodes(node.content);
                }
                return '';
            })
            .join('');
    };

    const paragraphs = jsonContent.content.map((paragraph: any, index: number) => {
        if (!paragraph.content) return '';
        const content = convertNodes(paragraph.content);
        return content + (index < jsonContent.content.length - 1 ? '\n' : '');
    });

    return paragraphs.join('');
}

export const FlobyteTextInputWithMentions: React.FC<FlobyteTextInputWithMentionsProps> = ({
    className,
    initialValue,
    onChange,
    disabled,
    placeholder,
    nodes,
    currentNodeId,
}) => {
    const { setInsertMentionHandler } = useFlobyteMentionContext();
    // Filter out current node and create mention suggestions
    const availableNodes = useMemo(() => {
        return nodes.filter((node) => node.id !== currentNodeId);
    }, [nodes, currentNodeId]);

    const mentionSuggestions = useMemo(() => {
        return availableNodes.flatMap((node, index) => {
            const suggestions: Array<{ id: string; label: string; icon?: string }> = [];
            const nodeId = node.id;
            const nodeLabel = node.data?.label || node.data?.name || nodeId;
            const nodeIcon = node.data?.icon;
            const displayIndex = index + 1;

            // Add node output as a mention
            if (node.data?.outputParams && node.data.outputParams.length > 0) {
                node.data.outputParams.forEach((output: any) => {
                    const outputName = output.name || output.label;
                    suggestions.push({
                        id: `${nodeId}.output.${outputName}`,
                        label: `${displayIndex}. ${nodeLabel} ${outputName}`,
                        icon: nodeIcon,
                    });
                });
            } else {
                // Default output if no specific outputs defined
                suggestions.push({
                    id: `${nodeId}.output`,
                    label: `${displayIndex}. ${nodeLabel}`,
                    icon: nodeIcon,
                });
            }

            return suggestions;
        });
    }, [availableNodes]);

    const editorContent = useMemo(() => {
        let text = convertToText(initialValue);
        
        // Clean HTML tags if present
        if (text.includes('<') && text.includes('>')) {
            // Try to extract mention from HTML
            const parser = new DOMParser();
            const doc = parser.parseFromString(text, 'text/html');
            const mentionSpans = doc.querySelectorAll('span[data-type="mention"]');
            
            if (mentionSpans.length > 0) {
                // Extract mention data and rebuild text
                let rebuiltText = text;
                mentionSpans.forEach((span) => {
                    const mentionId = span.getAttribute('data-id');
                    const serverValue = span.getAttribute('serverValue');
                    if (mentionId) {
                        // Replace HTML span with mention format
                        const replacement = serverValue || `{{${mentionId}}}`;
                        rebuiltText = rebuiltText.replace(span.outerHTML, replacement);
                    }
                });
                // Also remove any <p> tags
                rebuiltText = rebuiltText.replace(/<p>/g, '').replace(/<\/p>/g, '').trim();
                text = rebuiltText;
            } else {
                // No mentions found, clean HTML tags
                text = text.replace(/<[^>]*>/g, '').trim();
            }
        }
        
        return {
            type: 'doc',
            content: convertTextToTipTapJsonContent(text, availableNodes),
        };
    }, [initialValue, availableNodes]);

    const editor = useEditor({
        editable: !disabled,
        extensions: createExtensions(placeholder, mentionSuggestions),
        content: editorContent,
        editorProps: {
            attributes: {
                class: cn(
                    className ??
                        'w-full rounded-sm border shadow-sm border-input bg-background px-3 min-h-[36px] py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
                    'ap-text-with-mentions',
                    {
                        'cursor-not-allowed opacity-50': disabled,
                    },
                ),
            },
        },
        onUpdate: ({ editor }) => {
            const editorContent = editor.getJSON();
            const textResult = convertTiptapJsonToText(editorContent);
            if (onChange) {
                onChange(textResult);
            }
        },
        onFocus: () => {
            // Set up mention insertion handler for data selector
            const insertMention = (propertyPath: string) => {
                if (!propertyPath || typeof propertyPath !== 'string') {
                    console.warn('[FlobyteTextInputWithMentions] Invalid propertyPath for mention insertion:', propertyPath);
                    return;
                }
                try {
                    console.log('[FlobyteTextInputWithMentions] Inserting mention:', propertyPath);
                    const mentionNode = createMentionNodeFromText(propertyPath, availableNodes);
                    if (editor) {
                        editor.chain().focus().insertContent(mentionNode).run();
                        console.log('[FlobyteTextInputWithMentions] Mention inserted successfully');
                    } else {
                        console.warn('[FlobyteTextInputWithMentions] Editor not available');
                    }
                } catch (error) {
                    console.error('[FlobyteTextInputWithMentions] Error inserting mention:', error, { propertyPath, availableNodes });
                }
            };
            setInsertMentionHandler(insertMention);
        },
        onBlur: ({ event }) => {
            // Only clear handler if we're not clicking on the data selector
            // TipTap's onBlur provides { editor, event, transaction }
            const relatedTarget = (event as FocusEvent).relatedTarget as HTMLElement;
            if (!relatedTarget || !relatedTarget.closest('.ap-data-selector')) {
                // Clear handler when input loses focus (unless clicking on data selector)
                setInsertMentionHandler(null);
            }
        },
    });

    // Update editor content when initialValue changes
    useEffect(() => {
        if (editor && initialValue !== undefined) {
            const text = convertToText(initialValue);
            // If the text contains HTML, parse it to extract mentions
            let textToUse = text;
            
            if (text.includes('<') && text.includes('>')) {
                // Try to extract mention from HTML
                const parser = new DOMParser();
                const doc = parser.parseFromString(text, 'text/html');
                const mentionSpans = doc.querySelectorAll('span[data-type="mention"]');
                
                if (mentionSpans.length > 0) {
                    // Extract mention data and rebuild text
                    let rebuiltText = text;
                    mentionSpans.forEach((span) => {
                        const mentionId = span.getAttribute('data-id');
                        const serverValue = span.getAttribute('serverValue');
                        if (mentionId) {
                            // Replace HTML span with mention format
                            const replacement = serverValue || `{{${mentionId}}}`;
                            rebuiltText = rebuiltText.replace(span.outerHTML, replacement);
                        }
                    });
                    // Also remove any <p> tags
                    rebuiltText = rebuiltText.replace(/<p>/g, '').replace(/<\/p>/g, '').trim();
                    textToUse = rebuiltText;
                } else {
                    // No mentions found, clean HTML tags
                    textToUse = text.replace(/<[^>]*>/g, '').trim();
                }
            }
            
            // Convert to TipTap format
            const contentToSet = {
                type: 'doc',
                content: convertTextToTipTapJsonContent(textToUse, availableNodes),
            };
            
            // Only update if content actually changed to avoid infinite loops
            try {
                const currentContent = editor.getJSON();
                const currentText = convertTiptapJsonToText(currentContent);
                if (currentText !== textToUse && currentText.trim() !== textToUse.trim()) {
                    editor.commands.setContent(contentToSet, false);
                }
            } catch (e) {
                // If there's an error getting current content, just set the new content
                editor.commands.setContent(contentToSet, false);
            }
        }
    }, [editor, initialValue, availableNodes]);

    return <EditorContent editor={editor} />;
};

