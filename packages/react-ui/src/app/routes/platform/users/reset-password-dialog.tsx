import { useMutation } from '@tanstack/react-query';
import { t } from 'i18next';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { LoadingSpinner } from '@/components/ui/spinner';
import { platformUserApi } from '@/lib/platform-user-api';
import { Lock } from 'lucide-react';

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, t('Password must be at least 8 characters'))
    .max(64, t('Password must be at most 64 characters')),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: t('Passwords do not match'),
  path: ['confirmPassword'],
});

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

interface ResetPasswordDialogProps {
  children: React.ReactNode;
  userId: string;
  userEmail: string;
  onSuccess?: () => void;
}

export const ResetPasswordDialog = ({
  children,
  userId,
  userEmail,
  onSuccess,
}: ResetPasswordDialogProps) => {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const { mutate, isPending } = useMutation({
    mutationKey: ['reset-user-password', userId],
    mutationFn: async (data: ResetPasswordFormData) => {
      await platformUserApi.resetPassword(userId, data.newPassword);
    },
    onSuccess: () => {
      toast({
        title: t('Success'),
        description: t('Password reset successfully'),
      });
      form.reset();
      setOpen(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description:
          error?.response?.data?.message || t('Failed to reset password'),
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: ResetPasswordFormData) => {
    mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            {t('Reset Password')}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {t('Reset password for')}: <strong>{userEmail}</strong>
            </div>

            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <Label>{t('New Password')}</Label>
                  <Input
                    type="password"
                    placeholder={t('Enter new password')}
                    {...field}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <Label>{t('Confirm Password')}</Label>
                  <Input
                    type="password"
                    placeholder={t('Confirm new password')}
                    {...field}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.reset();
                  setOpen(false);
                }}
                disabled={isPending}
              >
                {t('Cancel')}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <LoadingSpinner className="mr-2" />}
                {t('Reset Password')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

