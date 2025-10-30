import { t } from 'i18next';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { InfoIcon, Upload, Eye } from 'lucide-react';

import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';
import { CustomBranding, CreateCustomBrandingRequest, UpdateCustomBrandingRequest } from '@/features/custom-branding/lib/custom-branding-api';

const appearanceSchema = z.object({
  platformName: z.string().min(1, t('Platform name is required')),
  primaryColor: z.string().min(1, t('Primary color is required')),
  secondaryColor: z.string().optional(),
  accentColor: z.string().optional(),
  logoUrl: z.string().url(t('Invalid URL')).optional().or(z.literal('')),
  logoIconUrl: z.string().url(t('Invalid URL')).optional().or(z.literal('')),
  faviconUrl: z.string().url(t('Invalid URL')).optional().or(z.literal('')),
  backgroundImageUrl: z.string().url(t('Invalid URL')).optional().or(z.literal('')),
});

type AppearanceFormData = z.infer<typeof appearanceSchema>;

interface AppearanceSectionProps {
  mode: 'create' | 'edit';
  initialData?: CustomBranding;
  onCreateSuccess?: () => void;
  onUpdateSuccess?: () => void;
}

export const AppearanceSection = ({ 
  mode, 
  initialData, 
  onCreateSuccess, 
  onUpdateSuccess 
}: AppearanceSectionProps) => {
  const [previewMode, setPreviewMode] = useState(false);
  const createMutation = customBrandingHooks.useCreate();
  const updateMutation = customBrandingHooks.useUpdate();

  const form = useForm<AppearanceFormData>({
    resolver: zodResolver(appearanceSchema),
    defaultValues: {
      platformName: initialData?.platformName || '',
      primaryColor: initialData?.primaryColor ? `#${initialData.primaryColor}` : '#6366f1',
      secondaryColor: initialData?.secondaryColor ? `#${initialData.secondaryColor}` : '',
      accentColor: initialData?.accentColor ? `#${initialData.accentColor}` : '',
      logoUrl: initialData?.logoUrl || '',
      logoIconUrl: initialData?.logoIconUrl || '',
      faviconUrl: initialData?.faviconUrl || '',
      backgroundImageUrl: initialData?.backgroundImageUrl || '',
    },
  });

  const onSubmit = async (data: AppearanceFormData) => {
    try {
      if (mode === 'create') {
        const request: CreateCustomBrandingRequest = {
          platformName: data.platformName,
          primaryColor: data.primaryColor.replace('#', ''),
          secondaryColor: data.secondaryColor?.replace('#', '') || undefined,
          accentColor: data.accentColor?.replace('#', '') || undefined,
          logoUrl: data.logoUrl || undefined,
          logoIconUrl: data.logoIconUrl || undefined,
          faviconUrl: data.faviconUrl || undefined,
          backgroundImageUrl: data.backgroundImageUrl || undefined,
        };
        await createMutation.mutateAsync(request);
        onCreateSuccess?.();
      } else {
        const request: UpdateCustomBrandingRequest = {
          platformName: data.platformName,
          primaryColor: data.primaryColor.replace('#', ''),
          secondaryColor: data.secondaryColor?.replace('#', '') || undefined,
          accentColor: data.accentColor?.replace('#', '') || undefined,
          logoUrl: data.logoUrl || undefined,
          logoIconUrl: data.logoIconUrl || undefined,
          faviconUrl: data.faviconUrl || undefined,
          backgroundImageUrl: data.backgroundImageUrl || undefined,
        };
        await updateMutation.mutateAsync(request);
        onUpdateSuccess?.();
      }
    } catch (error) {
      console.error('Failed to save appearance settings:', error);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;
  const formValues = form.watch();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">{t('Appearance Settings')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('Configure your platform visual identity')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPreviewMode(!previewMode)}
        >
          <Eye className="h-4 w-4 mr-2" />
          {previewMode ? t('Hide Preview') : t('Show Preview')}
        </Button>
      </div>

      {previewMode && (
        <Alert>
          <InfoIcon className="h-4 w-4" />
          <AlertDescription>
            {t('Preview mode: Changes will be applied when you save.')}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Section */}
        <div className="space-y-4">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="platformName">{t('Platform Name')}</Label>
              <Input
                id="platformName"
                {...form.register('platformName')}
                placeholder={t('Enter platform name')}
              />
              {form.formState.errors.platformName && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.platformName.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="primaryColor">{t('Primary Color')}</Label>
                <div className="flex gap-2">
                  <Input
                    id="primaryColor"
                    type="color"
                    {...form.register('primaryColor')}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    {...form.register('primaryColor')}
                    placeholder="#6366f1"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="secondaryColor">{t('Secondary Color')}</Label>
                <div className="flex gap-2">
                  <Input
                    id="secondaryColor"
                    type="color"
                    {...form.register('secondaryColor')}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    {...form.register('secondaryColor')}
                    placeholder="#f3f4f6"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="accentColor">{t('Accent Color')}</Label>
                <div className="flex gap-2">
                  <Input
                    id="accentColor"
                    type="color"
                    {...form.register('accentColor')}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    {...form.register('accentColor')}
                    placeholder="#10b981"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-medium">{t('Logo & Images')}</h4>
              
              <div className="space-y-2">
                <Label htmlFor="logoUrl">{t('Logo URL')}</Label>
                <Input
                  id="logoUrl"
                  {...form.register('logoUrl')}
                  placeholder="https://example.com/logo.png"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="logoIconUrl">{t('Icon URL')}</Label>
                <Input
                  id="logoIconUrl"
                  {...form.register('logoIconUrl')}
                  placeholder="https://example.com/icon.png"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="faviconUrl">{t('Favicon URL')}</Label>
                <Input
                  id="faviconUrl"
                  {...form.register('faviconUrl')}
                  placeholder="https://example.com/favicon.ico"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="backgroundImageUrl">{t('Background Image URL')}</Label>
                <Input
                  id="backgroundImageUrl"
                  {...form.register('backgroundImageUrl')}
                  placeholder="https://example.com/background.jpg"
                />
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading && <LoadingSpinner className="mr-2" />}
              {mode === 'create' ? t('Create Branding') : t('Update Appearance')}
            </Button>
          </form>
        </div>

        {/* Preview Section */}
        {previewMode && (
          <div className="space-y-4">
            <h4 className="font-medium">{t('Preview')}</h4>
            <div 
              className="border rounded-lg p-4 space-y-4"
              style={{
                backgroundColor: formValues.backgroundImageUrl ? 'transparent' : '#ffffff',
                backgroundImage: formValues.backgroundImageUrl ? `url(${formValues.backgroundImageUrl})` : undefined,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Header Preview */}
              <div className="flex items-center justify-between p-4 bg-white/90 rounded-lg">
                <div className="flex items-center gap-3">
                  {formValues.logoIconUrl && (
                    <img 
                      src={formValues.logoIconUrl} 
                      alt="Logo" 
                      className="h-8 w-8"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                  <span 
                    className="font-bold text-lg"
                    style={{ color: formValues.primaryColor }}
                  >
                    {formValues.platformName || t('Platform Name')}
                  </span>
                </div>
                <div 
                  className="px-3 py-1 rounded text-sm text-white"
                  style={{ backgroundColor: formValues.primaryColor }}
                >
                  {t('Preview')}
                </div>
              </div>

              {/* Content Preview */}
              <div className="p-4 bg-white/90 rounded-lg space-y-3">
                <div 
                  className="h-3 rounded"
                  style={{ 
                    backgroundColor: formValues.primaryColor,
                    width: '60%'
                  }}
                />
                <div 
                  className="h-2 rounded"
                  style={{ 
                    backgroundColor: formValues.secondaryColor || '#f3f4f6',
                    width: '80%'
                  }}
                />
                <div 
                  className="h-2 rounded"
                  style={{ 
                    backgroundColor: formValues.accentColor || '#10b981',
                    width: '40%'
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
