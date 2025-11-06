import { t } from 'i18next';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { InfoIcon, Mail, TestTube } from 'lucide-react';

import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';
import { CustomBranding, UpdateCustomBrandingRequest } from '@/features/custom-branding/lib/custom-branding-api';

const smtpSchema = z.object({
  smtpHost: z.string().min(1, t('SMTP host is required')),
  smtpPort: z.number().min(1).max(65535, t('Invalid port number')),
  smtpUser: z.string().min(1, t('SMTP user is required')),
  smtpPassword: z.string().min(1, t('SMTP password is required')),
  smtpSenderEmail: z.string().email(t('Invalid email address')),
  smtpSenderName: z.string().optional(),
  smtpUseSSL: z.boolean().optional(),
  smtpUseTLS: z.boolean().optional(),
});

type SmtpFormData = z.infer<typeof smtpSchema>;

interface SmtpSectionProps {
  initialData: CustomBranding;
  onUpdateSuccess?: () => void;
}

export const SmtpSection = ({ initialData, onUpdateSuccess }: SmtpSectionProps) => {
  const [isValidating, setIsValidating] = useState(false);
  const updateMutation = customBrandingHooks.useUpdate();
  const validateMutation = customBrandingHooks.useValidateSmtp();

  const form = useForm<SmtpFormData>({
    resolver: zodResolver(smtpSchema),
    defaultValues: {
      smtpHost: initialData.smtpHost || '',
      smtpPort: initialData.smtpPort || 587,
      smtpUser: initialData.smtpUser || '',
      smtpPassword: initialData.smtpPassword || '',
      smtpSenderEmail: initialData.smtpSenderEmail || '',
      smtpSenderName: initialData.smtpSenderName || '',
      smtpUseSSL: initialData.smtpUseSSL || false,
      smtpUseTLS: initialData.smtpUseTLS || false,
    },
  });

  const onSubmit = async (data: SmtpFormData) => {
    try {
      const request: UpdateCustomBrandingRequest = {
        smtpHost: data.smtpHost,
        smtpPort: data.smtpPort,
        smtpUser: data.smtpUser,
        smtpPassword: data.smtpPassword,
        smtpSenderEmail: data.smtpSenderEmail,
        smtpSenderName: data.smtpSenderName,
        smtpUseSSL: data.smtpUseSSL,
        smtpUseTLS: data.smtpUseTLS,
      };
      await updateMutation.mutateAsync(request);
      onUpdateSuccess?.();
    } catch (error) {
      console.error('Failed to save SMTP settings:', error);
    }
  };

  const handleValidateSmtp = async () => {
    const formData = form.getValues();
    setIsValidating(true);
    try {
      await validateMutation.mutateAsync({
        host: formData.smtpHost,
        port: formData.smtpPort,
        user: formData.smtpUser,
        password: formData.smtpPassword,
        senderEmail: formData.smtpSenderEmail,
        senderName: formData.smtpSenderName,
        useSSL: formData.smtpUseSSL,
        useTLS: formData.smtpUseTLS,
      });
    } finally {
      setIsValidating(false);
    }
  };

  const isLoading = updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium flex items-center gap-2">
          <Mail className="h-5 w-5" />
          {t('SMTP Configuration')}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t('Configure email settings for platform notifications and user communications.')}
        </p>
      </div>

      <Alert>
        <InfoIcon className="h-4 w-4" />
        <AlertDescription>
          {t('SMTP settings are used for sending emails from your platform. Make sure your SMTP server allows the configured credentials.')}
        </AlertDescription>
      </Alert>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="smtpHost">{t('SMTP Host')}</Label>
            <Input
              id="smtpHost"
              {...form.register('smtpHost')}
              placeholder="smtp.gmail.com"
            />
            {form.formState.errors.smtpHost && (
              <p className="text-sm text-destructive">
                {form.formState.errors.smtpHost.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpPort">{t('SMTP Port')}</Label>
            <Input
              id="smtpPort"
              type="number"
              {...form.register('smtpPort', { valueAsNumber: true })}
              placeholder="587"
            />
            {form.formState.errors.smtpPort && (
              <p className="text-sm text-destructive">
                {form.formState.errors.smtpPort.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="smtpUser">{t('SMTP Username')}</Label>
            <Input
              id="smtpUser"
              {...form.register('smtpUser')}
              placeholder="your-email@example.com"
            />
            {form.formState.errors.smtpUser && (
              <p className="text-sm text-destructive">
                {form.formState.errors.smtpUser.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpPassword">{t('SMTP Password')}</Label>
            <Input
              id="smtpPassword"
              type="password"
              {...form.register('smtpPassword')}
              placeholder="••••••••"
            />
            {form.formState.errors.smtpPassword && (
              <p className="text-sm text-destructive">
                {form.formState.errors.smtpPassword.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="smtpSenderEmail">{t('Sender Email')}</Label>
            <Input
              id="smtpSenderEmail"
              type="email"
              {...form.register('smtpSenderEmail')}
              placeholder="noreply@yourplatform.com"
            />
            {form.formState.errors.smtpSenderEmail && (
              <p className="text-sm text-destructive">
                {form.formState.errors.smtpSenderEmail.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpSenderName">{t('Sender Name')}</Label>
            <Input
              id="smtpSenderName"
              {...form.register('smtpSenderName')}
              placeholder="Your Platform Name"
            />
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <h4 className="font-medium">{t('Security Settings')}</h4>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="smtpUseSSL"
              {...form.register('smtpUseSSL')}
            />
            <Label htmlFor="smtpUseSSL">{t('Use SSL')}</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="smtpUseTLS"
              {...form.register('smtpUseTLS')}
            />
            <Label htmlFor="smtpUseTLS">{t('Use TLS')}</Label>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleValidateSmtp}
            disabled={isValidating || validateMutation.isPending}
          >
            {isValidating && <LoadingSpinner className="mr-2" />}
            <TestTube className="h-4 w-4 mr-2" />
            {t('Test Configuration')}
          </Button>
          
          <Button type="submit" disabled={isLoading}>
            {isLoading && <LoadingSpinner className="mr-2" />}
            {t('Save SMTP Settings')}
          </Button>
        </div>
      </form>
    </div>
  );
};

