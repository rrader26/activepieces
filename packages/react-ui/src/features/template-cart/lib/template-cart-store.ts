import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CustomFlowTemplate } from '@/features/custom-flow-templates/lib/custom-flow-template-api';

export interface CartItem {
  templateId: string;
  template: CustomFlowTemplate;
  projectId: string | null; // Will be set during checkout
}

interface TemplateCartState {
  items: CartItem[];
  addItem: (template: CustomFlowTemplate, projectId?: string | null) => void;
  removeItem: (templateId: string) => void;
  clearCart: () => void;
  updateProjectId: (templateId: string, projectId: string) => void;
  getItemCount: () => number;
  getItemsByType: () => {
    free: CartItem[];
    sell: CartItem[];
    rent: CartItem[];
  };
  getTotalPrice: () => number;
  isInCart: (templateId: string) => boolean;
}

export const useTemplateCartStore = create<TemplateCartState>()(
  persist(
    (set, get) => ({
      items: [],
      
      addItem: (template, projectId = null) => {
        const state = get();
        // Check if already in cart
        if (state.items.some(item => item.templateId === template.id)) {
          return;
        }
        
        set({
          items: [...state.items, {
            templateId: template.id,
            template,
            projectId,
          }],
        });
      },
      
      removeItem: (templateId) => {
        set((state) => ({
          items: state.items.filter(item => item.templateId !== templateId),
        }));
      },
      
      clearCart: () => {
        set({ items: [] });
      },
      
      updateProjectId: (templateId, projectId) => {
        set((state) => ({
          items: state.items.map(item =>
            item.templateId === templateId
              ? { ...item, projectId }
              : item
          ),
        }));
      },
      
      getItemCount: () => {
        return get().items.length;
      },
      
      getItemsByType: () => {
        const items = get().items;
        return {
          free: items.filter(item => 
            item.template.monetizationType === 'FREE' || !item.template.monetizationType
          ),
          sell: items.filter(item => item.template.monetizationType === 'SELL'),
          rent: items.filter(item => item.template.monetizationType === 'RENT'),
        };
      },
      
      getTotalPrice: () => {
        const sellItems = get().getItemsByType().sell;
        return sellItems.reduce((total, item) => {
          return total + (item.template.oneTimePurchasePrice || 0);
        }, 0);
      },
      
      isInCart: (templateId) => {
        return get().items.some(item => item.templateId === templateId);
      },
    }),
    {
      name: 'template-cart-storage',
    }
  )
);

