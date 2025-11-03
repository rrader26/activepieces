import { t } from 'i18next';
import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { InfoIcon, Upload, Eye, X, Crop } from 'lucide-react';

import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';
import { CustomBranding, CreateCustomBrandingRequest, UpdateCustomBrandingRequest } from '@/features/custom-branding/lib/custom-branding-api';
import { ImageCropDialog } from './image-crop-dialog';

const appearanceSchema = z.object({
  platformName: z.string().min(1, t('Platform name is required')),
  primaryColor: z.string().min(1, t('Primary color is required')),
  secondaryColor: z.string().optional(),
  accentColor: z.string().optional(),
  logoUrl: z.string().refine(
    (val) => !val || val === '' || val.startsWith('http://') || val.startsWith('https://') || val.startsWith('blob:') || val.startsWith('data:'),
    { message: t('Invalid URL') }
  ).optional().or(z.literal('')),
  logoIconUrl: z.string().refine(
    (val) => !val || val === '' || val.startsWith('http://') || val.startsWith('https://') || val.startsWith('blob:') || val.startsWith('data:'),
    { message: t('Invalid URL') }
  ).optional().or(z.literal('')),
  faviconUrl: z.string().refine(
    (val) => !val || val === '' || val.startsWith('http://') || val.startsWith('https://') || val.startsWith('blob:') || val.startsWith('data:'),
    { message: t('Invalid URL') }
  ).optional().or(z.literal('')),
  backgroundImageUrl: z.string().refine(
    (val) => !val || val === '' || val.startsWith('http://') || val.startsWith('https://') || val.startsWith('blob:') || val.startsWith('data:'),
    { message: t('Invalid URL') }
  ).optional().or(z.literal('')),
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
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropImageUrl, setCropImageUrl] = useState('');
  const [cropImageType, setCropImageType] = useState<'logo' | 'logoIcon' | 'favicon' | 'background'>('logo');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const iconInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const backgroundInputRef = useRef<HTMLInputElement>(null);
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

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>, imageType: 'logo' | 'logoIcon' | 'favicon' | 'background') => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageUrl = e.target?.result as string;
        setCropImageUrl(imageUrl);
        setCropImageType(imageType);
        setCropDialogOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedImageUrl: string) => {
    const fieldName = cropImageType === 'logo' ? 'logoUrl' : 
                     cropImageType === 'logoIcon' ? 'logoIconUrl' :
                     cropImageType === 'favicon' ? 'faviconUrl' : 'backgroundImageUrl';
    
    form.setValue(fieldName as any, croppedImageUrl, { 
      shouldValidate: true, 
      shouldDirty: true,
      shouldTouch: true
    });
    setCropDialogOpen(false);
  };

  const removeImage = (imageType: 'logo' | 'logoIcon' | 'favicon' | 'background') => {
    const fieldName = imageType === 'logo' ? 'logoUrl' : 
                     imageType === 'logoIcon' ? 'logoIconUrl' :
                     imageType === 'favicon' ? 'faviconUrl' : 'backgroundImageUrl';
    
    form.setValue(fieldName as any, '', { 
      shouldValidate: true, 
      shouldDirty: true,
      shouldTouch: true
    });
  };

  // Helper to convert blob URL to data URL (handles legacy blob URLs from database)
  const blobUrlToDataUrl = async (imageUrl: string): Promise<string | undefined> => {
    if (!imageUrl) return undefined;
    
    // If already a data URL or regular HTTP(S) URL, return as-is
    if (imageUrl.startsWith('data:') || imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      return imageUrl;
    }
    
    // If it's a blob URL, try to convert it
    if (imageUrl.startsWith('blob:')) {
      try {
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = () => {
            console.error('Failed to convert blob URL to data URL:', imageUrl);
            resolve(undefined); // Return undefined if conversion fails
          };
          reader.readAsDataURL(blob);
        });
      } catch (error) {
        console.error('Failed to fetch blob URL:', error);
        return undefined; // Return undefined if fetch fails
      }
    }
    
    // For any other URL type, return as-is
    return imageUrl;
  };

  const onSubmit = async (data: AppearanceFormData) => {
    try {
      // Convert blob URLs to data URLs for persistence
      const logoUrl = data.logoUrl ? await blobUrlToDataUrl(data.logoUrl) : undefined;
      const logoIconUrl = data.logoIconUrl ? await blobUrlToDataUrl(data.logoIconUrl) : undefined;
      const faviconUrl = data.faviconUrl ? await blobUrlToDataUrl(data.faviconUrl) : undefined;
      const backgroundImageUrl = data.backgroundImageUrl ? await blobUrlToDataUrl(data.backgroundImageUrl) : undefined;
      
      if (mode === 'create') {
        const request: CreateCustomBrandingRequest = {
          platformName: data.platformName,
          primaryColor: data.primaryColor.replace('#', ''),
          secondaryColor: data.secondaryColor?.replace('#', '') || undefined,
          accentColor: data.accentColor?.replace('#', '') || undefined,
          logoUrl,
          logoIconUrl,
          faviconUrl,
          backgroundImageUrl,
        };
        await createMutation.mutateAsync(request);
        onCreateSuccess?.();
      } else {
        const request: UpdateCustomBrandingRequest = {
          platformName: data.platformName,
          primaryColor: data.primaryColor.replace('#', ''),
          secondaryColor: data.secondaryColor?.replace('#', '') || undefined,
          accentColor: data.accentColor?.replace('#', '') || undefined,
          logoUrl,
          logoIconUrl,
          faviconUrl,
          backgroundImageUrl,
        };
        await updateMutation.mutateAsync(request);
        onUpdateSuccess?.();
      }
    } catch (error: any) {
      console.error('Failed to save appearance settings:', error);
      // If we get a 409 conflict, it means branding already exists
      // Refresh the page to reload branding data and switch to edit mode
      if (error?.response?.status === 409) {
        window.location.reload();
      }
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;
  const formValues = form.watch();
  const logoUrl = form.watch('logoUrl');
  const logoIconUrl = form.watch('logoIconUrl');
  const faviconUrl = form.watch('faviconUrl');
  const backgroundImageUrl = form.watch('backgroundImageUrl');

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
                    value={form.watch('primaryColor') || '#6366f1'}
                    onChange={(e) => {
                      const color = e.target.value;
                      form.setValue('primaryColor', color, { shouldValidate: true, shouldDirty: true });
                    }}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    value={form.watch('primaryColor') || ''}
                    onChange={(e) => {
                      let color = e.target.value;
                      // Ensure # prefix
                      if (color && !color.startsWith('#')) {
                        color = '#' + color;
                      }
                      form.setValue('primaryColor', color, { shouldValidate: true, shouldDirty: true });
                    }}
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
                    value={form.watch('secondaryColor') || ''}
                    onChange={(e) => {
                      const color = e.target.value;
                      form.setValue('secondaryColor', color || undefined, { shouldValidate: true, shouldDirty: true });
                    }}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    value={form.watch('secondaryColor') || ''}
                    onChange={(e) => {
                      let color = e.target.value;
                      // Ensure # prefix
                      if (color && !color.startsWith('#')) {
                        color = '#' + color;
                      }
                      form.setValue('secondaryColor', color || undefined, { shouldValidate: true, shouldDirty: true });
                    }}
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
                    value={form.watch('accentColor') || ''}
                    onChange={(e) => {
                      const color = e.target.value;
                      form.setValue('accentColor', color || undefined, { shouldValidate: true, shouldDirty: true });
                    }}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    value={form.watch('accentColor') || ''}
                    onChange={(e) => {
                      let color = e.target.value;
                      // Ensure # prefix
                      if (color && !color.startsWith('#')) {
                        color = '#' + color;
                      }
                      form.setValue('accentColor', color || undefined, { shouldValidate: true, shouldDirty: true });
                    }}
                    placeholder="#10b981"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-medium">{t('Logo & Images')}</h4>
              
              {/* Logo Upload */}
              <div className="space-y-2">
                <Label>{t('Logo')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'logo')}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => logoInputRef.current?.click()}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    {t('Upload Logo')}
                  </Button>
                  {logoUrl && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (logoUrl) {
                            setCropImageUrl(logoUrl);
                            setCropImageType('logo');
                            setCropDialogOpen(true);
                          }
                        }}
                      >
                        <Crop className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeImage('logo')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
                {logoUrl && (
                  <div className="mt-3 p-3 border rounded-lg bg-muted dark:bg-muted">
                    <p className="text-xs text-muted-foreground mb-2">{t('Logo Preview')}</p>
                    <img
                      src={logoUrl}
                      alt="Logo preview"
                      className="max-h-64 w-auto object-contain rounded"
                      onError={(e) => {
                        console.error('Failed to load logo:', logoUrl);
                        // If it's an invalid blob URL, clear it from the form
                        if (logoUrl.startsWith('blob:')) {
                          form.setValue('logoUrl', '', { shouldValidate: false, shouldDirty: true });
                        }
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Icon Upload */}
              <div className="space-y-2">
                <Label>{t('Icon')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    ref={iconInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'logoIcon')}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => iconInputRef.current?.click()}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    {t('Upload Icon')}
                  </Button>
                  {logoIconUrl && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (logoIconUrl) {
                            setCropImageUrl(logoIconUrl);
                            setCropImageType('logoIcon');
                            setCropDialogOpen(true);
                          }
                        }}
                      >
                        <Crop className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeImage('logoIcon')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
                {logoIconUrl && (
                  <div className="mt-3 p-3 border rounded-lg bg-muted dark:bg-muted">
                    <p className="text-xs text-muted-foreground mb-2">{t('Icon Preview')}</p>
                    <img
                      src={logoIconUrl}
                      alt="Icon preview"
                      className="max-h-40 w-auto object-contain rounded"
                      onError={(e) => {
                        console.error('Failed to load icon:', logoIconUrl);
                        // If it's an invalid blob URL, clear it from the form
                        if (logoIconUrl?.startsWith('blob:')) {
                          form.setValue('logoIconUrl', '', { shouldValidate: false, shouldDirty: true });
                        }
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Favicon Upload */}
              <div className="space-y-2">
                <Label>{t('Favicon')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    ref={faviconInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'favicon')}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => faviconInputRef.current?.click()}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    {t('Upload Favicon')}
                  </Button>
                  {faviconUrl && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (faviconUrl) {
                            setCropImageUrl(faviconUrl);
                            setCropImageType('favicon');
                            setCropDialogOpen(true);
                          }
                        }}
                      >
                        <Crop className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeImage('favicon')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
                {faviconUrl && (
                  <div className="mt-3 p-3 border rounded-lg bg-muted dark:bg-muted">
                    <p className="text-xs text-muted-foreground mb-2">{t('Favicon Preview')}</p>
                    <img
                      src={faviconUrl}
                      alt="Favicon preview"
                      className="max-h-16 w-auto object-contain rounded"
                      onError={(e) => {
                        console.error('Failed to load favicon:', faviconUrl);
                        // If it's an invalid blob URL, clear it from the form
                        if (faviconUrl?.startsWith('blob:')) {
                          form.setValue('faviconUrl', '', { shouldValidate: false, shouldDirty: true });
                        }
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Background Image Upload */}
              <div className="space-y-2">
                <Label>{t('Background Image')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    ref={backgroundInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'background')}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => backgroundInputRef.current?.click()}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    {t('Upload Background')}
                  </Button>
                  {backgroundImageUrl && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (backgroundImageUrl) {
                            setCropImageUrl(backgroundImageUrl);
                            setCropImageType('background');
                            setCropDialogOpen(true);
                          }
                        }}
                      >
                        <Crop className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeImage('background')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
                {backgroundImageUrl && (
                  <div className="mt-3 p-3 border rounded-lg bg-muted dark:bg-muted">
                    <p className="text-xs text-muted-foreground mb-2">{t('Background Preview')}</p>
                    <img
                      src={backgroundImageUrl}
                      alt="Background preview"
                      className="max-h-48 w-full object-cover rounded"
                      onError={(e) => {
                        console.error('Failed to load background:', backgroundImageUrl);
                        // If it's an invalid blob URL, clear it from the form
                        if (backgroundImageUrl?.startsWith('blob:')) {
                          form.setValue('backgroundImageUrl', '', { shouldValidate: false, shouldDirty: true });
                        }
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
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
                backgroundColor: backgroundImageUrl ? 'transparent' : '#ffffff',
                backgroundImage: backgroundImageUrl ? `url(${backgroundImageUrl})` : undefined,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Header Preview */}
              <div className="flex items-center justify-between p-4 bg-white/90 rounded-lg">
                <div className="flex items-center gap-3">
                  {logoIconUrl && (
                    <img 
                      src={logoIconUrl} 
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

        {/* Image Crop Dialog */}
        <ImageCropDialog
          open={cropDialogOpen}
          onOpenChange={setCropDialogOpen}
          imageUrl={cropImageUrl}
          onCrop={handleCropComplete}
          aspectRatio={cropImageType === 'favicon' ? 1 : cropImageType === 'logoIcon' ? 1 : cropImageType === 'logo' ? 3 : undefined}
          minWidth={cropImageType === 'favicon' ? 16 : cropImageType === 'logoIcon' ? 32 : 100}
          minHeight={cropImageType === 'favicon' ? 16 : cropImageType === 'logoIcon' ? 32 : 100}
          maxWidth={cropImageType === 'favicon' ? 64 : cropImageType === 'logoIcon' ? 512 : 2000}
          maxHeight={cropImageType === 'favicon' ? 64 : cropImageType === 'logoIcon' ? 512 : 2000}
        />
      </div>
    </div>
  );
};

