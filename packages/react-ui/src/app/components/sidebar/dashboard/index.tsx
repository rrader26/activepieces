import { t } from 'i18next';
import {
  Database,
  FileText,
  GitBranch,
  Link2,
  ListTodo,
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

export function ProjectDashboardSidebar() {
  const { platform } = platformHooks.useCurrentPlatform();
  const { project } = projectHooks.useCurrentProject();
  const { checkAccess } = useAuthorization();
  const { embedState } = useEmbedding();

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

  const tablesLink: SidebarItemType = {
    type: 'link',
    to: authenticationSession.appendProjectRoutePrefix('/tables'),
    label: t('Tables'),
    show: platform.plan.tablesEnabled || !embedState.isEmbedded,
    icon: Table2,
    hasPermission: checkAccess(Permission.READ_TABLE),
    isSubItem: false,
  };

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

  // Marketplace at top, then other items
  const items = [marketplaceLink, flowsLink, tablesLink, collectionsLink, pagesLink, todosLink, releasesLink].filter(
    permissionFilter,
  );

  const otherItems: SidebarItemType[] = [
    {
      type: 'link',
      to: authenticationSession.appendProjectRoutePrefix('/connections'),
      label: t('Connections'),
      icon: Link2,
      hasPermission: checkAccess(Permission.READ_APP_CONNECTION),
      show: true,
      isSubItem: false,
    },
    {
      type: 'link',
      to: authenticationSession.appendProjectRoutePrefix('/mcps'),
      label: t('MCP'),
      show: platform.plan.mcpsEnabled || !embedState.isEmbedded,
      hasPermission: checkAccess(Permission.READ_MCP),
      icon: McpSvg,
      isSubItem: false,
    },
    // Items previously in "More" dropdown - now shown directly
    {
      type: 'link',
      to: authenticationSession.appendProjectRoutePrefix('/settings/pieces'),
      label: t('Pieces'),
      icon: Puzzle,
      show: true,
      hasPermission: true,
      isSubItem: false,
    },
    {
      type: 'link',
      to: authenticationSession.appendProjectRoutePrefix('/settings/environments'),
      label: t('Environments'),
      icon: GitBranch,
      show: checkAccess(Permission.READ_PROJECT_RELEASE),
      hasPermission: checkAccess(Permission.READ_PROJECT_RELEASE),
      isSubItem: false,
    },
  ];

  return (
    !embedState.hideSideNav && (
      <Sidebar variant="inset">
        <AppSidebarHeader />

        <SidebarContent className="gap-y-0">
          <SidebarGroup>
            <SidebarGroupLabel>{t('Automations')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((item) => (
                  <ApSidebarItem key={item.label} {...item} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>{t('Other')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {otherItems
                  .filter(permissionFilter)
                  .map((item) => (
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
