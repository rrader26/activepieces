import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { aiAppGeneratorApi } from '@/lib/ai-app-generator-api';
import { collectionsApi } from '@/features/collections/lib/collections-api';
import { pagesApi } from '@/features/page-builder/lib/pages-api';
import { flowsApi } from '@/features/flows/lib/flows-api';
import { FlowOperationType } from '@activepieces/shared';
import { Loader2, Sparkles, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authenticationSession } from '@/lib/authentication-session';

interface CreationStatus {
  type: 'collection' | 'page' | 'flow';
  name: string;
  status: 'pending' | 'success' | 'error';
  error?: string;
}

export function AIAppGeneratorPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [creating, setCreating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<any>(null);
  const [creationStatus, setCreationStatus] = useState<CreationStatus[]>([]);
  const [step, setStep] = useState<'input' | 'generating' | 'review' | 'creating' | 'complete'>('input');

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({
        title: 'Error',
        description: 'Please describe what you want to build',
        variant: 'destructive',
      });
      return;
    }

    setGenerating(true);
    setStep('generating');
    setGeneratedResult(null);
    setCreationStatus([]);

    try {
      // Generate complete app (collections, pages, and flows)
      const response = await aiAppGeneratorApi.generateApp({
        prompt: prompt.trim(),
        options: {
          includeCollections: true,
          includePages: true,
          includeFlows: true,
        },
      });

      setGeneratedResult(response);
      setStep('review');
      toast({
        title: 'Success',
        description: 'Your app has been generated! Review and create it.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || error.message || 'Failed to generate app',
        variant: 'destructive',
      });
      setStep('input');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateAll = async () => {
    if (!generatedResult) return;

    setCreating(true);
    setStep('creating');
    setCreationStatus([]);

    try {
      const statuses: CreationStatus[] = [];

      // Create collections first
      if (generatedResult.collections && Array.isArray(generatedResult.collections)) {
        for (const collectionData of generatedResult.collections) {
          const collection = collectionData.collection || collectionData;
          statuses.push({
            type: 'collection',
            name: collection.label || collection.name || 'Unknown Collection',
            status: 'pending',
          });
          setCreationStatus([...statuses]);

          try {
            await collectionsApi.createCollection({
              name: collection.name,
              label: collection.label,
              description: collection.description,
              fields: collection.fields || [],
            });
            const index = statuses.length - 1;
            statuses[index].status = 'success';
            setCreationStatus([...statuses]);
          } catch (error: any) {
            const index = statuses.length - 1;
            statuses[index].status = 'error';
            statuses[index].error = error.response?.data?.error || error.message || 'Failed to create';
            setCreationStatus([...statuses]);
          }
        }
      }

      // Create pages
      if (generatedResult.pages && Array.isArray(generatedResult.pages)) {
        for (const pageData of generatedResult.pages) {
          const page = pageData.page || pageData;
          statuses.push({
            type: 'page',
            name: page.title || 'Unknown Page',
            status: 'pending',
          });
          setCreationStatus([...statuses]);

          try {
            await pagesApi.createPage({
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
            const index = statuses.length - 1;
            statuses[index].status = 'success';
            setCreationStatus([...statuses]);
          } catch (error: any) {
            const index = statuses.length - 1;
            statuses[index].status = 'error';
            statuses[index].error = error.response?.data?.error || error.message || 'Failed to create';
            setCreationStatus([...statuses]);
          }
        }
      }

      // Create flows
      if (generatedResult.flows && Array.isArray(generatedResult.flows)) {
        for (const flowData of generatedResult.flows) {
          const flow = flowData.flow || flowData;
          statuses.push({
            type: 'flow',
            name: flow.displayName || 'Unknown Flow',
            status: 'pending',
          });
          setCreationStatus([...statuses]);

          try {
            // First create the flow
            const newFlow = await flowsApi.create({
              displayName: flow.displayName,
              projectId: '', // Will be set by backend from principal
            });

            // Then update it with the trigger
            if (flow.trigger) {
              await flowsApi.update(newFlow.id, {
                type: FlowOperationType.UPDATE_TRIGGER,
                request: flow.trigger,
              });
            }

            const index = statuses.length - 1;
            statuses[index].status = 'success';
            setCreationStatus([...statuses]);
          } catch (error: any) {
            const index = statuses.length - 1;
            statuses[index].status = 'error';
            statuses[index].error = error.response?.data?.error || error.message || 'Failed to create';
            setCreationStatus([...statuses]);
          }
        }
      }

      // Show summary
      const successCount = statuses.filter(s => s.status === 'success').length;
      const errorCount = statuses.filter(s => s.status === 'error').length;

      if (errorCount === 0) {
        setStep('complete');
        toast({
          title: 'Success!',
          description: `Successfully created ${successCount} item(s)! Your app is ready.`,
        });
      } else {
        toast({
          title: 'Partial Success',
          description: `Created ${successCount} item(s), ${errorCount} failed. Check details below.`,
          variant: 'destructive',
        });
        setStep('review');
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create items',
        variant: 'destructive',
      });
      setStep('review');
    } finally {
      setCreating(false);
    }
  };

  const handleStartOver = () => {
    setPrompt('');
    setGeneratedResult(null);
    setCreationStatus([]);
    setStep('input');
  };

  const handleViewPages = () => {
    const projectId = authenticationSession.getProjectId();
    if (projectId) {
      navigate(`/projects/${projectId}/pages`);
    } else {
      navigate('/pages');
    }
  };

  const handleViewFlows = () => {
    const projectId = authenticationSession.getProjectId();
    if (projectId) {
      navigate(`/projects/${projectId}/flows`);
    } else {
      navigate('/flows');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sparkles className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              AI App Generator
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Describe your app idea and we'll automatically generate collections, pages, and flows for you.
            Just tell us what you want to build.
          </p>
        </div>

        {/* Main Content */}
        {step === 'input' && (
          <Card className="shadow-lg border-2">
            <CardHeader>
              <CardTitle className="text-2xl">What would you like to build?</CardTitle>
              <CardDescription>
                Describe your app in natural language. For example: "A task management app with a dashboard, 
                task list, and email notifications when tasks are created"
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your app idea here... e.g., 'A customer support system with tickets, knowledge base, and automated responses'"
                rows={6}
                className="text-base"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    handleGenerate();
                  }
                }}
              />
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Press Cmd/Ctrl + Enter to generate
                </p>
                <Button
                  onClick={handleGenerate}
                  disabled={!prompt.trim() || generating}
                  size="lg"
                  className="gap-2"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate App
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 'generating' && (
          <Card className="shadow-lg">
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <div className="text-center">
                  <h3 className="text-xl font-semibold mb-2">Generating your app...</h3>
                  <p className="text-muted-foreground">
                    Creating collections, pages, and flows based on your description
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 'review' && generatedResult && (
          <div className="space-y-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-2xl">Your App is Ready!</CardTitle>
                <CardDescription>
                  {generatedResult.explanation || 'Review what was generated and create it in your workspace.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {generatedResult.collections && generatedResult.collections.length > 0 && (
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">Collections</div>
                      <div className="text-2xl font-bold">{generatedResult.collections.length}</div>
                    </div>
                  )}
                  {generatedResult.pages && generatedResult.pages.length > 0 && (
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">Pages</div>
                      <div className="text-2xl font-bold">{generatedResult.pages.length}</div>
                    </div>
                  )}
                  {generatedResult.flows && generatedResult.flows.length > 0 && (
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">Flows</div>
                      <div className="text-2xl font-bold">{generatedResult.flows.length}</div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button
                    onClick={handleCreateAll}
                    disabled={creating}
                    size="lg"
                    className="flex-1 gap-2"
                  >
                    {creating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Create All Items
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleStartOver}
                    variant="outline"
                    size="lg"
                  >
                    Start Over
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Detailed Preview */}
            <Card>
              <CardHeader>
                <CardTitle>Generated Components</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-[400px] overflow-auto">
                  {generatedResult.collections?.map((col: any, idx: number) => (
                    <div key={idx} className="p-3 bg-muted rounded border-l-4 border-primary">
                      <div className="font-semibold">📊 {col.collection?.label || col.collection?.name}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {col.collection?.fields?.length || 0} fields
                      </div>
                    </div>
                  ))}
                  {generatedResult.pages?.map((page: any, idx: number) => (
                    <div key={idx} className="p-3 bg-muted rounded border-l-4 border-blue-500">
                      <div className="font-semibold">📄 {page.page?.title}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {page.page?.blocks?.length || 0} blocks
                      </div>
                    </div>
                  ))}
                  {generatedResult.flows?.map((flow: any, idx: number) => (
                    <div key={idx} className="p-3 bg-muted rounded border-l-4 border-green-500">
                      <div className="font-semibold">⚡ {flow.flow?.displayName}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Automation flow
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {step === 'creating' && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Creating Your App</CardTitle>
              <CardDescription>
                Setting up collections, pages, and flows in your workspace...
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {creationStatus.map((status, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {status.type === 'collection' && '📊'}
                      {status.type === 'page' && '📄'}
                      {status.type === 'flow' && '⚡'}
                      <span className="font-medium">{status.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {status.status === 'pending' && (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      )}
                      {status.status === 'success' && (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      )}
                      {status.status === 'error' && (
                        <div className="flex items-center gap-2">
                          <XCircle className="h-4 w-4 text-red-600" />
                          <span className="text-xs text-red-600">{status.error}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {step === 'complete' && (
          <Card className="shadow-lg border-green-500/50">
            <CardContent className="py-16">
              <div className="flex flex-col items-center justify-center space-y-6 text-center">
                <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-2">App Created Successfully!</h3>
                  <p className="text-muted-foreground mb-6">
                    Your app has been generated and created in your workspace.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button onClick={handleViewPages} variant="outline" size="lg">
                    View Pages
                  </Button>
                  <Button onClick={handleViewFlows} variant="outline" size="lg">
                    View Flows
                  </Button>
                  <Button onClick={handleStartOver} size="lg">
                    Create Another App
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

