import axios, { AxiosInstance } from 'axios';
import { logger } from '../utils/logger';

/**
 * Activepieces Compatibility Layer
 * 
 * This layer handles API versioning and compatibility between different
 * Activepieces versions to ensure our marketplace continues working
 * through Activepieces upgrades.
 */

export interface ActivepiecesVersion {
  version: string;
  apiVersion: string;
  features: string[];
  deprecated: string[];
}

export interface CompatibilityConfig {
  baseUrl: string;
  apiKey?: string;
  version?: string;
  fallbackVersion?: string;
}

export class ActivepiecesCompatibility {
  private client: AxiosInstance;
  private version: ActivepiecesVersion | null = null;
  private config: CompatibilityConfig;

  constructor(config: CompatibilityConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl,
      headers: {
        'Authorization': config.apiKey ? `Bearer ${config.apiKey}` : undefined,
        'Content-Type': 'application/json',
        'User-Agent': 'Flow-Marketplace/1.0.0'
      },
      timeout: 30000
    });

    // Add request/response interceptors for compatibility
    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to handle version-specific API calls
    this.client.interceptors.request.use(
      (config) => {
        // Add version-specific headers
        if (this.version) {
          config.headers['X-API-Version'] = this.version.apiVersion;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle version-specific responses
    this.client.interceptors.response.use(
      (response) => {
        // Handle version-specific response formats
        return this.normalizeResponse(response);
      },
      (error) => {
        // Handle version-specific errors
        return this.handleCompatibilityError(error);
      }
    );
  }

  private normalizeResponse(response: any) {
    // Normalize response format across different Activepieces versions
    const data = response.data;
    
    // Handle different response structures
    if (data && typeof data === 'object') {
      // Normalize flow execution responses
      if (data.id && data.status) {
        return {
          ...response,
          data: {
            id: data.id,
            status: data.status,
            outputs: data.outputs || data.result || data.data,
            createdAt: data.createdAt || data.created_at || data.timestamp,
            completedAt: data.completedAt || data.completed_at || data.finished_at
          }
        };
      }
      
      // Normalize flow responses
      if (data.flowId || data.flow_id) {
        return {
          ...response,
          data: {
            id: data.flowId || data.flow_id,
            title: data.title || data.name,
            description: data.description,
            status: data.status,
            version: data.version || data.flowVersion || 1,
            createdAt: data.createdAt || data.created_at,
            updatedAt: data.updatedAt || data.updated_at
          }
        };
      }
    }
    
    return response;
  }

  private handleCompatibilityError(error: any) {
    // Handle version-specific errors and provide fallbacks
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      
      // Handle API version errors
      if (status === 400 && data?.message?.includes('version')) {
        logger.warn('API version mismatch, attempting fallback');
        return this.attemptFallback(error.config);
      }
      
      // Handle deprecated endpoint errors
      if (status === 404 && data?.message?.includes('deprecated')) {
        logger.warn('Deprecated endpoint used, attempting alternative');
        return this.attemptAlternativeEndpoint(error.config);
      }
    }
    
    return Promise.reject(error);
  }

  private async attemptFallback(config: any) {
    // Try with fallback version
    if (this.config.fallbackVersion) {
      const fallbackConfig = {
        ...config,
        headers: {
          ...config.headers,
          'X-API-Version': this.config.fallbackVersion
        }
      };
      
      try {
        return await this.client.request(fallbackConfig);
      } catch (fallbackError) {
        logger.error('Fallback version also failed:', fallbackError);
        throw fallbackError;
      }
    }
    
    throw new Error('No fallback version available');
  }

  private async attemptAlternativeEndpoint(config: any) {
    // Map deprecated endpoints to new ones
    const endpointMap: Record<string, string> = {
      '/api/v1/flows': '/api/v1/flows',
      '/api/v1/executions': '/api/v1/flow-runs',
      '/api/v1/pieces': '/api/v1/pieces'
    };
    
    const originalUrl = config.url;
    const newEndpoint = endpointMap[originalUrl];
    
    if (newEndpoint && newEndpoint !== originalUrl) {
      logger.info(`Attempting alternative endpoint: ${originalUrl} -> ${newEndpoint}`);
      
      try {
        const newConfig = {
          ...config,
          url: newEndpoint
        };
        return await this.client.request(newConfig);
      } catch (altError) {
        logger.error('Alternative endpoint also failed:', altError);
        throw altError;
      }
    }
    
    throw new Error('No alternative endpoint available');
  }

  /**
   * Detect Activepieces version and capabilities
   */
  async detectVersion(): Promise<ActivepiecesVersion> {
    try {
      // Try to get version from health endpoint
      const healthResponse = await this.client.get('/api/v1/health');
      const healthData = healthResponse.data;
      
      // Try to get version from info endpoint
      let versionInfo;
      try {
        const infoResponse = await this.client.get('/api/v1/info');
        versionInfo = infoResponse.data;
      } catch (infoError) {
        logger.warn('Info endpoint not available, using health data');
        versionInfo = healthData;
      }
      
      const version: ActivepiecesVersion = {
        version: versionInfo.version || versionInfo.appVersion || 'unknown',
        apiVersion: versionInfo.apiVersion || 'v1',
        features: versionInfo.features || [],
        deprecated: versionInfo.deprecated || []
      };
      
      this.version = version;
      logger.info(`Detected Activepieces version: ${version.version} (API: ${version.apiVersion})`);
      
      return version;
    } catch (error) {
      logger.error('Failed to detect Activepieces version:', error);
      
      // Return default version
      const defaultVersion: ActivepiecesVersion = {
        version: 'unknown',
        apiVersion: 'v1',
        features: [],
        deprecated: []
      };
      
      this.version = defaultVersion;
      return defaultVersion;
    }
  }

  /**
   * Execute flow with version compatibility
   */
  async executeFlow(flowId: string, inputs: any = {}): Promise<any> {
    const version = await this.detectVersion();
    
    // Use appropriate API endpoint based on version
    let endpoint = '/api/v1/flow-runs';
    let payload: any = {
      flowId,
      inputs
    };
    
    // Handle different API versions
    if (version.apiVersion === 'v1') {
      endpoint = '/api/v1/flow-runs';
    } else if (version.apiVersion === 'v2') {
      endpoint = '/api/v2/executions';
      payload = {
        flowId,
        data: inputs
      };
    }
    
    try {
      const response = await this.client.post(endpoint, payload);
      return response.data;
    } catch (error) {
      logger.error('Flow execution failed:', error);
      throw error;
    }
  }

  /**
   * Get flow with version compatibility
   */
  async getFlow(flowId: string): Promise<any> {
    const version = await this.detectVersion();
    
    // Use appropriate API endpoint based on version
    let endpoint = `/api/v1/flows/${flowId}`;
    
    if (version.apiVersion === 'v2') {
      endpoint = `/api/v2/flows/${flowId}`;
    }
    
    try {
      const response = await this.client.get(endpoint);
      return response.data;
    } catch (error) {
      logger.error('Failed to get flow:', error);
      throw error;
    }
  }

  /**
   * Get flow execution status with version compatibility
   */
  async getFlowExecution(executionId: string): Promise<any> {
    const version = await this.detectVersion();
    
    // Use appropriate API endpoint based on version
    let endpoint = `/api/v1/flow-runs/${executionId}`;
    
    if (version.apiVersion === 'v2') {
      endpoint = `/api/v2/executions/${executionId}`;
    }
    
    try {
      const response = await this.client.get(endpoint);
      return response.data;
    } catch (error) {
      logger.error('Failed to get flow execution:', error);
      throw error;
    }
  }

  /**
   * Check if a feature is supported in the current version
   */
  isFeatureSupported(feature: string): boolean {
    if (!this.version) {
      return false;
    }
    
    return this.version.features.includes(feature);
  }

  /**
   * Check if an API endpoint is deprecated
   */
  isDeprecated(endpoint: string): boolean {
    if (!this.version) {
      return false;
    }
    
    return this.version.deprecated.some(dep => endpoint.includes(dep));
  }

  /**
   * Get compatibility report
   */
  async getCompatibilityReport(): Promise<any> {
    const version = await this.detectVersion();
    
    return {
      version: version.version,
      apiVersion: version.apiVersion,
      features: version.features,
      deprecated: version.deprecated,
      supportedEndpoints: [
        '/api/v1/flows',
        '/api/v1/flow-runs',
        '/api/v1/pieces',
        '/api/v1/health'
      ],
      compatibility: {
        flows: this.isFeatureSupported('flows'),
        executions: this.isFeatureSupported('executions'),
        pieces: this.isFeatureSupported('pieces'),
        webhooks: this.isFeatureSupported('webhooks')
      }
    };
  }
}

export default ActivepiecesCompatibility;




