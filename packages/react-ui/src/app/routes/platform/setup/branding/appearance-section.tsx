import React from 'react';
import { typeboxResolver } from '@hookform/resolvers/typebox';
import { Static, Type } from '@sinclair/typebox';
import { t } from 'i18next';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { ColorPicker } from '@/components/ui/color-picker';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/components/ui/use-toast';
import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';

const FromSchema = Type.Object({
  name: Type.String(),
  logoUrl: Type.String(),
  iconUrl: Type.String(),
  faviconUrl: Type.String(),
  color: Type.String(),
});

type FromSchema = Static<typeof FromSchema>;

export const AppearanceSection = () => {
  const { data: branding, isLoading } = customBrandingHooks.useGet();
  const { mutate: updateBranding, isPending } = customBrandingHooks.useUpdate();
  const { toast } = useToast();

  const form = useForm({
    defaultValues: {
      name: branding?.platformName || '',
      logoUrl: branding?.logoUrl || '',
      iconUrl: branding?.logoIconUrl || '',
      faviconUrl: branding?.faviconUrl || '',
      color: branding?.primaryColor ? `#${branding.primaryColor}` : '#6366f1',
    },
    resolver: typeboxResolver(FromSchema),
  });

  // Update form when branding data loads
  React.useEffect(() => {
    if (branding) {
      form.reset({
        name: branding.platformName || '',
        logoUrl: branding.logoUrl || '',
        iconUrl: branding.logoIconUrl || '',
        faviconUrl: branding.faviconUrl || '',
        color: branding.primaryColor ? `#${branding.primaryColor}` : '#6366f1',
      });
    }
  }, [branding, form]);

  const handleSubmit = async () => {
    const values = form.getValues();
    // Remove # from color if present
    const primaryColor = values.color.replace(/^#/, '');
    
    updateBranding(
      {
        platformName: values.name,
        logoUrl: values.logoUrl,
        logoIconUrl: values.iconUrl,
        faviconUrl: values.faviconUrl,
        primaryColor: primaryColor,
      },
      {
        onSuccess: () => {
          toast({
            title: t('Success'),
            description: t('Your changes have been saved.'),
            duration: 3000,
          });
          // Optionally reload to see changes
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        },
        onError: (error: any) => {
          toast({
            title: t('Error'),
            description: error?.response?.data?.message || t('Failed to save changes'),
            variant: 'destructive',
            duration: 3000,
          });
        },
      },
    );
  };
  if (isLoading) {
    return (
      <>
        <Separator className="my-2" />
        <div className="text-lg font-bold">{t('Appearance')}</div>
        <div className="text-muted-foreground">{t('Loading...')}</div>
      </>
    );
  }

  return (
    <>
      <Separator className="my-2" />
      <div className="text-lg font-bold">{t('Appearance')}</div>

      <div className="grid gap-4">
        <Form {...form}>
          <form
            className="grid space-y-4 mt-4"
            onSubmit={form.handleSubmit(handleSubmit)}
          >
            <div className="max-w-[600px] grid space-y-4">
              <FormField
                name="name"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <FormLabel htmlFor="name">{t('Platform Name')}</FormLabel>
                    <Input
                      {...field}
                      required
                      id="name"
                      placeholder={t('Platform Name')}
                      className="rounded-sm"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="logoUrl"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <FormLabel htmlFor="logoUrl">{t('Logo URL')}</FormLabel>
                    <Input
                      {...field}
                      required
                      id="logoUrl"
                      placeholder="https://www.example.com/logo.png"
                      className="rounded-sm"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="iconUrl"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <FormLabel htmlFor="iconUrl">{t('Icon URL')}</FormLabel>
                    <Input
                      {...field}
                      required
                      id="iconUrl"
                      placeholder="https://www.example.com/icon.png"
                      className="rounded-sm"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="faviconUrl"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <FormLabel htmlFor="faviconUrl">
                      {t('Favicon URL')}
                    </FormLabel>
                    <Input
                      {...field}
                      required
                      id="faviconUrl"
                      placeholder="https://www.example.com/favicon.png"
                      className="rounded-sm"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="color"
                render={({ field }) => (
                  <FormItem className="grid space-y-2">
                    <FormLabel htmlFor="color">{t('Primary Color')}</FormLabel>
                    <div className="flex flex-row gap-2 items-center">
                      <ColorPicker
                        value={field.value as string}
                        onChange={(color) => field.onChange(color)}
                        className="flex flex-row gap-2 items-center"
                      ></ColorPicker>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>

            {form?.formState?.errors?.root?.serverError && (
              <FormMessage>
                {form.formState.errors.root.serverError.message}
              </FormMessage>
            )}
            <div className="flex gap-2 justify-end mt-4">
              <Button
                type="submit"
                loading={isPending}
                disabled={isPending || !form.formState.isValid}
              >
                {t('Save')}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </>
  );
};
