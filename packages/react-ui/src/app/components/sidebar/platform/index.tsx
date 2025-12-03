import { t } from 'i18next';
import {
  ArrowLeft,
  LayoutGrid,
  LineChart,
  Package,
  Plug,
  Server,
  Settings,
  Shield,
  Sparkles,
  Store,
  Users,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarHeader,
  SidebarGroup,
  SidebarMenuButton,
} from '@/components/ui/sidebar-shadcn';
import {
  useAuthorization,
  useIsSystemAdmin,
  useShowPlatformAdminDashboard,
} from '@/hooks/authorization-hooks';
import { flagsHooks } from '@/hooks/flags-hooks';
import { platformHooks } from '@/hooks/platform-hooks';
import { cn, determineDefaultRoute } from '@/lib/utils';
import { ApEdition, ApFlagId } from '@activepieces/shared';

import { ApSidebareGroup, SidebarGeneralItemType } from '../ap-sidebar-group';
import { ApSidebarItem } from '../ap-sidebar-item';
import { SidebarUser } from '../sidebar-user';

export function PlatformSidebar() {
  const [setupOpen, setSetupOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [infrastructureOpen, setInfrastructureOpen] = useState(false);
  const navigate = useNavigate();
  const { platform } = platformHooks.useCurrentPlatform();
  const { data: edition } = flagsHooks.useFlag<ApEdition>(ApFlagId.EDITION);
  const { checkAccess } = useAuthorization();
  const isSystemAdmin = useIsSystemAdmin();
  const isPlatformAdmin = useShowPlatformAdminDashboard();
  const defaultRoute = determineDefaultRoute(checkAccess);
  const branding = flagsHooks.useWebsiteBranding();

  const items: SidebarGeneralItemType[] = [
    {
      type: 'link',
      to: '/platform/analytics',
      label: t('Overview'),
      icon: LineChart,
      locked: !platform.plan.analyticsEnabled,
      isSubItem: false,
      show: true,
    },
    {
      type: 'link',
      to: '/platform/projects',
      label: t('Projects'),
      icon: LayoutGrid,
      locked: !platform.plan.manageProjectsEnabled,
      isSubItem: false,
      show: true,
    },
    {
      type: 'link',
      to: '/platform/users',
      label: t('Users'),
      icon: Users,
      isSubItem: false,
      show: true,
    },
    {
      type: 'group',
      label: t('Setup'),
      icon: Wrench,
      open: setupOpen,
      setOpen: setSetupOpen,
      isActive: (pathname: string) => pathname.includes('/setup'),
      items: [
        {
          type: 'link',
          to: '/platform/setup/ai',
          label: t('AI Providers'),
          isSubItem: true,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/ai/generate',
          label: t('AI App Generator'),
          icon: Sparkles,
          isSubItem: true,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/setup/branding',
          label: t('Branding'),
          isSubItem: true,
          locked: !isSystemAdmin && !platform.plan.customAppearanceEnabled,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/setup/connections',
          label: t('Global Connections'),
          isSubItem: true,
          locked: !isSystemAdmin && !platform.plan.globalConnectionsEnabled,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/setup/pieces',
          label: t('Pieces'),
          isSubItem: true,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/setup/templates',
          label: t('Templates'),
          isSubItem: true,
          locked: !isSystemAdmin && !platform.plan.manageTemplatesEnabled,
          show: true,
        },
        {
          type: 'group',
          label: t('Settings'),
          icon: Settings,
          open: settingsOpen,
          setOpen: setSettingsOpen,
          isActive: (pathname: string) => pathname.includes('/setup/template-categories'),
          isSubItem: true,
          show: isSystemAdmin,
          items: [
            {
              type: 'link',
              to: '/platform/setup/template-categories',
              label: t('Template Categories'),
              isSubItem: true,
              show: true,
            },
          ],
        },
        {
          type: 'link',
          to: '/plugins/test',
          label: t('Plugins'),
          icon: Plug,
          isSubItem: true,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/setup/subscriptions',
          label: t('Subscriptions'),
          isSubItem: true,
          show: isSystemAdmin,
        },
        {
          type: 'link',
          to: '/platform/setup/billing',
          label: t('Billing'),
          isSubItem: true,
          show: isPlatformAdmin,
        },
      ],
    },
    {
      type: 'group',
      label: t('Security'),
      open: securityOpen,
      setOpen: setSecurityOpen,
      isActive: (pathname: string) => pathname.includes('/security'),
      icon: Shield,
      items: [
        {
          type: 'link',
          to: '/platform/security/audit-logs',
          label: t('Audit Logs'),
          isSubItem: true,
          locked: !isSystemAdmin && !platform.plan.auditLogEnabled,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/security/sso',
          label: t('Single Sign On'),
          isSubItem: true,
          show: isSystemAdmin,
        },
        {
          type: 'link',
          to: '/platform/security/signing-keys',
          label: t('Signing Keys'),
          isSubItem: true,
          show: isSystemAdmin,
        },
        {
          type: 'link',
          to: '/platform/security/project-roles',
          label: t('Project Roles'),
          isSubItem: true,
          locked: !isSystemAdmin && !platform.plan.projectRolesEnabled,
          show: true,
        },
        {
          type: 'link',
          to: '/platform/security/api-keys',
          label: t('API Keys'),
          isSubItem: true,
          locked: !isSystemAdmin && !platform.plan.apiKeysEnabled,
          show: true,
        },
      ],
    },
    {
      type: 'group',
      label: t('Infrastructure'),
      icon: Server,
      open: infrastructureOpen,
      setOpen: setInfrastructureOpen,
      isActive: (pathname: string) => pathname.includes('/infrastructure'),
      show: isSystemAdmin,
      items: [
        {
          type: 'link',
          to: '/platform/infrastructure/workers',
          label: t('Workers'),
          isSubItem: true,
          show: isSystemAdmin,
        },
        {
          type: 'link',
          to: '/platform/infrastructure/health',
          label: t('Health'),
          isSubItem: true,
          show: isSystemAdmin,
        },
        {
          type: 'link',
          to: '/platform/infrastructure/triggers',
          label: t('Triggers'),
          isSubItem: true,
          show: isSystemAdmin,
        },
      ],
    },
  ];

  return (
    <Sidebar variant="inset">
      <SidebarHeader>
        <div className="w-full py-4 flex items-center justify-center gap-3">
          <Link
            to={defaultRoute}
            className="flex items-center justify-center"
          >
            <img
              src={branding.logos.logoIconUrl || branding.logos.fullLogoUrl}
              alt={t('home')}
              className="h-20 w-auto object-contain"
            />
          </Link>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {items
              .filter((item) => item.show !== false)
              .map((item) =>
                item.type === 'group' ? (
                  <ApSidebareGroup key={item.label} {...item} />
                ) : (
                  <ApSidebarItem key={item.label} {...item} />
                ),
              )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuButton
            onClick={() => navigate('/')}
            className="py-5 px-2"
          >
            <ArrowLeft />
            {t('Exit platform admin')}
          </SidebarMenuButton>
        </SidebarMenu>
        <SidebarUser />
      </SidebarFooter>
    </Sidebar>
  );
}
