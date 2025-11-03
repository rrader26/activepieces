import { typeboxResolver } from '@hookform/resolvers/typebox';
import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { platformUserApi } from '@/lib/platform-user-api';
import { useIsSystemAdmin, useShowPlatformAdminDashboard } from '@/hooks/authorization-hooks';
import {
  PlatformRole,
  SystemRole,
  UpdateUserRequestBody,
  User,
} from '@activepieces/shared';

import { Input } from '../../../../components/ui/input';
import { useToast } from '@/components/ui/use-toast';

export const UpdateUserDialog = ({
  children,
  onUpdate,
  userId,
  role,
  systemRole,
  externalId,
}: {
  children: React.ReactNode;
  onUpdate: (role: PlatformRole) => void;
  userId: string;
  role: PlatformRole;
  systemRole?: SystemRole;
  externalId?: string;
}) => {
  const [open, setOpen] = useState(false);
  const isSystemAdmin = useIsSystemAdmin();
  const isPlatformAdmin = useShowPlatformAdminDashboard();
  // Allow both system admins and platform admins to edit system roles
  const canEditSystemRole = isSystemAdmin || isPlatformAdmin;
  const { toast } = useToast();
  const form = useForm<{ role: PlatformRole; systemRole?: SystemRole; externalId?: string }>({
    defaultValues: {
      role,
      systemRole: systemRole || SystemRole.USER,
      externalId,
    },
    resolver: typeboxResolver(UpdateUserRequestBody),
  });
  const { mutate, isPending } = useMutation<User, Error, UpdateUserRequestBody>(
    {
      mutationKey: ['update-user'],
      mutationFn: (request) => platformUserApi.update(userId, request),
      onSuccess: (user) => {
        onUpdate(user.platformRole);
        setOpen(false);
        toast({
          title: t('Success'),
          description: t('User role updated successfully'),
        });
      },
      onError: (error: any) => {
        toast({
          title: t('Error'),
          description: error?.response?.data?.message || t('Failed to update user role'),
          variant: 'destructive',
        });
      },
    },
  );

  // Reset form when dialog opens or props change
  useEffect(() => {
    if (open) {
      form.reset({
        role,
        systemRole: systemRole || SystemRole.USER,
        externalId,
      });
    }
  }, [open, role, systemRole, externalId, form]);

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) {
          form.reset({
            role,
            systemRole: systemRole || SystemRole.USER,
            externalId,
          });
        }
        setOpen(open);
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Update User Role')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form className="grid space-y-4" onSubmit={(e) => e.preventDefault()}>
            <FormField
              name="role"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <Label htmlFor="role">{t('Role')}</Label>
                  <Select
                    name="role"
                    defaultValue={field.value}
                    onValueChange={field.onChange}
                    required
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {Object.values(PlatformRole).map((role) => (
                          <SelectItem value={role} key={role}>
                            {role === PlatformRole.ADMIN
                              ? t('Admin')
                              : role === PlatformRole.OPERATOR
                              ? t('Operator')
                              : t('Member')}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {canEditSystemRole && (
              <FormField
                name="systemRole"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <Label htmlFor="systemRole">{t('System Role')}</Label>
                    <Select
                      name="systemRole"
                      value={field.value || SystemRole.USER}
                      onValueChange={field.onChange}
                      required
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {Object.values(SystemRole).map((role) => (
                            <SelectItem value={role} key={role}>
                              {role === SystemRole.SYSTEM_ADMIN
                                ? t('System Admin')
                                : t('User')}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              name="externalId"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <Label htmlFor="externalId">{t('External ID')}</Label>
                  <Input
                    id="externalId"
                    value={field.value}
                    onChange={field.onChange}
                  ></Input>
                </FormItem>
              )}
            />

            {form?.formState?.errors?.root?.serverError && (
              <FormMessage>
                {form.formState.errors.root.serverError.message}
              </FormMessage>
            )}
          </form>
        </Form>
        <DialogFooter>
          <Button
            variant={'outline'}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setOpen(false);
            }}
          >
            {t('Cancel')}
          </Button>
          <Button
            disabled={isPending}
            loading={isPending}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              mutate({
                platformRole: form.getValues().role,
                systemRole: canEditSystemRole ? form.getValues().systemRole : undefined,
                externalId: form.getValues().externalId,
              });
            }}
          >
            {t('Save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
