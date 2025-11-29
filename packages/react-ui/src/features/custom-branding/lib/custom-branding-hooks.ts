import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customBrandingApi, CreateCustomBrandingRequest, UpdateCustomBrandingRequest, ValidateSmtpRequest, ValidateDomainRequest } from './custom-branding-api';
import { toast } from '@/components/ui/use-toast';
import { t } from 'i18next';
import { authenticationSession } from '@/lib/authentication-session';
import { api } from '@/lib/api';

export const customBrandingHooks = {
  queryKey: ['custom-branding'],
  useGet: () => {
    const isLoggedIn = authenticationSession.isLoggedIn();
    return useQuery({
      queryKey: customBrandingHooks.queryKey,
      queryFn: async () => {
        // Only fetch if user is authenticated
        if (!isLoggedIn) {
          return null;
        }
        try {
          return await customBrandingApi.get();
        } catch (error) {
          // Handle 403/401 errors gracefully - return null instead of throwing
          if (api.isError(error)) {
            const status = error.response?.status;
            if (status === 403 || status === 401) {
              return null;
            }
          }
          throw error;
        }
      },
      enabled: isLoggedIn, // Only run query when authenticated
      staleTime: 30 * 1000, // 30 seconds
      retry: (failureCount, error) => {
        // Don't retry on 403/401 errors
        if (api.isError(error)) {
          const status = error.response?.status;
          if (status === 403 || status === 401) {
            return false;
          }
        }
        return failureCount < 3;
      },
    });
  },
  useCreate: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (request: CreateCustomBrandingRequest) =>
        customBrandingApi.create(request),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: customBrandingHooks.queryKey });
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
        queryClient.invalidateQueries({ queryKey: customBrandingHooks.queryKey });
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
        queryClient.invalidateQueries({ queryKey: customBrandingHooks.queryKey });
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
        queryClient.invalidateQueries({ queryKey: customBrandingHooks.queryKey });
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
      mutationFn: (request: ValidateSmtpRequest) => customBrandingApi.validateSmtp(request),
      onSuccess: (data) => {
        if (data.valid) {
          toast({
            title: t('Success'),
            description: t('SMTP configuration is valid.'),
          });
        } else {
          toast({
            title: t('Validation Failed'),
            description: data.message || t('SMTP configuration is invalid.'),
            variant: 'destructive',
          });
        }
      },
      onError: (error: any) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: error?.response?.data?.message || t('Failed to validate SMTP configuration.'),
          variant: 'destructive',
        });
      },
    });
  },
  useValidateDomain: () => {
    return useMutation({
      mutationFn: (request: ValidateDomainRequest) => customBrandingApi.validateDomain(request),
      onSuccess: (data) => {
        if (data.valid) {
          toast({
            title: t('Success'),
            description: t('Domain is valid.'),
          });
        } else {
          toast({
            title: t('Validation Failed'),
            description: data.message || t('Domain is invalid.'),
            variant: 'destructive',
          });
        }
      },
      onError: (error: any) => {
        console.error(error);
        toast({
          title: t('Error'),
          description: error?.response?.data?.message || t('Failed to validate domain.'),
          variant: 'destructive',
        });
      },
    });
  },
};

