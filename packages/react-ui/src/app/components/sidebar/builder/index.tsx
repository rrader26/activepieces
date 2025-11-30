import { BUILDER_NAVIGATION_SIDEBAR_ID } from '@/app/builder/flow-canvas/utils/consts';
import { useEmbedding } from '@/components/embed-provider';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarInset,
  SidebarProvider,
  SidebarSeparator,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar-shadcn';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { t } from 'i18next';

import { AllowOnlyLoggedInUserOnlyGuard } from '../../allow-logged-in-user-only-guard';
import { AppSidebarHeader } from '../sidebar-header';
import { SidebarUser } from '../sidebar-user';
import { useAuthorization } from '@/hooks/authorization-hooks';
import { determineDefaultRoute } from '@/lib/utils';

import { FlowsNavigation } from './flows-navigation';
import { TablesNavigation } from './tables-navigation';

export function BuilderNavigationSidebar({
  children,
}: {
  children: React.ReactNode;
}) {
  const { embedState } = useEmbedding();
  const navigate = useNavigate();
  const { checkAccess } = useAuthorization();
  const defaultRoute = determineDefaultRoute(checkAccess);

  return (
    <AllowOnlyLoggedInUserOnlyGuard>
      <SidebarProvider keyForStateInLocalStorage="builder-sidebar">
        {!embedState.isEmbedded && (
          <Sidebar id={BUILDER_NAVIGATION_SIDEBAR_ID} variant="inset">
            <AppSidebarHeader />
            <SidebarContent className="gap-y-0">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => navigate(defaultRoute)}
                    className="gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>{t('Return to Dashboard')}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
              <SidebarSeparator className="my-2" />
              <FlowsNavigation />
              <SidebarSeparator className="my-2" />
              <TablesNavigation />
            </SidebarContent>
            <SidebarFooter>
              <SidebarUser />
            </SidebarFooter>
          </Sidebar>
        )}
        <SidebarInset>{children}</SidebarInset>
      </SidebarProvider>
    </AllowOnlyLoggedInUserOnlyGuard>
  );
}
