import { api } from '@/lib/api';

export interface CustomBranding {
  id: string;
  platformId: string;
  platformName: string;
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  logoUrl?: string;
  logoIconUrl?: string;
  faviconUrl?: string;
  backgroundImageUrl?: string;
  customCss?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPassword?: string;
  smtpSenderEmail?: string;
  smtpSenderName?: string;
  smtpUseSSL?: boolean;
  smtpUseTLS?: boolean;
  customDomain?: string;
  customDomainVerified?: boolean;
  showPoweredBy?: boolean;
  privacyPolicyUrl?: string;
  termsOfServiceUrl?: string;
  supportEmail?: string;
  supportUrl?: string;
  isActive: boolean;
  created: string;
  updated: string;
}

export interface CreateCustomBrandingRequest {
  platformName: string;
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  logoUrl?: string;
  logoIconUrl?: string;
  faviconUrl?: string;
  backgroundImageUrl?: string;
  customCss?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPassword?: string;
  smtpSenderEmail?: string;
  smtpSenderName?: string;
  smtpUseSSL?: boolean;
  smtpUseTLS?: boolean;
  customDomain?: string;
  customDomainVerified?: boolean;
  showPoweredBy?: boolean;
  privacyPolicyUrl?: string;
  termsOfServiceUrl?: string;
  supportEmail?: string;
  supportUrl?: string;
}

export interface UpdateCustomBrandingRequest {
  platformName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  logoUrl?: string;
  logoIconUrl?: string;
  faviconUrl?: string;
  backgroundImageUrl?: string;
  customCss?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPassword?: string;
  smtpSenderEmail?: string;
  smtpSenderName?: string;
  smtpUseSSL?: boolean;
  smtpUseTLS?: boolean;
  customDomain?: string;
  customDomainVerified?: boolean;
  showPoweredBy?: boolean;
  privacyPolicyUrl?: string;
  termsOfServiceUrl?: string;
  supportEmail?: string;
  supportUrl?: string;
}

export interface ValidateSmtpRequest {
  host: string;
  port: number;
  user: string;
  password: string;
  senderEmail: string;
  senderName?: string;
  useSSL?: boolean;
  useTLS?: boolean;
}

export interface ValidateDomainRequest {
  domain: string;
}

export interface ValidateSmtpResponse {
  valid: boolean;
  message?: string;
}

export interface ValidateDomainResponse {
  valid: boolean;
  message?: string;
}

export const customBrandingApi = {
  get(): Promise<CustomBranding | null> {
    return api.get<CustomBranding | null>('/v1/custom-branding');
  },
  create(request: CreateCustomBrandingRequest): Promise<CustomBranding> {
    return api.post<CustomBranding>('/v1/custom-branding', request);
  },
  update(request: UpdateCustomBrandingRequest): Promise<CustomBranding> {
    return api.patch<CustomBranding>('/v1/custom-branding', request);
  },
  delete(): Promise<void> {
    return api.delete<void>('/v1/custom-branding');
  },
  toggleStatus(): Promise<CustomBranding> {
    return api.patch<CustomBranding>('/v1/custom-branding/toggle');
  },
  validateSmtp(request: ValidateSmtpRequest): Promise<ValidateSmtpResponse> {
    return api.post<ValidateSmtpResponse>('/v1/custom-branding/validate-smtp', request);
  },
  validateDomain(request: ValidateDomainRequest): Promise<ValidateDomainResponse> {
    return api.post<ValidateDomainResponse>('/v1/custom-branding/validate-domain', request);
  },
};

