import { t } from 'i18next';
import { History, CircleAlert, Workflow, Home } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { templatePurchaseApi } from '@/features/template-purchases/lib/template-purchase-api';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { useEmbedding } from '@/components/embed-provider';
import { Button } from '@/components/ui/button';
import {} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { RunsTable } from '@/features/flow-runs/components/runs-table';
import { issueHooks } from '@/features/issues/hooks/issue-hooks';
import { useAuthorization } from '@/hooks/authorization-hooks';
import { authenticationSession } from '@/lib/authentication-session';
import { determineDefaultRoute } from '@/lib/utils';
import { Permission } from '@activepieces/shared';

import { FlowsTable } from './flows-table';
import { IssuesTable } from './issues-table';

export enum FlowsPageTabs {
  RUNS = 'runs',
  ISSUES = 'issues',
  FLOWS = 'flows',
}

const FlowsPage = () => {
  const { checkAccess } = useAuthorization();
  const { data: showIssuesNotification } = issueHooks.useIssuesNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { embedState } = useEmbedding();

  const determineActiveTab = () => {
    if (location.pathname.includes('/runs')) {
      return FlowsPageTabs.RUNS;
    } else if (location.pathname.includes('/issues')) {
      return FlowsPageTabs.ISSUES;
    } else {
      return FlowsPageTabs.FLOWS;
    }
  };

  const [activeTab, setActiveTab] = useState<FlowsPageTabs>(
    determineActiveTab(),
  );

  useEffect(() => {
    setActiveTab(determineActiveTab());
  }, [location.pathname]);

      // Handle purchase success redirect from Stripe (single purchase)
      useEffect(() => {
        const purchaseId = searchParams.get('purchaseId');
        const status = searchParams.get('status');
        const sessionId = searchParams.get('session_id'); // Stripe session ID

        if (status === 'success' && purchaseId) {
          // Try to sync purchase from Stripe session if we have session_id (fallback if webhook failed)
          if (sessionId) {
            templatePurchaseApi.syncPurchaseFromCheckout(sessionId)
              .then((result) => {
                if (result.success) {
                  console.log('Purchase synced successfully', result);
                }
              })
              .catch((error) => {
                console.error('Failed to sync purchase:', error);
                // Don't show error to user, webhook might have already processed it
              });
          }
          
          // Show success message
          toast({
            title: t('Purchase Successful!'),
            description: t('Your template has been added to your flows. You can find it below.'),
            variant: 'default',
          });

          // Remove query params from URL
          searchParams.delete('purchaseId');
          searchParams.delete('status');
          searchParams.delete('session_id');
          setSearchParams(searchParams, { replace: true });

          // Poll for flows to appear (webhook may take a moment)
          let pollCount = 0;
          const maxPolls = 10;
          const pollInterval = setInterval(() => {
            pollCount++;
            queryClient.invalidateQueries({ queryKey: ['flows'] });
            queryClient.invalidateQueries({ queryKey: ['template-purchases'] });
            
            if (pollCount >= maxPolls) {
              clearInterval(pollInterval);
            }
          }, 1000);
          
          // Stop polling after 10 seconds
          setTimeout(() => {
            clearInterval(pollInterval);
          }, 10000);
        }
      }, [searchParams, setSearchParams, toast, queryClient]);

  const handleTabChange = (value: FlowsPageTabs) => {
    setActiveTab(value);
    switch (value) {
      case FlowsPageTabs.RUNS: {
        navigate(authenticationSession.appendProjectRoutePrefix('/runs'));
        break;
      }
      case FlowsPageTabs.ISSUES: {
        navigate(authenticationSession.appendProjectRoutePrefix('/issues'));
        break;
      }
      case FlowsPageTabs.FLOWS: {
        navigate(authenticationSession.appendProjectRoutePrefix('/flows'));
        break;
      }
    }
  };

  const defaultRoute = determineDefaultRoute(checkAccess);

  return (
    <div className="flex flex-col gap-4 w-full grow">
      <DashboardPageHeader
        tutorialTab="flows"
        title={t('Flows')}
        description={t(
          'Create and manage your flows, run history and run issues',
        )}
      >
        {!embedState.hidePageHeader && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => navigate(defaultRoute)}
                >
                  <Home className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {t('Return to Dashboard')}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </DashboardPageHeader>
      <Tabs
        value={activeTab}
        onValueChange={(v) => handleTabChange(v as FlowsPageTabs)}
        className="w-full"
      >
        {!embedState.hideFlowsPageNavbar ? (
          <TabsList variant="outline">
            <TabsTrigger value={FlowsPageTabs.FLOWS} variant="outline">
              <Workflow className="h-4 w-4 mr-2" />
              {t('Flows')}
            </TabsTrigger>
            {checkAccess(Permission.READ_RUN) && (
              <TabsTrigger value={FlowsPageTabs.RUNS} variant="outline">
                <History className="h-4 w-4 mr-2" />
                {t('Runs')}
              </TabsTrigger>
            )}
            {checkAccess(Permission.READ_ISSUES) && (
              <TabsTrigger value={FlowsPageTabs.ISSUES} variant="outline">
                <CircleAlert className="h-4 w-4 mr-2" />
                <span className="flex items-center gap-2">
                  {t('Issues')}
                  {showIssuesNotification && (
                    <span className="ml-1 inline-block w-2 h-2 bg-red-500 rounded-full"></span>
                  )}
                </span>
              </TabsTrigger>
            )}
          </TabsList>
        ) : (
          <></>
        )}
        <TabsContent value={FlowsPageTabs.FLOWS}>
          <FlowsTable />
        </TabsContent>
        <TabsContent value={FlowsPageTabs.RUNS}>
          <RunsTable />
        </TabsContent>
        <TabsContent value={FlowsPageTabs.ISSUES}>
          <IssuesTable />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export { FlowsPage };
