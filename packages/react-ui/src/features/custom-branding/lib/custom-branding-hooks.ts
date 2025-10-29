import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customBrandingApi, CreateCustomBrandingRequest, UpdateCustomBrandingRequest, ValidateSmtpRequest, ValidateDomainRequest } from './custom-branding-api';
import { toast } from '@/components/ui/use-toast';
import { t } from 'i18next';

export const customBrandingHooks = {
  useGet: () => {
    return useQuery({
      queryKey: ['custom-branding'],
      queryFn: () => customBrandingApi.get(),
    });
  },
  useCreate: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (request: CreateCustomBrandingRequest) =>
        customBrandingApi.create(request),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['custom-branding'] });
        toast({
          title: t('Success'),
          description: t('Branding created successfully.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to create branding.'),
          variant: 'destructive',
        });
      },
    });
  },
  useUpdate: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (request: UpdateCustomBrandingRequest) =>
        customBrandingApi.update(request),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['custom-branding'] });
        toast({
          title: t('Success'),
          description: t('Branding updated successfully.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to update branding.'),
          variant: 'destructive',
        });
      },
    });
  },
  useDelete: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: () => customBrandingApi.delete(),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['custom-branding'] });
        toast({
          title: t('Success'),
          description: t('Branding deleted successfully.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to delete branding.'),
          variant: 'destructive',
        });
      },
    });
  },
  useToggleStatus: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: () => customBrandingApi.toggleStatus(),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['custom-branding'] });
        toast({
          title: t('Success'),
          description: t('Branding status updated.'),
        });
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to update branding status.'),
          variant: 'destructive',
        });
      },
    });
  },
  useValidateSmtp: () => {
    return useMutation({
      mutationFn: (request: ValidateSmtpRequest) =>
        customBrandingApi.validateSmtp(request),
      onSuccess: (data) => {
        if (data.valid) {
          toast({
            title: t('Success'),
            description: t('SMTP configuration is valid.'),
          });
        } else {
          toast({
            title: t('Error'),
            description: data.message || t('SMTP configuration is invalid.'),
            variant: 'destructive',
          });
        }
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to validate SMTP configuration.'),
          variant: 'destructive',
        });
      },
    });
  },
  useValidateDomain: () => {
    return useMutation({
      mutationFn: (request: ValidateDomainRequest) =>
        customBrandingApi.validateDomain(request),
      onSuccess: (data) => {
        if (data.valid) {
          toast({
            title: t('Success'),
            description: t('Domain format is valid.'),
          });
        } else {
          toast({
            title: t('Error'),
            description: data.message || t('Domain format is invalid.'),
            variant: 'destructive',
          });
        }
      },
      onError: (error) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: t('Failed to validate domain.'),
          variant: 'destructive',
        });
      },
    });
  },
};
