import { api } from '@/lib/api';

export interface AppGenerationRequest {
  prompt: string;
  options?: {
    includeCollections?: boolean;
    includePages?: boolean;
    includeFlows?: boolean;
    model?: string;
    provider?: string;
  };
}

export interface CollectionGenerationRequest {
  description: string;
  context?: {
    existingCollections?: string[];
    relatedCollections?: string[];
  };
  create?: boolean;
  provider?: string;
  model?: string;
}

export interface PageGenerationRequest {
  description: string;
  context?: {
    collections?: string[];
    existingPages?: string[];
    flows?: string[];
  };
  provider?: string;
  model?: string;
}

export interface FlowGenerationRequest {
  description: string;
  context?: {
    collections?: string[];
    pages?: string[];
    existingFlows?: string[];
  };
  provider?: string;
  model?: string;
}

export interface GeneratedCollection {
  collection: any;
  explanation: string;
}

export interface GeneratedPage {
  page: any;
  explanation: string;
}

export interface GeneratedFlow {
  flow: {
    displayName: string;
    trigger: any;
  };
  explanation: string;
}

export interface GeneratedApp {
  collections: GeneratedCollection[];
  pages: GeneratedPage[];
  flows: GeneratedFlow[];
  explanation: string;
}

export const aiAppGeneratorApi = {
  generateApp(request: AppGenerationRequest) {
    return api.post<GeneratedApp>('/v1/ai/generate-app', request);
  },

  generateCollection(request: CollectionGenerationRequest) {
    return api.post<GeneratedCollection>('/v1/ai/generate-collection', request);
  },

  generatePage(request: PageGenerationRequest) {
    return api.post<GeneratedPage>('/v1/ai/generate-page', request);
  },

  generateFlow(request: FlowGenerationRequest) {
    return api.post<GeneratedFlow>('/v1/ai/generate-flow', request);
  },
};


