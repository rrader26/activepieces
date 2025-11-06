import { api } from '@/lib/api'

export interface TemplatePurchase {
  purchaseId: string
  templateId: string
  templateName: string
  templateDescription: string
  monetizationType: 'FREE' | 'RENT' | 'SELL'
  purchasePrice: number | null
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  purchasedAt: string
  expiresAt: string | null
}

export interface ReinstallTemplateRequest {
  projectId: string
}

export interface ReinstallTemplateResponse {
  flowId: string
}

export const templatePurchaseApi = {
  /**
   * Get purchase history for the current user
   */
  async getPurchaseHistory(): Promise<TemplatePurchase[]> {
    return await api.get<TemplatePurchase[]>('/v1/custom-flow-templates/purchases')
  },

  /**
   * Re-install a purchased template into a project
   */
  async reinstallTemplate(
    purchaseId: string,
    request: ReinstallTemplateRequest,
  ): Promise<ReinstallTemplateResponse> {
    return await api.post<ReinstallTemplateResponse>(
      `/v1/custom-flow-templates/purchases/${purchaseId}/reinstall`,
      request,
    )
  },

  /**
   * Sync purchase status from Stripe checkout session (fallback if webhook fails)
   */
  async syncPurchaseFromCheckout(sessionId: string): Promise<{
    success: boolean;
    purchasesUpdated: number;
    flowsCreated: number;
  }> {
    return await api.post<{
      success: boolean;
      purchasesUpdated: number;
      flowsCreated: number;
    }>('/v1/custom-flow-templates/purchases/sync-checkout', {
      sessionId,
    })
  },
}

