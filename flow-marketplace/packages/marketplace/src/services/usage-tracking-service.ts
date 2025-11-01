import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

export interface UsageTrackingConfig {
  trackingEnabled: boolean;
  retentionDays: number;
  batchSize: number;
}

export class UsageTrackingService {
  private prisma: PrismaClient;
  private config: UsageTrackingConfig;

  constructor(prisma: PrismaClient, config: UsageTrackingConfig = {
    trackingEnabled: true,
    retentionDays: 90,
    batchSize: 1000
  }) {
    this.prisma = prisma;
    this.config = config;
  }

  /**
   * Track flow execution
   */
  async trackExecution(
    flowId: string,
    buyerId: string,
    executionId: string,
    inputs: any,
    outputs: any,
    executionTimeMs: number,
    status: 'COMPLETED' | 'FAILED' | 'CANCELLED',
    errorMessage?: string
  ) {
    try {
      if (!this.config.trackingEnabled) {
        return;
      }

      const execution = await this.prisma.flowExecution.create({
        data: {
          flowId,
          buyerId,
          activepiecesExecutionId: executionId,
          inputs,
          outputs,
          executionTimeMs,
          status,
          errorMessage,
          completedAt: status === 'COMPLETED' ? new Date() : null
        }
      });

      // Update flow execution count
      await this.prisma.flow.update({
        where: { id: flowId },
        data: { executionCount: { increment: 1 } }
      });

      logger.info(`Execution tracked: ${execution.id}`);
      return execution;
    } catch (error) {
      logger.error('Failed to track execution:', error);
      throw error;
    }
  }

  /**
   * Track user activity
   */
  async trackUserActivity(
    userId: string,
    activity: string,
    metadata: any = {}
  ) {
    try {
      if (!this.config.trackingEnabled) {
        return;
      }

      // This would typically go to a separate activity log table
      // For now, we'll log it
      logger.info(`User activity: ${userId} - ${activity}`, metadata);
    } catch (error) {
      logger.error('Failed to track user activity:', error);
    }
  }

  /**
   * Get usage statistics for a user
   */
  async getUserUsageStats(userId: string, startDate?: Date, endDate?: Date) {
    try {
      const where: any = { buyerId: userId };
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = startDate;
        if (endDate) where.createdAt.lte = endDate;
      }

      const [
        totalExecutions,
        successfulExecutions,
        failedExecutions,
        totalExecutionTime,
        averageExecutionTime
      ] = await Promise.all([
        this.prisma.flowExecution.count({ where }),
        this.prisma.flowExecution.count({ 
          where: { ...where, status: 'COMPLETED' } 
        }),
        this.prisma.flowExecution.count({ 
          where: { ...where, status: 'FAILED' } 
        }),
        this.prisma.flowExecution.aggregate({
          where: { ...where, status: 'COMPLETED' },
          _sum: { executionTimeMs: true }
        }),
        this.prisma.flowExecution.aggregate({
          where: { ...where, status: 'COMPLETED' },
          _avg: { executionTimeMs: true }
        })
      ]);

      return {
        totalExecutions,
        successfulExecutions,
        failedExecutions,
        successRate: totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0,
        totalExecutionTime: totalExecutionTime._sum.executionTimeMs || 0,
        averageExecutionTime: averageExecutionTime._avg.executionTimeMs || 0
      };
    } catch (error) {
      logger.error('Failed to get user usage stats:', error);
      throw error;
    }
  }

  /**
   * Get usage statistics for a flow
   */
  async getFlowUsageStats(flowId: string, startDate?: Date, endDate?: Date) {
    try {
      const where: any = { flowId };
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = startDate;
        if (endDate) where.createdAt.lte = endDate;
      }

      const [
        totalExecutions,
        successfulExecutions,
        failedExecutions,
        uniqueUsers,
        totalExecutionTime,
        averageExecutionTime
      ] = await Promise.all([
        this.prisma.flowExecution.count({ where }),
        this.prisma.flowExecution.count({ 
          where: { ...where, status: 'COMPLETED' } 
        }),
        this.prisma.flowExecution.count({ 
          where: { ...where, status: 'FAILED' } 
        }),
        this.prisma.flowExecution.groupBy({
          by: ['buyerId'],
          where
        }).then(groups => groups.length),
        this.prisma.flowExecution.aggregate({
          where: { ...where, status: 'COMPLETED' },
          _sum: { executionTimeMs: true }
        }),
        this.prisma.flowExecution.aggregate({
          where: { ...where, status: 'COMPLETED' },
          _avg: { executionTimeMs: true }
        })
      ]);

      return {
        totalExecutions,
        successfulExecutions,
        failedExecutions,
        successRate: totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0,
        uniqueUsers,
        totalExecutionTime: totalExecutionTime._sum.executionTimeMs || 0,
        averageExecutionTime: averageExecutionTime._avg.executionTimeMs || 0
      };
    } catch (error) {
      logger.error('Failed to get flow usage stats:', error);
      throw error;
    }
  }

  /**
   * Get usage trends over time
   */
  async getUsageTrends(startDate: Date, endDate: Date, groupBy: 'day' | 'week' | 'month' = 'day') {
    try {
      const executions = await this.prisma.flowExecution.findMany({
        where: {
          createdAt: {
            gte: startDate,
            lte: endDate
          }
        },
        select: {
          createdAt: true,
          status: true,
          executionTimeMs: true
        }
      });

      // Group by time period
      const trends: Record<string, any> = {};
      
      executions.forEach(execution => {
        let key: string;
        const date = new Date(execution.createdAt);
        
        switch (groupBy) {
          case 'day':
            key = date.toISOString().split('T')[0];
            break;
          case 'week':
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            key = weekStart.toISOString().split('T')[0];
            break;
          case 'month':
            key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            break;
          default:
            key = date.toISOString().split('T')[0];
        }

        if (!trends[key]) {
          trends[key] = {
            date: key,
            totalExecutions: 0,
            successfulExecutions: 0,
            failedExecutions: 0,
            totalExecutionTime: 0
          };
        }

        trends[key].totalExecutions++;
        if (execution.status === 'COMPLETED') {
          trends[key].successfulExecutions++;
        } else if (execution.status === 'FAILED') {
          trends[key].failedExecutions++;
        }
        trends[key].totalExecutionTime += execution.executionTimeMs || 0;
      });

      return Object.values(trends).sort((a: any, b: any) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    } catch (error) {
      logger.error('Failed to get usage trends:', error);
      throw error;
    }
  }

  /**
   * Clean up old usage data
   */
  async cleanupOldData() {
    try {
      if (!this.config.trackingEnabled) {
        return;
      }

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

      const deletedCount = await this.prisma.flowExecution.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate
          }
        }
      });

      logger.info(`Cleaned up ${deletedCount.count} old execution records`);
      return deletedCount.count;
    } catch (error) {
      logger.error('Failed to cleanup old data:', error);
      throw error;
    }
  }

  /**
   * Get system usage metrics
   */
  async getSystemUsageMetrics() {
    try {
      const now = new Date();
      const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [
        executionsLast24h,
        executionsLast7d,
        activeUsers,
        activeFlows,
        averageResponseTime
      ] = await Promise.all([
        this.prisma.flowExecution.count({
          where: { createdAt: { gte: last24Hours } }
        }),
        this.prisma.flowExecution.count({
          where: { createdAt: { gte: last7Days } }
        }),
        this.prisma.user.count({
          where: {
            executions: {
              some: {
                createdAt: { gte: last24Hours }
              }
            }
          }
        }),
        this.prisma.flow.count({
          where: {
            status: 'PUBLISHED',
            executions: {
              some: {
                createdAt: { gte: last24Hours }
              }
            }
          }
        }),
        this.prisma.flowExecution.aggregate({
          where: {
            status: 'COMPLETED',
            createdAt: { gte: last24Hours }
          },
          _avg: { executionTimeMs: true }
        })
      ]);

      return {
        executionsLast24h,
        executionsLast7d,
        activeUsers,
        activeFlows,
        averageResponseTime: averageResponseTime._avg.executionTimeMs || 0,
        timestamp: now.toISOString()
      };
    } catch (error) {
      logger.error('Failed to get system usage metrics:', error);
      throw error;
    }
  }
}

export default UsageTrackingService;




