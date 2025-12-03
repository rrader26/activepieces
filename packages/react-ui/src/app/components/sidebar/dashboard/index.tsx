import { t } from 'i18next';
import React from 'react';
import {
  Database,
  FileText,
  GitBranch,
  Link2,
  ListTodo,
  Network,
  Package,
  Puzzle,
  Store,
  Table2,
  Workflow,
} from 'lucide-react';

import { McpSvg } from '@/assets/img/custom/mcp';
import { useEmbedding } from '@/components/embed-provider';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarGroupContent,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar-shadcn';
import { useAuthorization } from '@/hooks/authorization-hooks';
import { platformHooks } from '@/hooks/platform-hooks';
import { projectHooks } from '@/hooks/project-hooks';
import { authenticationSession } from '@/lib/authentication-session';
import { cn } from '@/lib/utils';
import { isNil, Permission } from '@activepieces/shared';

import { HelpAndFeedback } from '../../help-and-feedback';
import { SidebarGeneralItemType } from '../ap-sidebar-group';
import { ApSidebarItem, SidebarItemType } from '../ap-sidebar-item';
import { AppSidebarHeader } from '../sidebar-header';
import { SidebarUser } from '../sidebar-user';
import SidebarUsageLimits from '../sidebare-usage-limits';
import { ApplicationSelector } from '@/features/applications/components/application-selector';
import { useApplicationContext } from '@/contexts/application-context';

export function ProjectDashboardSidebar() {
  const { platform } = platformHooks.useCurrentPlatform();
  const { project } = projectHooks.useCurrentProject();
  const { checkAccess } = useAuthorization();
  const { embedState } = useEmbedding();
  const { selectedApplication } = useApplicationContext();
  
  // Debug logging
  React.useEffect(() => {
    console.log('[ProjectDashboardSidebar] selectedApplication:', selectedApplication)
    console.log('[ProjectDashboardSidebar] Will show application items:', !!selectedApplication)
  }, [selectedApplication])

  const permissionFilter = (link: SidebarGeneralItemType) => {
    if (link.type === 'link') {
      return isNil(link.hasPermission) || link.hasPermission;
    }
    return true;
  };

  const releasesLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/releases'),
    icon: Package,
    label: t('Releases'),
    hasPermission:
      project.releasesEnabled && checkAccess(Permission.READ_PROJECT_RELEASE),
    show: project.releasesEnabled,
    isSubItem: false,
  };

  const flowsLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/flows'),
    icon: Workflow,
    label: t('Flows'),
    hasPermission: checkAccess(Permission.READ_FLOW),
    isSubItem: false,
    show: true,
    isActive: (pathname) =>
      pathname.includes('/flows') ||
      pathname.includes('/runs') ||
      pathname.includes('/issues'),
  };

  const flobyteLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/flobyte'),
    icon: Network,
    label: 'Flobyte',
    hasPermission: true,
    isSubItem: false,
    show: true,
    isActive: (pathname) => pathname.includes('/flobyte'),
  };

  const tablesLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/tables'),
    label: t('Tables'),
    show: platform.plan.tablesEnabled || !embedState.isEmbedded,
    icon: Table2,
    hasPermission: checkAccess(Permission.READ_TABLE),
    isSubItem: false,
  };

  // Applications link removed - users can create/manage applications via the dropdown

  const collectionsLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/collections'),
    label: t('Collections'),
    show: true,
    icon: Database,
    hasPermission: true, // Collections are available to all authenticated users
    isSubItem: false,
    isActive: (pathname) => pathname.includes('/collections'),
  };

  const pagesLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/pages'),
    label: t('Pages'),
    show: true,
    icon: FileText,
    hasPermission: true, // Pages are available to all authenticated users
    isSubItem: false,
    isActive: (pathname) => pathname.includes('/pages'),
  };

  const todosLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/todos'),
    label: t('My Approvals'),
    show: platform.plan.todosEnabled || !embedState.isEmbedded,
    icon: ListTodo,
    hasPermission: checkAccess(Permission.READ_TODOS),
    isSubItem: false,
  };

  const marketplaceLink: SidebarItemType = {
    type: 'link',
    to: '/marketplace',
    label: t('Marketplace'),
    icon: Store,
    isSubItem: false,
    show: true,
  };

  // Global items (shown when no application is selected)
  const connectionsLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/connections'),
    label: t('Connections'),
    icon: Link2,
    hasPermission: checkAccess(Permission.READ_APP_CONNECTION),
    show: true,
    isSubItem: false,
  };

  const mcpLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/mcps'),
    label: t('MCP'),
    show: platform.plan.mcpsEnabled || !embedState.isEmbedded,
    hasPermission: checkAccess(Permission.READ_MCP),
    icon: McpSvg,
    isSubItem: false,
  };

  const piecesLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/settings/pieces'),
    label: t('Pieces'),
    icon: Puzzle,
    show: true,
    hasPermission: true,
    isSubItem: false,
  };

  const environmentsLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/settings/environments'),
    label: t('Environments'),
    icon: GitBranch,
    show: checkAccess(Permission.READ_PROJECT_RELEASE),
    hasPermission: checkAccess(Permission.READ_PROJECT_RELEASE),
    isSubItem: false,
  };

  // Always show all items - filtering happens on each page based on selected application
  // Applications menu item removed - users can manage applications via the dropdown
  // Marketplace is first, right below the application dropdown, followed by My Approvals
  const allItems: SidebarItemType[] = [
    marketplaceLink,
    todosLink,
    flowsLink,
    flobyteLink,
    pagesLink,
    collectionsLink,
    tablesLink,
    connectionsLink,
    mcpLink,
    piecesLink,
    environmentsLink,
  ].filter(permissionFilter);


  return (
    !embedState.hideSideNav && (
      <Sidebar variant="inset">
        <AppSidebarHeader />

        <SidebarContent className="gap-y-0">
          {/* Application Selector */}
          <SidebarGroup>
            <SidebarGroupContent>
              <div className="px-2 py-2">
                <ApplicationSelector />
              </div>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {allItems.map((item) => (
                  <ApSidebarItem key={item.label} {...item} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <HelpAndFeedback />
          <SidebarUsageLimits />
          <SidebarUser />
        </SidebarFooter>
      </Sidebar>
    )
  );
}
