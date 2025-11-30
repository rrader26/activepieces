import { typeboxResolver } from '@hookform/resolvers/typebox';
import { Static, Type } from '@sinclair/typebox';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from 'i18next';
import { CheckCircle2, Mailbox } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { ConfirmationDeleteDialog } from '@/components/delete-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { INTERNAL_ERROR_MESSAGE, useToast } from '@/components/ui/use-toast';
import { platformHooks } from '@/hooks/platform-hooks';
import { api } from '@/lib/api';
import { platformApi } from '@/lib/platforms-api';
import { ApErrorParams, ErrorCode, isNil, EmailProviderType, EmailProviderConfig } from '@activepieces/shared';

// SMTP Schema
const SmtpConfigSchema = Type.Object({
  host: Type.String({
    minLength: 1,
    errorMessage: t('Invalid host'),
  }),
  port: Type.String(),
  user: Type.String({
    minLength: 1,
    errorMessage: t('Invalid username'),
  }),
  password: Type.String({
    minLength: 1,
    errorMessage: t('Invalid password'),
  }),
  senderEmail: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender email'),
  }),
  senderName: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender name'),
  }),
});

// Mailgun Schema
const MailgunConfigSchema = Type.Object({
  apiKey: Type.String({
    minLength: 1,
    errorMessage: t('Invalid API key'),
  }),
  domain: Type.String({
    minLength: 1,
    errorMessage: t('Invalid domain'),
  }),
  senderEmail: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender email'),
  }),
  senderName: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender name'),
  }),
  region: Type.Optional(Type.String()),
});

// SendGrid Schema
const SendGridConfigSchema = Type.Object({
  apiKey: Type.String({
    minLength: 1,
    errorMessage: t('Invalid API key'),
  }),
  senderEmail: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender email'),
  }),
  senderName: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender name'),
  }),
});

// Resend Schema
const ResendConfigSchema = Type.Object({
  apiKey: Type.String({
    minLength: 1,
    errorMessage: t('Invalid API key'),
  }),
  senderEmail: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender email'),
  }),
  senderName: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender name'),
  }),
});

// AWS SES Schema
const AwsSesConfigSchema = Type.Object({
  accessKeyId: Type.String({
    minLength: 1,
    errorMessage: t('Invalid access key ID'),
  }),
  secretAccessKey: Type.String({
    minLength: 1,
    errorMessage: t('Invalid secret access key'),
  }),
  region: Type.String({
    minLength: 1,
    errorMessage: t('Invalid region'),
  }),
  senderEmail: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender email'),
  }),
  senderName: Type.String({
    minLength: 1,
    errorMessage: t('Invalid sender name'),
  }),
});

type SmtpConfig = Static<typeof SmtpConfigSchema>;
type MailgunConfig = Static<typeof MailgunConfigSchema>;
type SendGridConfig = Static<typeof SendGridConfigSchema>;
type ResendConfig = Static<typeof ResendConfigSchema>;
type AwsSesConfig = Static<typeof AwsSesConfigSchema>;

type EmailProviderFormData = {
  providerType: EmailProviderType;
  smtp?: SmtpConfig;
  mailgun?: MailgunConfig;
  sendgrid?: SendGridConfig;
  resend?: ResendConfig;
  awsSes?: AwsSesConfig;
};

export const SmtpSection = () => {
  const { platform, setCurrentPlatform } = platformHooks.useCurrentPlatform();
  const [isOpen, setIsOpen] = useState(false);
  const [providerType, setProviderType] = useState<EmailProviderType>(EmailProviderType.SMTP);
  
  // Determine current provider type from platform
  useEffect(() => {
    if (platform?.emailProvider && typeof platform.emailProvider === 'object' && 'type' in platform.emailProvider) {
      setProviderType((platform.emailProvider as EmailProviderConfig).type);
    } else if (platform?.smtp) {
      setProviderType(EmailProviderType.SMTP);
    }
  }, [platform]);

  // Create form schema based on provider type
  const getFormSchema = () => {
    switch (providerType) {
      case EmailProviderType.SMTP:
        return SmtpConfigSchema;
      case EmailProviderType.MAILGUN:
        return MailgunConfigSchema;
      case EmailProviderType.SENDGRID:
        return SendGridConfigSchema;
      case EmailProviderType.RESEND:
        return ResendConfigSchema;
      case EmailProviderType.AWS_SES:
        return AwsSesConfigSchema;
      default:
        return SmtpConfigSchema;
    }
  };

  const form = useForm<any>({
    defaultValues: getDefaultValues(),
    resolver: typeboxResolver(getFormSchema()),
  });

  // Reset form when provider type changes
  useEffect(() => {
    form.reset(getDefaultValues());
  }, [providerType]);

  function getDefaultValues(): any {
    if (platform?.emailProvider && typeof platform.emailProvider === 'object' && 'type' in platform.emailProvider) {
      const emailProvider = platform.emailProvider as EmailProviderConfig;
      const config = emailProvider.config as any;
      switch (emailProvider.type) {
        case EmailProviderType.SMTP:
          return {
            host: config.host || '',
            port: config.port?.toString() || '587',
            user: config.user || '',
            password: '',
            senderEmail: config.senderEmail || '',
            senderName: config.senderName || '',
          };
        case EmailProviderType.MAILGUN:
          return {
            apiKey: '',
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
    } else if (platform?.smtp && typeof platform.smtp === 'object') {
      // Legacy SMTP support
      const smtp = platform.smtp as any;
      return {
        host: smtp.host || '',
        port: smtp.port?.toString() || '587',
        user: smtp.user || '',
        password: '',
        senderEmail: smtp.senderEmail || '',
        senderName: smtp.senderName || '',
      };
    }
    
    // Default values
    switch (providerType) {
      case EmailProviderType.SMTP:
        return { port: '587' };
      case EmailProviderType.MAILGUN:
        return { region: 'us' };
      default:
        return {};
    }
  }

  const { toast } = useToast();

  const emailConfigured = !isNil(platform?.emailProvider) || !isNil(platform?.smtp);
  const queryClient = useQueryClient();
  
  const { mutate: updatePlatform, isPending } = useMutation({
    mutationFn: async (data: any) => {
      let emailProvider: EmailProviderConfig | null = null;

      if (data) {
        switch (providerType) {
          case EmailProviderType.SMTP:
            emailProvider = {
              type: EmailProviderType.SMTP,
              config: {
                host: data.host,
                port: Number(data.port),
                user: data.user,
                password: data.password,
                senderEmail: data.senderEmail,
                senderName: data.senderName,
              },
            };
            break;
          case EmailProviderType.MAILGUN:
            emailProvider = {
              type: EmailProviderType.MAILGUN,
              config: {
                apiKey: data.apiKey,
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
      }

      return platformApi.update(
        {
          emailProvider: emailProvider,
        } as any,
        platform.id,
      );
    },
    onSuccess: (platform) => {
      setIsOpen(false);
      toast({
        title: t('Success'),
        description: t('Your changes have been saved.'),
        duration: 3000,
      });
      setCurrentPlatform(queryClient, platform);
    },
    onError: (e) => {
      let message = INTERNAL_ERROR_MESSAGE;
      if (api.isError(e)) {
        const responseData = e.response?.data as ApErrorParams;
        if (responseData.code === ErrorCode.INVALID_SMTP_CREDENTIALS) {
          message = `Invalid email provider credentials, please check the credentials, \n ${responseData.params.message}`;
        }
      }
      form.setError('root.serverError', {
        message: message,
      });
    },
  });

  const renderProviderFields = () => {
    switch (providerType) {
      case EmailProviderType.SMTP:
        return (
          <>
            <FormField
              name="host"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="host">{t('Host')}</FormLabel>
                  <Input
                    {...field}
                    required
                    id="host"
                    placeholder="smtp.example.com"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="port"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="port">{t('Port')}</FormLabel>
                  <Select
                    value={field.value?.toString() ?? ''}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Port" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="465">465</SelectItem>
                      <SelectItem value="587">587</SelectItem>
                      <SelectItem value="2525">2525</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="user"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="user">{t('Username')}</FormLabel>
                  <Input
                    {...field}
                    id="user"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="password"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="password">{t('Password')}</FormLabel>
                  <Input
                    {...field}
                    type="password"
                    id="password"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderEmail"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderEmail">{t('Sender Email')}</FormLabel>
                  <Input
                    {...field}
                    id="senderEmail"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderName"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderName">{t('Sender Name')}</FormLabel>
                  <Input
                    {...field}
                    id="senderName"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );
      case EmailProviderType.MAILGUN:
        return (
          <>
            <FormField
              name="apiKey"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="apiKey">{t('API Key')}</FormLabel>
                  <Input
                    {...field}
                    type="password"
                    id="apiKey"
                    placeholder="key-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="domain"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="domain">{t('Domain')}</FormLabel>
                  <Input
                    {...field}
                    id="domain"
                    placeholder="mg.example.com"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="region"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="region">{t('Region')}</FormLabel>
                  <Select
                    value={field.value || 'us'}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Region" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="us">US</SelectItem>
                      <SelectItem value="eu">EU</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderEmail"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderEmail">{t('Sender Email')}</FormLabel>
                  <Input
                    {...field}
                    id="senderEmail"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderName"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderName">{t('Sender Name')}</FormLabel>
                  <Input
                    {...field}
                    id="senderName"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );
      case EmailProviderType.SENDGRID:
        return (
          <>
            <FormField
              name="apiKey"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="apiKey">{t('API Key')}</FormLabel>
                  <Input
                    {...field}
                    type="password"
                    id="apiKey"
                    placeholder="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderEmail"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderEmail">{t('Sender Email')}</FormLabel>
                  <Input
                    {...field}
                    id="senderEmail"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderName"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderName">{t('Sender Name')}</FormLabel>
                  <Input
                    {...field}
                    id="senderName"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );
      case EmailProviderType.RESEND:
        return (
          <>
            <FormField
              name="apiKey"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="apiKey">{t('API Key')}</FormLabel>
                  <Input
                    {...field}
                    type="password"
                    id="apiKey"
                    placeholder="re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderEmail"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderEmail">{t('Sender Email')}</FormLabel>
                  <Input
                    {...field}
                    id="senderEmail"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderName"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderName">{t('Sender Name')}</FormLabel>
                  <Input
                    {...field}
                    id="senderName"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );
      case EmailProviderType.AWS_SES:
        return (
          <>
            <FormField
              name="accessKeyId"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="accessKeyId">{t('Access Key ID')}</FormLabel>
                  <Input
                    {...field}
                    id="accessKeyId"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="secretAccessKey"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="secretAccessKey">{t('Secret Access Key')}</FormLabel>
                  <Input
                    {...field}
                    type="password"
                    id="secretAccessKey"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="region"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="region">{t('Region')}</FormLabel>
                  <Input
                    {...field}
                    id="region"
                    placeholder="us-east-1"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderEmail"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderEmail">{t('Sender Email')}</FormLabel>
                  <Input
                    {...field}
                    id="senderEmail"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="senderName"
              render={({ field }) => (
                <FormItem className="grid space-y-2">
                  <FormLabel htmlFor="senderName">{t('Sender Name')}</FormLabel>
                  <Input
                    {...field}
                    id="senderName"
                    className="rounded-sm"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Separator className="my-2" />
      <Card className="w-full px-4 py-4">
        <div className="flex w-full gap-2 justify-center items-center">
          <div className="flex items-center gap-2 mr-2">
            {emailConfigured && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <CheckCircle2 className="w-5 h-5 text-success" />
                </TooltipTrigger>
                <TooltipContent>{t('Email provider is configured')}</TooltipContent>
              </Tooltip>
            )}

            <Mailbox className="w-8 h-8" />
          </div>
          <div className="flex flex-grow  flex-col">
            <div className="text-md">{t('Email Provider')}</div>
            <div className="text-sm text-muted-foreground">
              {t('Configure your email provider to send emails from your platform.')}
            </div>
          </div>
          <div className="flex gap-2 justify-center items-center">
            {emailConfigured && (
              <ConfirmationDeleteDialog
                title={t('Disable Email Provider')}
                message={
                  <>
                    <p>
                      {t('Are you sure you want to disable your email provider?')}
                    </p>
                    <p>
                      {t(
                        'This will stop you from sending emails for issues, quota limits, invitations and forgot password.',
                      )}
                    </p>
                  </>
                }
                entityName={t('email provider')}
                mutationFn={async () => {
                  updatePlatform(null);
                }}
                buttonText={t('Confirm')}
              >
                <Button variant={'destructive'} size={'sm'}>
                  {t('Disable')}
                </Button>
              </ConfirmationDeleteDialog>
            )}
            <Dialog
              open={isOpen}
              key={isOpen ? 'open' : 'closed'}
              onOpenChange={(open) => {
                if (!open) {
                  form.reset();
                }
                setIsOpen(open);
              }}
            >
              <DialogTrigger asChild>
                <Button variant={'basic'}>
                  {emailConfigured ? t('Update') : t('Configure')}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{t('Email Provider Configuration')}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 mt-4">
                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit((data) =>
                        updatePlatform(data),
                      )}
                      className="grid space-y-4"
                    >
                      <FormItem className="grid space-y-2">
                        <FormLabel htmlFor="providerType">{t('Email Provider')}</FormLabel>
                        <Select
                          value={providerType}
                          onValueChange={(value) => setProviderType(value as EmailProviderType)}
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
                      </FormItem>

                      {renderProviderFields()}

                      {form?.formState?.errors?.root?.serverError && (
                        <div className="w-full">
                          <FormMessage>
                            {form.formState.errors.root.serverError.message}
                          </FormMessage>
                        </div>
                      )}
                      <div className="flex gap-2 justify-end mt-4">
                        <Button
                          variant={'outline'}
                          onClick={() => setIsOpen(false)}
                        >
                          {t('Cancel')}
                        </Button>

                        <Button loading={isPending} type="submit">
                          {t('Save')}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </Card>
    </>
  );
};
