import { t } from 'i18next';
import { useState, useEffect } from 'react';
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
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { InfoIcon, Mail, TestTube } from 'lucide-react';

import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';
import { CustomBranding, UpdateCustomBrandingRequest } from '@/features/custom-branding/lib/custom-branding-api';
import { platformHooks } from '@/hooks/platform-hooks';
import { platformApi } from '@/lib/platforms-api';
import { useQueryClient } from '@tanstack/react-query';
import { EmailProviderType, EmailProviderConfig } from '@activepieces/shared';

// SMTP Schema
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

// Mailgun Schema
const mailgunSchema = z.object({
  apiKey: z.string().min(1, t('API key is required')),
  domain: z.string().min(1, t('Domain is required')),
  senderEmail: z.string().email(t('Invalid email address')),
  senderName: z.string().optional(),
  region: z.string().optional(),
});

// SendGrid Schema
const sendgridSchema = z.object({
  apiKey: z.string().min(1, t('API key is required')),
  senderEmail: z.string().email(t('Invalid email address')),
  senderName: z.string().optional(),
});

// Resend Schema
const resendSchema = z.object({
  apiKey: z.string().min(1, t('API key is required')),
  senderEmail: z.string().email(t('Invalid email address')),
  senderName: z.string().optional(),
});

// AWS SES Schema
const awsSesSchema = z.object({
  accessKeyId: z.string().min(1, t('Access key ID is required')),
  secretAccessKey: z.string().min(1, t('Secret access key is required')),
  region: z.string().min(1, t('Region is required')),
  senderEmail: z.string().email(t('Invalid email address')),
  senderName: z.string().optional(),
});

type SmtpFormData = z.infer<typeof smtpSchema>;
type MailgunFormData = z.infer<typeof mailgunSchema>;
type SendGridFormData = z.infer<typeof sendgridSchema>;
type ResendFormData = z.infer<typeof resendSchema>;
type AwsSesFormData = z.infer<typeof awsSesSchema>;

interface SmtpSectionProps {
  initialData: CustomBranding;
  onUpdateSuccess?: () => void;
}

export const SmtpSection = ({ initialData, onUpdateSuccess }: SmtpSectionProps) => {
  const { platform, setCurrentPlatform } = platformHooks.useCurrentPlatform();
  const queryClient = useQueryClient();
  const [providerType, setProviderType] = useState<EmailProviderType>(EmailProviderType.SMTP);
  const [isValidating, setIsValidating] = useState(false);
  const updateMutation = customBrandingHooks.useUpdate();
  const validateMutation = customBrandingHooks.useValidateSmtp();

  // Determine current provider type from platform
  useEffect(() => {
    // Parse emailProvider if it's a JSON string
    let emailProvider: EmailProviderConfig | null = null;
    if (platform?.emailProvider) {
      if (typeof platform.emailProvider === 'string') {
        try {
          emailProvider = JSON.parse(platform.emailProvider) as EmailProviderConfig;
        } catch (e) {
          console.error('Failed to parse emailProvider as JSON:', e);
        }
      } else if (typeof platform.emailProvider === 'object' && 'type' in platform.emailProvider) {
        emailProvider = platform.emailProvider as EmailProviderConfig;
      }
    }
    
    if (emailProvider) {
      setProviderType(emailProvider.type);
    } else if (platform?.smtp || initialData.smtpHost) {
      setProviderType(EmailProviderType.SMTP);
    }
  }, [platform, initialData]);

  // Get form schema based on provider type
  const getFormSchema = () => {
    switch (providerType) {
      case EmailProviderType.SMTP:
        return smtpSchema;
      case EmailProviderType.MAILGUN:
        return mailgunSchema;
      case EmailProviderType.SENDGRID:
        return sendgridSchema;
      case EmailProviderType.RESEND:
        return resendSchema;
      case EmailProviderType.AWS_SES:
        return awsSesSchema;
      default:
        return smtpSchema;
    }
  };

  // Get default values based on provider type
  const getDefaultValues = () => {
    // Parse emailProvider if it's a JSON string
    let emailProvider: EmailProviderConfig | null = null;
    if (platform?.emailProvider) {
      if (typeof platform.emailProvider === 'string') {
        try {
          emailProvider = JSON.parse(platform.emailProvider) as EmailProviderConfig;
        } catch (e) {
          // Silently handle parse errors
        }
      } else if (typeof platform.emailProvider === 'object' && 'type' in platform.emailProvider) {
        emailProvider = platform.emailProvider as EmailProviderConfig;
      }
    }
    
    if (emailProvider) {
      const config = emailProvider.config as any;
      switch (emailProvider.type) {
        case EmailProviderType.SMTP:
          return {
            smtpHost: config.host || initialData.smtpHost || '',
            smtpPort: config.port || initialData.smtpPort || 587,
            smtpUser: config.user || initialData.smtpUser || '',
            smtpPassword: '',
            smtpSenderEmail: config.senderEmail || initialData.smtpSenderEmail || '',
            smtpSenderName: config.senderName || initialData.smtpSenderName || '',
            smtpUseSSL: initialData.smtpUseSSL || false,
            smtpUseTLS: initialData.smtpUseTLS || false,
          };
        case EmailProviderType.MAILGUN:
          return {
            apiKey: config.apiKey ? '••••••••' : '', // Show placeholder if API key exists
            domain: config.domain || '',
            senderEmail: config.senderEmail || '',
            senderName: config.senderName || '',
            region: config.region || 'us',
          };
        case EmailProviderType.SENDGRID:
          return {
            apiKey: '',
            senderEmail: config.senderEmail || '',
            senderName: config.senderName || '',
          };
        case EmailProviderType.RESEND:
          return {
            apiKey: '',
            senderEmail: config.senderEmail || '',
            senderName: config.senderName || '',
          };
        case EmailProviderType.AWS_SES:
          return {
            accessKeyId: '',
            secretAccessKey: '',
            region: config.region || '',
            senderEmail: config.senderEmail || '',
            senderName: config.senderName || '',
          };
      }
    } else if (initialData.smtpHost || platform?.smtp) {
      // Legacy SMTP support
      const smtp = platform?.smtp as any;
      return {
        smtpHost: smtp?.host || initialData.smtpHost || '',
        smtpPort: smtp?.port || initialData.smtpPort || 587,
        smtpUser: smtp?.user || initialData.smtpUser || '',
        smtpPassword: '',
        smtpSenderEmail: smtp?.senderEmail || initialData.smtpSenderEmail || '',
        smtpSenderName: smtp?.senderName || initialData.smtpSenderName || '',
        smtpUseSSL: initialData.smtpUseSSL || false,
        smtpUseTLS: initialData.smtpUseTLS || false,
      };
    }
    
    // Default values
    switch (providerType) {
      case EmailProviderType.SMTP:
        return { smtpPort: 587 };
      case EmailProviderType.MAILGUN:
        return { region: 'us' };
      default:
        return {};
    }
  };

  const form = useForm<any>({
    resolver: zodResolver(getFormSchema()),
    defaultValues: getDefaultValues(),
  });

  // Reset form when provider type changes
  useEffect(() => {
    const newSchema = getFormSchema();
    const newDefaults = getDefaultValues();
    form.reset(newDefaults);
    // Update the resolver with the new schema
    form.clearErrors();
  }, [providerType]);

  // Reset form when platform data changes (e.g., after saving)
  useEffect(() => {
    if (platform) {
      // Parse emailProvider if it's a JSON string
      let emailProvider: EmailProviderConfig | null = null;
      if (platform?.emailProvider) {
        if (typeof platform.emailProvider === 'string') {
          try {
            emailProvider = JSON.parse(platform.emailProvider) as EmailProviderConfig;
          } catch (e) {
            // Silently handle parse errors
          }
        } else if (typeof platform.emailProvider === 'object') {
          // Check if it's an empty object (from PlatformWithoutSensitiveData)
          if (Object.keys(platform.emailProvider).length === 0) {
            return;
          }
          if ('type' in platform.emailProvider) {
            emailProvider = platform.emailProvider as EmailProviderConfig;
          }
        }
      }
      
      // Update provider type first if needed
      if (emailProvider) {
        const emailProviderType = emailProvider.type;
        if (emailProviderType !== providerType) {
          setProviderType(emailProviderType);
          return; // Let the providerType change effect handle the reset
        }
      }
      
      // Reset form with new values
      const newDefaults = getDefaultValues();
      form.reset(newDefaults, { keepDefaultValues: false });
    }
  }, [platform?.emailProvider, platform?.id, providerType, form]);

  const onSubmit = async (data: any) => {
    try {
      // Update platform email provider
      let emailProvider: EmailProviderConfig | null = null;

      switch (providerType) {
        case EmailProviderType.SMTP:
          emailProvider = {
            type: EmailProviderType.SMTP,
            config: {
              host: data.smtpHost,
              port: data.smtpPort,
              user: data.smtpUser,
              password: data.smtpPassword,
              senderEmail: data.smtpSenderEmail,
              senderName: data.smtpSenderName,
            },
          };
          // Also update custom branding for backward compatibility
          const smtpRequest: UpdateCustomBrandingRequest = {
            smtpHost: data.smtpHost,
            smtpPort: data.smtpPort,
            smtpUser: data.smtpUser,
            smtpPassword: data.smtpPassword,
            smtpSenderEmail: data.smtpSenderEmail,
            smtpSenderName: data.smtpSenderName,
            smtpUseSSL: data.smtpUseSSL,
            smtpUseTLS: data.smtpUseTLS,
          };
          await updateMutation.mutateAsync(smtpRequest);
          break;
        case EmailProviderType.MAILGUN:
          // Preserve existing API key if user didn't change it (placeholder means unchanged)
          const existingMailgunConfig = (platform?.emailProvider as any)?.config;
          const mailgunApiKey = data.apiKey && data.apiKey !== '••••••••' 
            ? data.apiKey 
            : (existingMailgunConfig?.apiKey || data.apiKey);
          
          emailProvider = {
            type: EmailProviderType.MAILGUN,
            config: {
              apiKey: mailgunApiKey,
              domain: data.domain,
              senderEmail: data.senderEmail,
              senderName: data.senderName,
              region: data.region || 'us',
            },
          };
          break;
        case EmailProviderType.SENDGRID:
          emailProvider = {
            type: EmailProviderType.SENDGRID,
            config: {
              apiKey: data.apiKey,
              senderEmail: data.senderEmail,
              senderName: data.senderName,
            },
          };
          break;
        case EmailProviderType.RESEND:
          emailProvider = {
            type: EmailProviderType.RESEND,
            config: {
              apiKey: data.apiKey,
              senderEmail: data.senderEmail,
              senderName: data.senderName,
            },
          };
          break;
        case EmailProviderType.AWS_SES:
          emailProvider = {
            type: EmailProviderType.AWS_SES,
            config: {
              accessKeyId: data.accessKeyId,
              secretAccessKey: data.secretAccessKey,
              region: data.region,
              senderEmail: data.senderEmail,
              senderName: data.senderName,
            },
          };
          break;
      }

      // Update platform email provider
      if (emailProvider) {
        const updatedPlatform = await platformApi.update(
          {
            emailProvider: emailProvider,
          } as any,
          platform.id,
        );
        // Refresh platform data from server
        const freshPlatform = await platformApi.getCurrentPlatform();
        setCurrentPlatform(queryClient, freshPlatform);
      }

      onUpdateSuccess?.();
    } catch (error) {
      console.error('Failed to save email provider settings:', error);
    }
  };

  const handleValidateSmtp = async () => {
    if (providerType !== EmailProviderType.SMTP) {
      // Validation for other providers would need to be implemented
      return;
    }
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

  const renderProviderFields = () => {
    switch (providerType) {
      case EmailProviderType.SMTP:
        return (
          <>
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
                    {String(form.formState.errors.smtpHost.message || '')}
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
                    {String(form.formState.errors.smtpPort.message || '')}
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
                    {String(form.formState.errors.smtpUser.message || '')}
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
                    {String(form.formState.errors.smtpPassword.message || '')}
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
                    {String(form.formState.errors.smtpSenderEmail.message || '')}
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
          </>
        );
      case EmailProviderType.MAILGUN:
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="apiKey">{t('API Key')}</Label>
              <Input
                id="apiKey"
                type="password"
                {...form.register('apiKey')}
                placeholder="key-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              />
              {form.formState.errors.apiKey && (
                <p className="text-sm text-destructive">
                  {String(form.formState.errors.apiKey.message || '')}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="domain">{t('Domain')}</Label>
              <Input
                id="domain"
                {...form.register('domain')}
                placeholder="mg.example.com"
              />
              {form.formState.errors.domain && (
                <p className="text-sm text-destructive">
                  {String(form.formState.errors.domain.message || '')}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="region">{t('Region')}</Label>
              <Select
                value={form.watch('region') || 'us'}
                onValueChange={(value) => form.setValue('region', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Region" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="us">US</SelectItem>
                  <SelectItem value="eu">EU</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="senderEmail">{t('Sender Email')}</Label>
                <Input
                  id="senderEmail"
                  type="email"
                  {...form.register('senderEmail')}
                />
                {form.formState.errors.senderEmail && (
                  <p className="text-sm text-destructive">
                    {String(form.formState.errors.senderEmail.message || '')}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="senderName">{t('Sender Name')}</Label>
                <Input
                  id="senderName"
                  {...form.register('senderName')}
                />
              </div>
            </div>
          </>
        );
      case EmailProviderType.SENDGRID:
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="apiKey">{t('API Key')}</Label>
              <Input
                id="apiKey"
                type="password"
                {...form.register('apiKey')}
                placeholder="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              />
              {form.formState.errors.apiKey && (
                <p className="text-sm text-destructive">
                  {String(form.formState.errors.apiKey.message || '')}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="senderEmail">{t('Sender Email')}</Label>
                <Input
                  id="senderEmail"
                  type="email"
                  {...form.register('senderEmail')}
                />
                {form.formState.errors.senderEmail && (
                  <p className="text-sm text-destructive">
                    {String(form.formState.errors.senderEmail.message || '')}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="senderName">{t('Sender Name')}</Label>
                <Input
                  id="senderName"
                  {...form.register('senderName')}
                />
              </div>
            </div>
          </>
        );
      case EmailProviderType.RESEND:
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="apiKey">{t('API Key')}</Label>
              <Input
                id="apiKey"
                type="password"
                {...form.register('apiKey')}
                placeholder="re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              />
              {form.formState.errors.apiKey && (
                <p className="text-sm text-destructive">
                  {String(form.formState.errors.apiKey.message || '')}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="senderEmail">{t('Sender Email')}</Label>
                <Input
                  id="senderEmail"
                  type="email"
                  {...form.register('senderEmail')}
                />
                {form.formState.errors.senderEmail && (
                  <p className="text-sm text-destructive">
                    {String(form.formState.errors.senderEmail.message || '')}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="senderName">{t('Sender Name')}</Label>
                <Input
                  id="senderName"
                  {...form.register('senderName')}
                />
              </div>
            </div>
          </>
        );
      case EmailProviderType.AWS_SES:
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="accessKeyId">{t('Access Key ID')}</Label>
                <Input
                  id="accessKeyId"
                  {...form.register('accessKeyId')}
                />
                {form.formState.errors.accessKeyId && (
                  <p className="text-sm text-destructive">
                    {String(form.formState.errors.accessKeyId.message || '')}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="secretAccessKey">{t('Secret Access Key')}</Label>
                <Input
                  id="secretAccessKey"
                  type="password"
                  {...form.register('secretAccessKey')}
                />
                {form.formState.errors.secretAccessKey && (
                  <p className="text-sm text-destructive">
                    {String(form.formState.errors.secretAccessKey.message || '')}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="region">{t('Region')}</Label>
              <Input
                id="region"
                {...form.register('region')}
                placeholder="us-east-1"
              />
              {form.formState.errors.region && (
                <p className="text-sm text-destructive">
                  {String(form.formState.errors.region.message || '')}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="senderEmail">{t('Sender Email')}</Label>
                <Input
                  id="senderEmail"
                  type="email"
                  {...form.register('senderEmail')}
                />
                {form.formState.errors.senderEmail && (
                  <p className="text-sm text-destructive">
                    {String(form.formState.errors.senderEmail.message || '')}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="senderName">{t('Sender Name')}</Label>
                <Input
                  id="senderName"
                  {...form.register('senderName')}
                />
              </div>
            </div>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium flex items-center gap-2">
          <Mail className="h-5 w-5" />
          {t('Email Provider Configuration')}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t('Configure email settings for platform notifications and user communications.')}
        </p>
      </div>

      <Alert>
        <InfoIcon className="h-4 w-4" />
        <AlertDescription>
          {t('Email provider settings are used for sending emails from your platform. Select your preferred email provider and configure the credentials.')}
        </AlertDescription>
      </Alert>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" key={providerType}>
        <div className="space-y-2">
          <Label htmlFor="providerType">{t('Email Provider')}</Label>
          <Select
            value={providerType}
            onValueChange={(value) => {
              setProviderType(value as EmailProviderType);
              form.reset(getDefaultValues());
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder={t('Select provider')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={EmailProviderType.SMTP}>SMTP</SelectItem>
              <SelectItem value={EmailProviderType.MAILGUN}>Mailgun</SelectItem>
              <SelectItem value={EmailProviderType.SENDGRID}>SendGrid</SelectItem>
              <SelectItem value={EmailProviderType.RESEND}>Resend</SelectItem>
              <SelectItem value={EmailProviderType.AWS_SES}>AWS SES</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {renderProviderFields()}

        <div className="flex gap-2">
          {providerType === EmailProviderType.SMTP && (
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
          )}
          
          <Button type="submit" disabled={isLoading}>
            {isLoading && <LoadingSpinner className="mr-2" />}
            {t('Save Email Provider Settings')}
          </Button>
        </div>
      </form>
    </div>
  );
};
