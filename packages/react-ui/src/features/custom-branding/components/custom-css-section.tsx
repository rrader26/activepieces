import { t } from 'i18next';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { InfoIcon, Code, Eye, Save } from 'lucide-react';

import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';
import { CustomBranding, UpdateCustomBrandingRequest } from '@/features/custom-branding/lib/custom-branding-api';

const cssSchema = z.object({
  customCss: z.string().optional(),
});

type CssFormData = z.infer<typeof cssSchema>;

interface CustomCssSectionProps {
  initialData: CustomBranding;
  onUpdateSuccess?: () => void;
}

export const CustomCssSection = ({ initialData, onUpdateSuccess }: CustomCssSectionProps) => {
  const [previewMode, setPreviewMode] = useState(false);
  const updateMutation = customBrandingHooks.useUpdate();

  const form = useForm<CssFormData>({
    resolver: zodResolver(cssSchema),
    defaultValues: {
      customCss: initialData.customCss || '',
    },
  });

  const onSubmit = async (data: CssFormData) => {
    try {
      const request: UpdateCustomBrandingRequest = {
        customCss: data.customCss,
      };
      await updateMutation.mutateAsync(request);
      onUpdateSuccess?.();
    } catch (error) {
      console.error('Failed to save CSS settings:', error);
    }
  };

  const isLoading = updateMutation.isPending;
  const cssValue = form.watch('customCss');

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium flex items-center gap-2">
          <Code className="h-5 w-5" />
          {t('Custom CSS')}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t('Add custom CSS to further customize your platform appearance.')}
        </p>
      </div>

      <Alert>
        <InfoIcon className="h-4 w-4" />
        <AlertDescription>
          {t('Custom CSS will be applied globally to your platform. Use CSS selectors carefully to avoid conflicts.')}
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CSS Editor */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code className="h-4 w-4" />
              {t('CSS Editor')}
            </CardTitle>
            <CardDescription>
              {t('Write your custom CSS here')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customCss">{t('Custom CSS')}</Label>
                <Textarea
                  id="customCss"
                  {...form.register('customCss')}
                  placeholder={`/* Example CSS */
.header {
  background-color: var(--primary-color);
}

.button-primary {
  background-color: #6366f1;
  color: white;
}

.custom-logo {
  max-height: 40px;
}`}
                  className="min-h-[300px] font-mono text-sm"
                />
                {form.formState.errors.customCss && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.customCss.message}
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewMode(!previewMode)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {previewMode ? t('Hide Preview') : t('Show Preview')}
                </Button>
                
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <LoadingSpinner className="mr-2" />}
                  <Save className="h-4 w-4 mr-2" />
                  {t('Save CSS')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Preview */}
        {previewMode && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                {t('CSS Preview')}
              </CardTitle>
              <CardDescription>
                {t('Preview how your CSS will look')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <InfoIcon className="h-4 w-4" />
                  <AlertDescription>
                    {t('This is a simplified preview. The actual styling will be applied globally.')}
                  </AlertDescription>
                </Alert>

                <div className="border rounded-lg p-4 space-y-3">
                  <style>{cssValue}</style>
                  
                  {/* Sample Header */}
                  <div className="flex items-center justify-between p-3 bg-gray-100 rounded">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-blue-500 rounded"></div>
                      <span className="font-semibold">Sample Header</span>
                    </div>
                    <div className="px-2 py-1 bg-blue-500 text-white text-sm rounded">
                      Button
                    </div>
                  </div>

                  {/* Sample Content */}
                  <div className="p-3 bg-white border rounded space-y-2">
                    <div className="h-2 bg-gray-300 rounded"></div>
                    <div className="h-2 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                  </div>

                  {/* Sample Card */}
                  <div className="p-3 bg-white border rounded">
                    <div className="text-sm text-gray-600">
                      {t('Sample content area where your CSS will be applied.')}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* CSS Tips */}
      <Card>
        <CardHeader>
          <CardTitle>{t('CSS Tips & Examples')}</CardTitle>
          <CardDescription>
            {t('Common CSS customizations for your platform')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <h4 className="font-medium">{t('Common Selectors')}</h4>
              <div className="font-mono text-xs space-y-1">
                <div>.header {`{ /* Header styling */ }`}</div>
                <div>.sidebar {`{ /* Sidebar styling */ }`}</div>
                <div>.button {`{ /* Button styling */ }`}</div>
                <div>.card {`{ /* Card styling */ }`}</div>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">{t('Color Variables')}</h4>
              <div className="font-mono text-xs space-y-1">
                <div>var(--primary-color)</div>
                <div>var(--secondary-color)</div>
                <div>var(--accent-color)</div>
                <div>var(--background-color)</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

