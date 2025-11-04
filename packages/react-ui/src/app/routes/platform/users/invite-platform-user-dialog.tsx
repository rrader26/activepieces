import { typeboxResolver } from '@hookform/resolvers/typebox';
import { Static, Type } from '@sinclair/typebox';
import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FormField, FormItem, Form, FormMessage, FormLabel, FormControl } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { userInvitationApi } from '@/features/team/lib/user-invitation';
import { platformHooks } from '@/hooks/platform-hooks';
import { userInvitationsHooks } from '@/features/team/lib/user-invitations-hooks';
import {
  InvitationType,
  PlatformRole,
} from '@activepieces/shared';

const FormSchema = Type.Object({
  email: Type.String({
    required: true,
    errorMessage: t('Please enter a valid email address'),
  }),
  platformRole: Type.Enum(PlatformRole, {
    errorMessage: t('Please select platform role'),
    required: true,
  }),
});

type FormSchema = Static<typeof FormSchema>;

export const InvitePlatformUserDialog = ({
  children,
  onSuccess,
}: {
  children: React.ReactNode;
  onSuccess?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const { platform } = platformHooks.useCurrentPlatform();
  const { refetch } = userInvitationsHooks.useInvitations();

  const { mutate, isPending } = useMutation({
    mutationFn: (data: FormSchema) => {
      return userInvitationApi.invite({
        email: data.email.trim().toLowerCase(),
        type: InvitationType.PLATFORM,
        platformRole: data.platformRole,
      });
    },
    onSuccess: () => {
      setOpen(false);
      toast({
        title: t('Success'),
        description: t('Invitation sent successfully'),
      });
      refetch();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description: error?.response?.data?.message || error?.message || t('Failed to send invitation'),
        variant: 'destructive',
      });
    },
  });

  const form = useForm<FormSchema>({
    resolver: typeboxResolver(FormSchema),
    defaultValues: {
      email: '',
      platformRole: PlatformRole.MEMBER,
    },
  });

  const onSubmit = (data: FormSchema) => {
    mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Invite User to Platform')}</DialogTitle>
          <DialogDescription>
            {t('Invite a new user to join your platform. They will receive an invitation email.')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Email')}</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder={t('user@example.com')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="platformRole"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Platform Role')}</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('Select a role')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={PlatformRole.ADMIN}>
                        {t('Admin')}
                      </SelectItem>
                      <SelectItem value={PlatformRole.OPERATOR}>
                        {t('Operator')}
                      </SelectItem>
                      <SelectItem value={PlatformRole.MEMBER}>
                        {t('Member')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('Cancel')}
                </Button>
              </DialogClose>
              <Button type="submit" loading={isPending}>
                {t('Send Invitation')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

