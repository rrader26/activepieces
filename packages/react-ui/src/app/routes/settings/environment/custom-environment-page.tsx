import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/use-toast';
import { CustomConnectGitDialog } from '@/features/git-sync/components/custom-connect-git-dialog';
import { customGitSyncApi } from '@/features/git-sync/lib/custom-git-sync-api';
import { customGitSyncHooks } from '@/features/git-sync/lib/custom-git-sync-hooks';
import { authenticationSession } from '@/lib/authentication-session';
import { assertNotNullOrUndefined } from '@activepieces/shared';

import { CustomReleaseCard } from './custom-release-card';

const CustomEnvironmentPage = () => {
  const projectId = authenticationSession.getProjectId()!;

  const { gitSync, isLoading, refetch } = customGitSyncHooks.useGitSync(projectId);

  const { mutate } = useMutation({
    mutationFn: () => {
      assertNotNullOrUndefined(gitSync, 'gitSync');
      return customGitSyncApi.disconnect(gitSync.id);
    },
    onSuccess: () => {
      refetch();
      toast({
        title: t('Git Connection Removed'),
        description: t(
          'Your Git repository has been successfully disconnected',
        ),
        duration: 3000,
      });
    },
  });

  return (
    <div className="flex w-full flex-col items-start justify-center gap-4">
      <DashboardPageHeader
        title={t('Environments')}
        description={
          <span className="text-muted-foreground text-md">
            {t(
              'Connect to Git to enable version control, backup your flows, and manage multiple environments. ',
            )}
            <a
              href="https://www.activepieces.com/docs/operations/git-sync"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              {t('Environments & Releases')}
            </a>
          </span>
        }
      />
      <Card className="w-full p-4">
        <div className="flex w-full">
          {!isLoading && (
            <>
              <div className="flex flex-grow flex-col gap-2">
                <p>
                  {t('Repository URL')}:{' '}
                  {gitSync?.remoteUrl ?? t('Not connected')}
                </p>
                <p>
                  {t('Branch')}: {gitSync?.branch ?? t('Not connected')}
                </p>
                <p>
                  {t('Project Folder')}: {gitSync?.slug ?? t('Not connected')}
                </p>
              </div>
              <div className="flex flex-col justify-center items-center gap-2">
                {!gitSync && (
                  <CustomConnectGitDialog showButton={true}></CustomConnectGitDialog>
                )}
                {gitSync && (
                  <div className="flex flex-col gap-2">
                    <Button
                      size={'sm'}
                      onClick={() => mutate()}
                      className="w-32 text-destructive"
                      variant={'basic'}
                    >
                      {t('Disconnect')}
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
          {isLoading && (
            <div className="flex flex-grow justify-center items-center">
              <LoadingSpinner className="size-5"></LoadingSpinner>
            </div>
          )}
        </div>
      </Card>
      <CustomReleaseCard />
    </div>
  );
};

export { CustomEnvironmentPage };

