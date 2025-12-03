import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { aiAppGeneratorApi } from '@/lib/ai-app-generator-api';
import { collectionsApi } from '@/features/collections/lib/collections-api';
import { pagesApi } from '@/features/page-builder/lib/pages-api';
import { flowsApi } from '@/features/flows/lib/flows-api';
import { CreateFlowRequest, FlowOperationType } from '@activepieces/shared';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

interface CreationStatus {
  type: 'collection' | 'page' | 'flow';
  name: string;
  status: 'pending' | 'success' | 'error';
  error?: string;
}

export function AIAppGeneratorTestPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [creationStatus, setCreationStatus] = useState<CreationStatus[]>([]);

  // App generation
  const [appPrompt, setAppPrompt] = useState('Create a task management app with tasks collection, a dashboard page, and a flow to send email notifications on new tasks');
  const [includeCollections, setIncludeCollections] = useState(true);
  const [includePages, setIncludePages] = useState(true);
  const [includeFlows, setIncludeFlows] = useState(true);

  // Collection generation
  const [collectionDescription, setCollectionDescription] = useState('A task management collection with title, description, status, priority, and due date fields');

  // Page generation
  const [pageDescription, setPageDescription] = useState('A task dashboard page with a table showing all tasks and a form to add new tasks');

  // Flow generation
  const [flowDescription, setFlowDescription] = useState('A flow that triggers when a new task is created and sends an email notification');

  const handleGenerateApp = async () => {
    setLoading(true);
    setResult(null);
    try {
      const response = await aiAppGeneratorApi.generateApp({
        prompt: appPrompt,
        options: {
          includeCollections,
          includePages,
          includeFlows,
        },
      });
      setResult(response);
      toast({
        title: 'Success',
        description: 'App generated successfully!',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || error.message || 'Failed to generate app',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCollection = async () => {
    setLoading(true);
    setResult(null);
    try {
      const response = await aiAppGeneratorApi.generateCollection({
        description: collectionDescription,
      });
      setResult(response);
      toast({
        title: 'Success',
        description: 'Collection generated successfully!',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || error.message || 'Failed to generate collection',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePage = async () => {
    setLoading(true);
    setResult(null);
    try {
      const response = await aiAppGeneratorApi.generatePage({
        description: pageDescription,
      });
      setResult(response);
      toast({
        title: 'Success',
        description: 'Page generated successfully!',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || error.message || 'Failed to generate page',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFlow = async () => {
    setLoading(true);
    setResult(null);
    try {
      const response = await aiAppGeneratorApi.generateFlow({
        description: flowDescription,
      });
      setResult(response);
      toast({
        title: 'Success',
        description: 'Flow generated successfully!',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || error.message || 'Failed to generate flow',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateItems = async () => {
    if (!result) return;

    setCreating(true);
    setCreationStatus([]);

    try {
      const statuses: CreationStatus[] = [];

      // Create collections
      if (result.collections && Array.isArray(result.collections)) {
        for (const collectionData of result.collections) {
          const collection = collectionData.collection || collectionData;
          statuses.push({
            type: 'collection',
            name: collection.name || 'Unknown Collection',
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
      } else if (result.collection) {
        // Single collection (from collection generation)
        const collection = result.collection;
        statuses.push({
          type: 'collection',
          name: collection.name || 'Unknown Collection',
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
          statuses[0].status = 'success';
          setCreationStatus([...statuses]);
        } catch (error: any) {
          statuses[0].status = 'error';
          statuses[0].error = error.response?.data?.error || error.message || 'Failed to create';
          setCreationStatus([...statuses]);
        }
      }

      // Create pages
      if (result.pages && Array.isArray(result.pages)) {
        for (const pageData of result.pages) {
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
      } else if (result.page) {
        // Single page (from page generation)
        const page = result.page;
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
          statuses[statuses.length - 1].status = 'success';
          setCreationStatus([...statuses]);
        } catch (error: any) {
          statuses[statuses.length - 1].status = 'error';
          statuses[statuses.length - 1].error = error.response?.data?.error || error.message || 'Failed to create';
          setCreationStatus([...statuses]);
        }
      }

      // Create flows
      if (result.flows && Array.isArray(result.flows)) {
        for (const flowData of result.flows) {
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
      } else if (result.flow) {
        // Single flow (from flow generation)
        const flow = result.flow;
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

          statuses[statuses.length - 1].status = 'success';
          setCreationStatus([...statuses]);
        } catch (error: any) {
          statuses[statuses.length - 1].status = 'error';
          statuses[statuses.length - 1].error = error.response?.data?.error || error.message || 'Failed to create';
          setCreationStatus([...statuses]);
        }
      }

      // Show summary toast
      const successCount = statuses.filter(s => s.status === 'success').length;
      const errorCount = statuses.filter(s => s.status === 'error').length;

      if (errorCount === 0) {
        toast({
          title: 'Success',
          description: `Successfully created ${successCount} item(s)!`,
        });
      } else {
        toast({
          title: 'Partial Success',
          description: `Created ${successCount} item(s), ${errorCount} failed. Check details below.`,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create items',
        variant: 'destructive',
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">AI App Generator Test</h1>
        <p className="text-muted-foreground">
          Test the AI app generation features. Generate collections, pages, flows, or complete apps from natural language descriptions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Tabs defaultValue="app" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="app">App</TabsTrigger>
              <TabsTrigger value="collection">Collection</TabsTrigger>
              <TabsTrigger value="page">Page</TabsTrigger>
              <TabsTrigger value="flow">Flow</TabsTrigger>
            </TabsList>

            <TabsContent value="app" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Generate Complete App</CardTitle>
                  <CardDescription>
                    Generate collections, pages, and flows from a single prompt
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="app-prompt">App Description</Label>
                    <Textarea
                      id="app-prompt"
                      value={appPrompt}
                      onChange={(e) => setAppPrompt(e.target.value)}
                      placeholder="Describe the app you want to create..."
                      rows={4}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Include Components</Label>
                    <div className="flex flex-col space-y-2">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={includeCollections}
                          onChange={(e) => setIncludeCollections(e.target.checked)}
                        />
                        <span>Collections</span>
                      </label>
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={includePages}
                          onChange={(e) => setIncludePages(e.target.checked)}
                        />
                        <span>Pages</span>
                      </label>
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={includeFlows}
                          onChange={(e) => setIncludeFlows(e.target.checked)}
                        />
                        <span>Flows</span>
                      </label>
                    </div>
                  </div>
                  <Button
                    onClick={handleGenerateApp}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate App'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="collection" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Generate Collection</CardTitle>
                  <CardDescription>
                    Generate a data collection schema from a description
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="collection-description">Collection Description</Label>
                    <Textarea
                      id="collection-description"
                      value={collectionDescription}
                      onChange={(e) => setCollectionDescription(e.target.value)}
                      placeholder="Describe the collection you want to create..."
                      rows={4}
                    />
                  </div>
                  <Button
                    onClick={handleGenerateCollection}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate Collection'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="page" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Generate Page</CardTitle>
                  <CardDescription>
                    Generate a page with blocks from a description
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="page-description">Page Description</Label>
                    <Textarea
                      id="page-description"
                      value={pageDescription}
                      onChange={(e) => setPageDescription(e.target.value)}
                      placeholder="Describe the page you want to create..."
                      rows={4}
                    />
                  </div>
                  <Button
                    onClick={handleGeneratePage}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate Page'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="flow" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Generate Flow</CardTitle>
                  <CardDescription>
                    Generate an automation flow from a description
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="flow-description">Flow Description</Label>
                    <Textarea
                      id="flow-description"
                      value={flowDescription}
                      onChange={(e) => setFlowDescription(e.target.value)}
                      placeholder="Describe the flow you want to create..."
                      rows={4}
                    />
                  </div>
                  <Button
                    onClick={handleGenerateFlow}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate Flow'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Generated Result</CardTitle>
              <CardDescription>
                View the generated output here
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {result ? (
                <>
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold">Generated Output</h3>
                      <p className="text-sm text-muted-foreground">
                        {result.explanation || 'Generated successfully'}
                      </p>
                    </div>
                    <Button
                      onClick={handleCreateItems}
                      disabled={creating || !result}
                      variant="default"
                    >
                      {creating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        'Create All Items'
                      )}
                    </Button>
                  </div>
                  {creationStatus.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Creation Status:</h4>
                      {creationStatus.map((status, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-muted rounded text-sm"
                        >
                          <span>
                            {status.type === 'collection' && '📊 '}
                            {status.type === 'page' && '📄 '}
                            {status.type === 'flow' && '⚡ '}
                            {status.name}
                          </span>
                          {status.status === 'success' && (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          )}
                          {status.status === 'error' && (
                            <div className="flex items-center gap-2">
                              <XCircle className="h-4 w-4 text-red-600" />
                              <span className="text-xs text-red-600">{status.error}</span>
                            </div>
                          )}
                          {status.status === 'pending' && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <pre className="bg-muted p-4 rounded-md overflow-auto max-h-[400px] text-sm">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  No result yet. Generate something to see the output here.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

