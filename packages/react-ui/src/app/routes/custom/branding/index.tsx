import { t } from 'i18next';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { InfoIcon, Palette, Mail, Globe, Settings, Code } from 'lucide-react';

import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';
import { AppearanceSection } from '@/features/custom-branding/components/appearance-section';
import { SmtpSection } from '@/features/custom-branding/components/smtp-section';
import { CustomDomainSection } from '@/features/custom-branding/components/custom-domain-section';
import { CustomCssSection } from '@/features/custom-branding/components/custom-css-section';
import { useQueryClient } from '@tanstack/react-query';
import { flagsHooks } from '@/hooks/flags-hooks';

const CustomBrandingPage = () => {
  const { data: branding, isLoading, error } = customBrandingHooks.useGet();
  const toggleMutation = customBrandingHooks.useToggleStatus();
  const deleteMutation = customBrandingHooks.useDelete();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<string>('appearance');

  // Function to refresh branding and flags after changes
  const handleUpdateSuccess = () => {
    // Invalidate branding query
    queryClient.invalidateQueries({ queryKey: customBrandingHooks.queryKey });
    // Invalidate flags query to refresh theme
    queryClient.invalidateQueries({ queryKey: flagsHooks.queryKey });
    // Force a small delay then reload to ensure changes are applied
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Alert variant="destructive">
          <InfoIcon className="h-4 w-4" />
          <AlertDescription>
            {t('Failed to load branding configuration. Please try again.')}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="flex-col w-full">
      <DashboardPageHeader
        title={t('Custom Branding')}
        description={t(
          'Customize your platform appearance, SMTP settings, and domain configuration.',
        )}
      >
        {branding && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => toggleMutation.mutate()}
              disabled={toggleMutation.isPending}
            >
              {branding.isActive ? t('Disable') : t('Enable')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
            >
              {t('Delete Branding')}
            </Button>
          </div>
        )}
      </DashboardPageHeader>

      <div className="mt-6">
        {!branding ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                {t('Setup Custom Branding')}
              </CardTitle>
              <CardDescription>
                {t('Create your first branding configuration to customize your platform.')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AppearanceSection 
                mode="create" 
                onCreateSuccess={handleUpdateSuccess}
              />
            </CardContent>
          </Card>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList variant="outline" className="mb-4">
              <TabsTrigger value="appearance" variant="outline" className="flex items-center gap-2">
                <Palette className="h-4 w-4" />
                {t('Appearance')}
              </TabsTrigger>
              <TabsTrigger value="smtp" variant="outline" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                {t('SMTP')}
              </TabsTrigger>
              <TabsTrigger value="domain" variant="outline" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                {t('Domain')}
              </TabsTrigger>
              <TabsTrigger value="css" variant="outline" className="flex items-center gap-2">
                <Code className="h-4 w-4" />
                {t('Custom CSS')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="appearance" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="h-5 w-5" />
                    {t('Appearance Settings')}
                  </CardTitle>
                  <CardDescription>
                    {t('Configure your platform colors, logos, and visual identity.')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <AppearanceSection 
                    mode="edit" 
                    initialData={branding}
                    onUpdateSuccess={handleUpdateSuccess}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="smtp" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    {t('SMTP Configuration')}
                  </CardTitle>
                  <CardDescription>
                    {t('Configure email settings for your platform notifications.')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <SmtpSection 
                    initialData={branding}
                    onUpdateSuccess={handleUpdateSuccess}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="domain" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    {t('Custom Domain')}
                  </CardTitle>
                  <CardDescription>
                    {t('Configure your custom domain for the platform.')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <CustomDomainSection 
                    initialData={branding}
                    onUpdateSuccess={handleUpdateSuccess}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="css" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    {t('Custom CSS')}
                  </CardTitle>
                  <CardDescription>
                    {t('Add custom CSS to further customize your platform appearance.')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <CustomCssSection 
                    initialData={branding}
                    onUpdateSuccess={handleUpdateSuccess}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
};

CustomBrandingPage.displayName = 'CustomBrandingPage';
export { CustomBrandingPage };
