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
import { Badge } from '@/components/ui/badge';
import { InfoIcon, Globe, CheckCircle, XCircle, TestTube } from 'lucide-react';

import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';
import { CustomBranding, UpdateCustomBrandingRequest } from '@/features/custom-branding/lib/custom-branding-api';

const domainSchema = z.object({
  customDomain: z.string().min(1, t('Domain is required')),
  customDomainVerified: z.boolean().optional(),
});

type DomainFormData = z.infer<typeof domainSchema>;

interface CustomDomainSectionProps {
  initialData: CustomBranding;
  onUpdateSuccess?: () => void;
}

export const CustomDomainSection = ({ initialData, onUpdateSuccess }: CustomDomainSectionProps) => {
  const [isValidating, setIsValidating] = useState(false);
  const updateMutation = customBrandingHooks.useUpdate();
  const validateMutation = customBrandingHooks.useValidateDomain();

  const form = useForm<DomainFormData>({
    resolver: zodResolver(domainSchema),
    defaultValues: {
      customDomain: initialData.customDomain || '',
      customDomainVerified: initialData.customDomainVerified || false,
    },
  });

  const onSubmit = async (data: DomainFormData) => {
    try {
      const request: UpdateCustomBrandingRequest = {
        customDomain: data.customDomain,
        customDomainVerified: data.customDomainVerified,
      };
      await updateMutation.mutateAsync(request);
      onUpdateSuccess?.();
    } catch (error) {
      console.error('Failed to save domain settings:', error);
    }
  };

  const handleValidateDomain = async () => {
    const formData = form.getValues();
    setIsValidating(true);
    try {
      await validateMutation.mutateAsync({
        domain: formData.customDomain,
      });
    } finally {
      setIsValidating(false);
    }
  };

  const isLoading = updateMutation.isPending;
  const domainValue = form.watch('customDomain');
  const isVerified = form.watch('customDomainVerified');

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium flex items-center gap-2">
          <Globe className="h-5 w-5" />
          {t('Custom Domain')}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t('Configure your custom domain for the platform.')}
        </p>
      </div>

      <Alert>
        <InfoIcon className="h-4 w-4" />
        <AlertDescription>
          {t('To use a custom domain, you need to configure DNS records pointing to this platform. Contact your DNS provider for assistance.')}
        </AlertDescription>
      </Alert>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="customDomain">{t('Custom Domain')}</Label>
          <Input
            id="customDomain"
            {...form.register('customDomain')}
            placeholder="app.yourdomain.com"
          />
          {form.formState.errors.customDomain && (
            <p className="text-sm text-destructive">
              {form.formState.errors.customDomain.message}
            </p>
          )}
        </div>

        {domainValue && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>{t('Domain Status')}</Label>
              {isVerified ? (
                <Badge variant="success" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  {t('Verified')}
                </Badge>
              ) : (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <XCircle className="h-3 w-3" />
                  {t('Not Verified')}
                </Badge>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="customDomainVerified"
                {...form.register('customDomainVerified')}
              />
              <Label htmlFor="customDomainVerified">
                {t('Mark as verified (manual verification)')}
              </Label>
            </div>
          </div>
        )}

        <Separator />

        <div className="space-y-4">
          <h4 className="font-medium">{t('DNS Configuration')}</h4>
          
          {domainValue && (
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <p className="text-sm font-medium">{t('Required DNS Records:')}</p>
              <div className="space-y-1 text-sm">
                <div className="font-mono">
                  <strong>CNAME:</strong> {domainValue} → your-platform-domain.com
                </div>
                <div className="font-mono">
                  <strong>A Record:</strong> {domainValue} → [Platform IP Address]
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {t('Replace "your-platform-domain.com" and "[Platform IP Address]" with your actual platform details.')}
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleValidateDomain}
            disabled={isValidating || validateMutation.isPending || !domainValue}
          >
            {isValidating && <LoadingSpinner className="mr-2" />}
            <TestTube className="h-4 w-4 mr-2" />
            {t('Validate Domain')}
          </Button>
          
          <Button type="submit" disabled={isLoading}>
            {isLoading && <LoadingSpinner className="mr-2" />}
            {t('Save Domain Settings')}
          </Button>
        </div>
      </form>
    </div>
  );
};

