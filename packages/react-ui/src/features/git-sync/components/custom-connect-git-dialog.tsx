import { typeboxResolver } from '@hookform/resolvers/typebox';
import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';
import { useForm } from 'react-hook-form';
import { Type } from '@sinclair/typebox';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { INTERNAL_ERROR_MESSAGE, toast } from '@/components/ui/use-toast';
import { api } from '@/lib/api';
import { authenticationSession } from '@/lib/authentication-session';
import { ApErrorParams, ErrorCode } from '@activepieces/shared';

import { customGitSyncApi, ConfigureRepoRequest, CustomGitRepo } from '../lib/custom-git-sync-api';
import { customGitSyncHooks } from '../lib/custom-git-sync-hooks';

const ConfigureRepoRequestSchema = Type.Object({
  projectId: Type.String(),
  remoteUrl: Type.String(),
  branch: Type.String(),
  branchType: Type.String(),
  sshPrivateKey: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  slug: Type.String(),
});

type ConnectGitProps = {
  open?: boolean;
  setOpen?: (open: boolean) => void;
  showButton?: boolean;
};

const CustomConnectGitDialog = ({ open, setOpen, showButton }: ConnectGitProps) => {
  const projectId = authenticationSession.getProjectId()!;

  const form = useForm<ConfigureRepoRequest>({
    defaultValues: {
      remoteUrl: '',
      projectId,
      branchType: 'DEVELOPMENT',
      sshPrivateKey: '',
      slug: '',
      branch: '',
    },
    resolver: typeboxResolver(ConfigureRepoRequestSchema),
  });

  const { refetch } = customGitSyncHooks.useGitSync(projectId, true);

  const { mutate, isPending } = useMutation({
    mutationFn: (request: ConfigureRepoRequest): Promise<CustomGitRepo> => {
      return customGitSyncApi.configure(request);
    },
    onSuccess: (repo) => {
      refetch();
      setOpen?.(false);
      toast({
        title: t('Success'),
        description: t('Connected successfully'),
        duration: 3000,
      });
    },
    onError: (error) => {
      let message = INTERNAL_ERROR_MESSAGE;

      if (api.isError(error)) {
        const responseData = error.response?.data as ApErrorParams;
        if (responseData.code === ErrorCode.INVALID_GIT_CREDENTIALS) {
          message = `Invalid git credentials, please check the credentials, \n ${responseData.params.message}`;
        }
      }
      form.setError('root.serverError', {
        message: message,
      });
      return;
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen} modal={true}>
      {showButton && (
        <DialogTrigger asChild>
          <Button size={'sm'} className="w-32">
            {t('Connect')}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t('Connect Git Repository')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              mutate(data);
            })}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="remoteUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Repository URL')}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="git@github.com:user/repo.git" />
                  </FormControl>
                  <FormDescription>
                    {t('The SSH URL of your Git repository')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="branch"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Branch')}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="main" />
                  </FormControl>
                  <FormDescription>{t('The branch to sync with')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Project Folder')}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="my-project" />
                  </FormControl>
                  <FormDescription>
                    {t('The folder name in the repository for this project')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="branchType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Branch Type')}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="DEVELOPMENT" />
                  </FormControl>
                  <FormDescription>
                    {t('The type of branch (DEVELOPMENT or PRODUCTION)')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sshPrivateKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('SSH Private Key')}</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      value={field.value || ''}
                      placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                      className="font-mono text-xs"
                      rows={6}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('Your SSH private key for Git authentication')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {form.formState.errors.root?.serverError && (
              <FormMessage>{form.formState.errors.root.serverError.message}</FormMessage>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('Cancel')}
                </Button>
              </DialogClose>
              <Button type="submit" loading={isPending}>
                {t('Connect')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export { CustomConnectGitDialog };

