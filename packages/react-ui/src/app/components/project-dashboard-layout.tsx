import React, { createContext, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar-shadcn';
import { AiCreditsLimitAlert } from '@/features/billing/components/ai-credits-limit-alert';
import { UpgradeDialog } from '@/features/billing/components/upgrade-dialog';
import { projectHooks } from '@/hooks/project-hooks';
import { isNil } from '@activepieces/shared';
import { AIChatProvider } from '@/features/ai-app-generator/components/ai-chat-context';
import { AIChatBubble } from '@/features/ai-app-generator/components/ai-chat-bubble';

import { authenticationSession } from '../../lib/authentication-session';

import { ProjectDashboardSidebar } from './sidebar/dashboard';
import { ApplicationProvider } from '@/contexts/application-context';

const ProjectChangedRedirector = ({
  currentProjectId,
  children,
}: {
  currentProjectId: string;
  children: React.ReactNode;
}) => {
  projectHooks.useReloadPageIfProjectIdChanged(currentProjectId);
  return children;
};

export const CloseTaskLimitAlertContext = createContext({
  isAlertClosed: false,
  setIsAlertClosed: (_isAlertClosed: boolean) => {},
});

export function ProjectDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAlertClosed, setIsAlertClosed] = useState(false);
  const currentProjectId = authenticationSession.getProjectId();

  if (isNil(currentProjectId) || currentProjectId === '') {
    return <Navigate to="/sign-in" replace />;
  }

  return (
    <AIChatProvider>
      <ProjectChangedRedirector currentProjectId={currentProjectId}>
        <CloseTaskLimitAlertContext.Provider
          value={{
            isAlertClosed,
            setIsAlertClosed,
          }}
        >
          <ApplicationProvider>
            <SidebarProvider>
              <ProjectDashboardSidebar />
              <SidebarInset className={`relative overflow-auto px-4 pb-4`}>
                <div className="flex flex-col gap-2 mt-2">
                  <AiCreditsLimitAlert />
                </div>
                {children}
              </SidebarInset>
            </SidebarProvider>

            <UpgradeDialog />
            <AIChatBubble />
          </ApplicationProvider>
        </CloseTaskLimitAlertContext.Provider>
      </ProjectChangedRedirector>
    </AIChatProvider>
  );
}
