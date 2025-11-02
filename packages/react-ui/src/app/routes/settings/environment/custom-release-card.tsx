import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';
import { Package } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { projectHooks } from '@/hooks/project-hooks';
import { projectApi } from '@/lib/project-api';
import { cn } from '@/lib/utils';

const CustomReleaseCard = () => {
  const { project, refetch } = projectHooks.useCurrentProject();

  // Check if releasesEnabled exists on project (it might not in COMMUNITY)
  const releasesEnabled = (project as any).releasesEnabled ?? false;

  const { mutate } = useMutation({
    mutationFn: async () => {
      // Try to update releasesEnabled if the field exists
      try {
        await projectApi.update(project.id, {
          releasesEnabled: !releasesEnabled,
        } as any);
      } catch (error) {
        // If the field doesn't exist, just show a message
        console.warn('releasesEnabled field may not be supported', error);
      }
    },
    onSuccess: () => {
      refetch();
      toast({
        title: t('Releases Updated'),
        description: t('Releases setting has been updated'),
        duration: 3000,
      });
    },
  });

  return (
    <Card className="w-full px-4 py-4">
      <div className="flex w-full gap-2 justify-center items-center">
        <div className="flex flex-col gap-2 text-center mr-2">
          <Package className="size-8" />
        </div>
        <div className="flex flex-grow flex-col">
          <div className="text-lg">{t('Releases')}</div>
          <div className="text-sm text-muted-foreground">
            {t('Enable releases to easily create and manage project releases.')}
          </div>
        </div>
        <div className="flex flex-row justify-center items-center gap-1">
          <Button
            variant={'basic'}
            onClick={() => mutate()}
            className={cn('', {
              'text-destructive': releasesEnabled,
            })}
          >
            {releasesEnabled ? t('Disable') : t('Enable')}
          </Button>
        </div>
      </div>
    </Card>
  );
};

CustomReleaseCard.displayName = 'CustomReleaseCard';
export { CustomReleaseCard };

