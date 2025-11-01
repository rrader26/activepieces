import axios, { AxiosInstance } from 'axios';
import { Flow, FlowExecution, Piece } from '../types/activepieces';
import { logger } from '../utils/logger';

export interface ActivepiecesConfig {
  baseUrl: string;
  apiKey?: string;
  timeout?: number;
}

export class ActivepiecesAdapter {
  private client: AxiosInstance;
  private baseUrl: string;

  constructor(config: ActivepiecesConfig) {
    this.baseUrl = config.baseUrl;
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey && { 'Authorization': `Bearer ${config.apiKey}` })
      }
    });

    // Add request/response interceptors for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`Activepieces API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('Activepieces API Request Error:', error);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`Activepieces API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        logger.error('Activepieces API Response Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  // Flow Management
  async createFlow(flowData: Partial<Flow>): Promise<Flow> {
    try {
      const response = await this.client.post('/api/v1/flows', flowData);
      return response.data;
    } catch (error) {
      logger.error('Failed to create flow in Activepieces:', error);
      throw new Error('Failed to create flow in Activepieces');
    }
  }

  async getFlow(flowId: string): Promise<Flow> {
    try {
      const response = await this.client.get(`/api/v1/flows/${flowId}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to get flow ${flowId} from Activepieces:`, error);
      throw new Error('Failed to get flow from Activepieces');
    }
  }

  async updateFlow(flowId: string, flowData: Partial<Flow>): Promise<Flow> {
    try {
      const response = await this.client.patch(`/api/v1/flows/${flowId}`, flowData);
      return response.data;
    } catch (error) {
      logger.error(`Failed to update flow ${flowId} in Activepieces:`, error);
      throw new Error('Failed to update flow in Activepieces');
    }
  }

  async deleteFlow(flowId: string): Promise<void> {
    try {
      await this.client.delete(`/api/v1/flows/${flowId}`);
    } catch (error) {
      logger.error(`Failed to delete flow ${flowId} from Activepieces:`, error);
      throw new Error('Failed to delete flow from Activepieces');
    }
  }

  // Flow Execution
  async executeFlow(flowId: string, inputs: any): Promise<FlowExecution> {
    try {
      const response = await this.client.post(`/api/v1/flows/${flowId}/execute`, {
        inputs
      });
      return response.data;
    } catch (error) {
      logger.error(`Failed to execute flow ${flowId} in Activepieces:`, error);
      throw new Error('Failed to execute flow in Activepieces');
    }
  }

  async getExecution(executionId: string): Promise<FlowExecution> {
    try {
      const response = await this.client.get(`/api/v1/executions/${executionId}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to get execution ${executionId} from Activepieces:`, error);
      throw new Error('Failed to get execution from Activepieces');
    }
  }

  // Pieces Management
  async getPieces(): Promise<Piece[]> {
    try {
      const response = await this.client.get('/api/v1/pieces');
      return response.data;
    } catch (error) {
      logger.error('Failed to get pieces from Activepieces:', error);
      throw new Error('Failed to get pieces from Activepieces');
    }
  }

  async getPiece(pieceName: string): Promise<Piece> {
    try {
      const response = await this.client.get(`/api/v1/pieces/${pieceName}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to get piece ${pieceName} from Activepieces:`, error);
      throw new Error('Failed to get piece from Activepieces');
    }
  }

  // User Management (if needed for Activepieces integration)
  async createUser(userData: any): Promise<any> {
    try {
      const response = await this.client.post('/api/v1/users', userData);
      return response.data;
    } catch (error) {
      logger.error('Failed to create user in Activepieces:', error);
      throw new Error('Failed to create user in Activepieces');
    }
  }

  async getUser(userId: string): Promise<any> {
    try {
      const response = await this.client.get(`/api/v1/users/${userId}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to get user ${userId} from Activepieces:`, error);
      throw new Error('Failed to get user from Activepieces');
    }
  }

  // Health Check
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health');
      return response.status === 200;
    } catch (error) {
      logger.error('Activepieces health check failed:', error);
      return false;
    }
  }

  // Test Connection
  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.healthCheck();
      return { success: true, message: 'Connected to Activepieces successfully' };
    } catch (error) {
      return { 
        success: false, 
        message: `Failed to connect to Activepieces: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }
}





