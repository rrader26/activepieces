import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Sparkles, X, Minimize2, Maximize2, Send, MessageSquarePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { aiAppGeneratorApi } from '@/lib/ai-app-generator-api';
import { useToast } from '@/components/ui/use-toast';
import { useChatContext } from './ai-chat-context';
import { collectionsApi } from '@/features/collections/lib/collections-api';
import { pagesApi } from '@/features/page-builder/lib/pages-api';
import { flowsApi } from '@/features/flows/lib/flows-api';
import { FlowOperationType } from '@activepieces/shared';
import { authenticationSession } from '@/lib/authentication-session';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isLoading?: boolean;
}

const CHAT_STORAGE_KEY = 'ap_ai_chat_history';
const CHAT_SESSION_KEY = 'ap_ai_chat_session';

export function AIChatBubble() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { chatHistory, addMessage, clearHistory, sessionId } = useChatContext();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollViewportRef.current && isOpen) {
      setTimeout(() => {
        if (scrollViewportRef.current) {
          scrollViewportRef.current.scrollTop = scrollViewportRef.current.scrollHeight;
        }
      }, 100);
    }
  }, [chatHistory, isOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Show welcome message when chat opens and history is empty
  useEffect(() => {
    if (isOpen && chatHistory.length === 0) {
      // Add welcome message after a short delay
      const timer = setTimeout(() => {
        addMessage({
          role: 'assistant',
          content: 'Hi! I\'m your AI assistant. What would you like to build today?\n\nI can help you create:\n• Collections (data tables)\n• Pages (custom UIs)\n• Flows (automations)\n\nJust describe what you need, and I\'ll generate everything for you!',
        });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen, chatHistory.length, addMessage]);

  // Get context based on current page
  const getPageContext = useCallback(() => {
    const path = location.pathname;
    if (path.includes('/flows')) {
      return { type: 'flows', description: 'You are on the Flows page' };
    }
    if (path.includes('/collections')) {
      return { type: 'collections', description: 'You are on the Collections page' };
    }
    if (path.includes('/tables')) {
      return { type: 'tables', description: 'You are on the Tables page' };
    }
    if (path.includes('/pages')) {
      return { type: 'pages', description: 'You are on the Pages page' };
    }
    return { type: 'general', description: 'You are in the ActivePieces dashboard' };
  }, [location.pathname]);

  const handleSend = async () => {
    if (!input.trim() || isGenerating || isCreating) return;

    const userMessage = input.trim();
    setInput('');
    addMessage({
      role: 'user',
      content: userMessage,
    });

    setIsGenerating(true);
    addMessage({
      role: 'assistant',
      content: '🤔 Analyzing your request...',
      isLoading: true,
    });

    try {
      const context = getPageContext();
      const prompt = context.type !== 'general'
        ? `Context: ${context.description}. User request: ${userMessage}`
        : userMessage;

      // Add generation progress message (preserve all existing messages including user message)
      addMessage({
        role: 'assistant',
        content: '🧠 Generating your app structure...',
        isLoading: true,
      });

      // Generate app based on user request
      const response = await aiAppGeneratorApi.generateApp({
        prompt,
        options: {},
      });

      // Remove loading messages and show generation summary
      // Filter out loading messages from current history
      const historyWithoutLoadingMessages = chatHistory.filter(msg => !msg.isLoading);
      // Only rebuild if we have loading messages to remove
      if (chatHistory.some(msg => msg.isLoading)) {
        clearHistory();
        historyWithoutLoadingMessages.forEach(msg => addMessage(msg));
      }

      const collectionCount = response.collections?.length || 0;
      const pageCount = response.pages?.length || 0;
      const flowCount = response.flows?.length || 0;

      addMessage({
        role: 'assistant',
        content: `✅ Generated your app structure!\n\n📊 Collections: ${collectionCount}\n📄 Pages: ${pageCount}\n⚡ Flows: ${flowCount}\n\nCreating everything in your workspace...`,
        isLoading: true,
      });

      setIsGenerating(false);
      setIsCreating(true);

      // Automatically create all items
      const createdItems = await createAllItems(response);

      // Remove loading messages and show success
      // Filter out loading messages from current history
      const historyAfterCreation = chatHistory.filter(msg => !msg.isLoading);
      // Only rebuild if we have loading messages to remove
      if (chatHistory.some(msg => msg.isLoading)) {
        clearHistory();
        historyAfterCreation.forEach(msg => addMessage(msg));
      }

      const successCount = createdItems.filter(item => item.status === 'success').length;
      const errorCount = createdItems.filter(item => item.status === 'error').length;

      if (successCount > 0) {
        addMessage({
          role: 'assistant',
          content: `✅ Successfully created ${successCount} item(s)!\n\n${createdItems.map(item => `• ${item.type}: ${item.name} ${item.status === 'success' ? '✅' : '❌'}`).join('\n')}\n\nNavigating you to your new app...`,
        });

        // Navigate based on priority: Pages > Flows > Collections > Tables
        await navigateToCreatedItems(createdItems);
      } else {
        addMessage({
          role: 'assistant',
          content: `❌ I encountered errors while creating items:\n\n${createdItems.map(item => `• ${item.type}: ${item.name} - ${item.error || 'Failed'}`).join('\n')}\n\nPlease try again or rephrase your request.`,
        });
      }

      toast({
        title: successCount > 0 ? 'App Created!' : 'Creation Failed',
        description: successCount > 0 
          ? `Successfully created ${successCount} item(s)${errorCount > 0 ? `, ${errorCount} failed` : ''}`
          : 'Failed to create items. Please try again.',
        variant: successCount > 0 ? 'default' : 'destructive',
      });
    } catch (error: any) {
      // Remove loading messages and show error
      const historyAfterError = chatHistory.filter(msg => !msg.isLoading);
      // Only rebuild if we have loading messages to remove
      if (chatHistory.some(msg => msg.isLoading)) {
        clearHistory();
        historyAfterError.forEach(msg => addMessage(msg));
      }

      addMessage({
        role: 'assistant',
        content: `I encountered an error: ${error.message || 'Failed to generate app'}. Please try again or rephrase your request.`,
      });

      toast({
        title: 'Error',
        description: error.message || 'Failed to generate app',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
      setIsCreating(false);
    }
  };

  const createAllItems = async (response: any): Promise<Array<{ type: string; name: string; status: 'success' | 'error'; error?: string; id?: string }>> => {
    const createdItems: Array<{ type: string; name: string; status: 'success' | 'error'; error?: string; id?: string }> = [];

    // Create collections first (they may be referenced by pages/flows)
    if (response.collections && Array.isArray(response.collections)) {
      for (const collectionData of response.collections) {
        const collection = collectionData.collection || collectionData;
        try {
          await collectionsApi.createCollection({
            name: collection.name,
            label: collection.label,
            description: collection.description,
            fields: collection.fields || [],
          });
          createdItems.push({ type: 'Collection', name: collection.label || collection.name, status: 'success' });
        } catch (error: any) {
          createdItems.push({ 
            type: 'Collection', 
            name: collection.label || collection.name, 
            status: 'error',
            error: error.response?.data?.error || error.message || 'Failed to create'
          });
        }
      }
    }

    // Create pages
    const createdPageIds: string[] = [];
    if (response.pages && Array.isArray(response.pages)) {
      for (const pageData of response.pages) {
        const page = pageData.page || pageData;
        try {
          const newPage = await pagesApi.createPage({
            title: page.title,
            description: page.description,
            blocks: page.blocks || [],
            slug: page.slug,
            url: page.url,
            active: page.active ?? true,
            isMaster: page.isMaster,
            navigationMenu: page.navigationMenu,
            requiresAuth: page.requiresAuth,
            metadata: page.metadata,
          });
          createdPageIds.push(newPage.id);
          createdItems.push({ type: 'Page', name: page.title, status: 'success', id: newPage.id });
        } catch (error: any) {
          createdItems.push({ 
            type: 'Page', 
            name: page.title, 
            status: 'error',
            error: error.response?.data?.error || error.message || 'Failed to create'
          });
        }
      }
    }

    // Create flows
    const createdFlowIds: string[] = [];
    if (response.flows && Array.isArray(response.flows)) {
      for (const flowData of response.flows) {
        const flow = flowData.flow || flowData;
        try {
          const newFlow = await flowsApi.create({
            displayName: flow.displayName,
            projectId: '', // Will be set by backend from principal
          });

          // Update with trigger if provided
          if (flow.trigger) {
            await flowsApi.update(newFlow.id, {
              type: FlowOperationType.UPDATE_TRIGGER,
              request: flow.trigger,
            });
          }

          createdFlowIds.push(newFlow.id);
          createdItems.push({ type: 'Flow', name: flow.displayName, status: 'success', id: newFlow.id });
        } catch (error: any) {
          createdItems.push({ 
            type: 'Flow', 
            name: flow.displayName, 
            status: 'error',
            error: error.response?.data?.error || error.message || 'Failed to create'
          });
        }
      }
    }

    return createdItems;
  };

  const navigateToCreatedItems = async (createdItems: Array<{ type: string; name: string; status: 'success' | 'error'; id?: string }>) => {
    const projectId = authenticationSession.getProjectId();
    const projectPrefix = projectId ? `/projects/${projectId}` : '';

    // Priority: Pages > Flows > Collections > Tables
    const pages = createdItems.filter(item => item.type === 'Page' && item.status === 'success' && item.id);
    const flows = createdItems.filter(item => item.type === 'Flow' && item.status === 'success' && item.id);
    const collections = createdItems.filter(item => item.type === 'Collection' && item.status === 'success');

    // Wait a moment for items to be fully created
    await new Promise(resolve => setTimeout(resolve, 500));

    if (pages.length > 0) {
      // Navigate to first created page
      navigate(`${projectPrefix}/pages/${pages[0].id}/view`);
    } else if (flows.length > 0) {
      // Navigate to flows page (or specific flow if we have the ID)
      navigate(`${projectPrefix}/flows${flows[0].id ? `/${flows[0].id}` : ''}`);
    } else if (collections.length > 0) {
      // Navigate to collections page
      navigate(`${projectPrefix}/collections`);
    } else {
      // Fallback to pages list
      navigate(`${projectPrefix}/pages`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    clearHistory();
    toast({
      title: 'Chat Cleared',
      description: 'Chat history has been cleared',
    });
  };

  const handleNewChat = () => {
    clearHistory();
    setInput('');
    toast({
      title: 'New Chat Started',
      description: 'Started a new conversation',
    });
  };

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          className={cn(
            'fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg',
            'bg-primary hover:bg-primary/90',
            'transition-all duration-200 hover:scale-110'
          )}
          size="icon"
        >
          <Sparkles className="h-6 w-6" />
        </Button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card
          className={cn(
            'fixed bottom-6 right-6 z-50 w-96 shadow-2xl',
            'transition-all duration-200',
            isMinimized ? 'h-16' : 'h-[600px]'
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pr-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5" />
              AI Assistant
            </CardTitle>
            <div className="flex items-center gap-1">
              {chatHistory.length > 0 && !isMinimized && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleNewChat}
                  title="New Chat"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setIsMinimized(!isMinimized)}
              >
                {isMinimized ? (
                  <Maximize2 className="h-4 w-4" />
                ) : (
                  <Minimize2 className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          {!isMinimized && (
            <>
              <CardContent className="flex flex-col p-0 h-[calc(600px-4rem)]">
                {/* Chat Messages */}
                <ScrollArea className="flex-1 px-4" viewPortRef={scrollViewportRef}>
                  <div className="space-y-4 py-4">
                    {chatHistory.length === 0 ? (
                      <div className="text-center text-muted-foreground py-8">
                        <Sparkles className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm font-medium mb-1">Welcome!</p>
                        <p className="text-xs">
                          I'm ready to help you build. What would you like to create?
                        </p>
                      </div>
                    ) : (
                      chatHistory.map((message) => (
                        <div
                          key={message.id}
                          className={cn(
                            'flex flex-col gap-1',
                            message.role === 'user' ? 'items-end' : 'items-start'
                          )}
                        >
                          <div
                            className={cn(
                              'rounded-lg px-3 py-2 max-w-[85%]',
                              message.role === 'user'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted'
                            )}
                          >
                            {message.isLoading ? (
                              <div className="flex items-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span className="text-sm">Thinking...</span>
                              </div>
                            ) : (
                              <p className="text-sm whitespace-pre-wrap">
                                {message.content}
                              </p>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground px-1">
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>

                {/* Input Area */}
                <div className="border-t p-4 space-y-2">
                  <div className="flex gap-2">
                    <Textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Describe what you want to build..."
                      className="min-h-[60px] resize-none"
                      disabled={isGenerating || isCreating}
                    />
                    <Button
                      onClick={handleSend}
                      disabled={!input.trim() || isGenerating || isCreating}
                      size="icon"
                      className="h-[60px] w-[60px] shrink-0"
                    >
                      {(isGenerating || isCreating) ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  {chatHistory.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClear}
                      className="w-full text-xs"
                    >
                      Clear Chat History
                    </Button>
                  )}
                </div>
              </CardContent>
            </>
          )}
        </Card>
      )}
    </>
  );
}

