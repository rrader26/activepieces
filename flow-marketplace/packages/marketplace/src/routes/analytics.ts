import express from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const router = express.Router();
const prisma = new PrismaClient();

// Get marketplace analytics (admin only)
router.get('/marketplace', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const where: any = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    // Get basic stats
    const [
      totalUsers,
      totalFlows,
      totalExecutions,
      totalRevenue,
      totalCreators,
      activeFlows
    ] = await Promise.all([
      prisma.user.count(),
      prisma.flow.count({ where: { status: 'PUBLISHED' } }),
      prisma.flowExecution.count({ where }),
      prisma.purchase.aggregate({
        where: { status: 'COMPLETED', ...where },
        _sum: { amount: true }
      }),
      prisma.user.count({ where: { isCreator: true } }),
      prisma.flow.count({ 
        where: { 
          status: 'PUBLISHED',
          executions: { some: {} }
        } 
      })
    ]);

    // Get revenue breakdown
    const revenueByMonth = await prisma.purchase.groupBy({
      by: ['createdAt'],
      where: { status: 'COMPLETED', ...where },
      _sum: { amount: true },
      _count: { id: true }
    });

    // Get top flows by execution
    const topFlows = await prisma.flow.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true
          }
        },
        _count: {
          select: {
            executions: true,
            purchases: true
          }
        }
      },
      orderBy: { executionCount: 'desc' },
      take: 10
    });

    // Get top creators by earnings
    const topCreators = await prisma.user.findMany({
      where: { isCreator: true },
      include: {
        _count: {
          select: {
            createdFlows: true,
            earnings: true
          }
        },
        earnings: {
          where,
          _sum: { amount: true }
        }
      },
      orderBy: {
        earnings: {
          _sum: { amount: 'desc' }
        }
      },
      take: 10
    });

    res.json({
      overview: {
        totalUsers,
        totalFlows,
        totalExecutions,
        totalRevenue: totalRevenue._sum.amount || 0,
        totalCreators,
        activeFlows
      },
      revenueByMonth,
      topFlows,
      topCreators: topCreators.map(creator => ({
        id: creator.id,
        username: creator.username,
        displayName: creator.displayName,
        totalEarnings: creator.earnings._sum.amount || 0,
        totalFlows: creator._count.createdFlows,
        totalEarningsCount: creator._count.earnings
      })),
      period: {
        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    logger.error('Failed to get marketplace analytics:', error);
    res.status(500).json({ error: 'Failed to get marketplace analytics' });
  }
});

// Get user analytics
router.get('/user', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const where: any = { buyerId: userId };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    // Get user stats
    const [
      totalPurchases,
      totalSpent,
      totalExecutions,
      favoriteCategories
    ] = await Promise.all([
      prisma.purchase.count({ where: { buyerId: userId, status: 'COMPLETED' } }),
      prisma.purchase.aggregate({
        where: { buyerId: userId, status: 'COMPLETED', ...where },
        _sum: { amount: true }
      }),
      prisma.flowExecution.count({ where: { buyerId: userId } }),
      prisma.flow.groupBy({
        by: ['category'],
        where: {
          purchases: { some: { buyerId: userId, status: 'COMPLETED' } }
        },
        _count: { id: true }
      })
    ]);

    // Get recent activity
    const recentActivity = await prisma.flowExecution.findMany({
      where: { buyerId: userId },
      include: {
        flow: {
          select: {
            id: true,
            title: true,
            thumbnailUrl: true,
            creator: {
              select: {
                id: true,
                username: true,
                displayName: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    res.json({
      overview: {
        totalPurchases,
        totalSpent: totalSpent._sum.amount || 0,
        totalExecutions,
        favoriteCategories: favoriteCategories.map(cat => ({
          category: cat.category,
          count: cat._count.id
        }))
      },
      recentActivity,
      period: {
        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    logger.error('Failed to get user analytics:', error);
    res.status(500).json({ error: 'Failed to get user analytics' });
  }
});

// Get creator analytics
router.get('/creator', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const creatorId = req.user?.id;

    if (!creatorId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const where: any = { creatorId };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    // Get creator stats
    const [
      totalFlows,
      publishedFlows,
      totalEarnings,
      totalExecutions,
      totalPurchases
    ] = await Promise.all([
      prisma.flow.count({ where: { creatorId } }),
      prisma.flow.count({ where: { creatorId, status: 'PUBLISHED' } }),
      prisma.creatorEarning.aggregate({
        where,
        _sum: { amount: true }
      }),
      prisma.flowExecution.count({
        where: {
          flow: { creatorId },
          ...where
        }
      }),
      prisma.purchase.count({
        where: {
          flow: { creatorId },
          status: 'COMPLETED',
          ...where
        }
      })
    ]);

    // Get earnings breakdown by flow
    const earningsByFlow = await prisma.flow.findMany({
      where: { creatorId },
      include: {
        _count: {
          select: {
            executions: true,
            purchases: true
          }
        },
        earnings: {
          where,
          _sum: { amount: true }
        }
      },
      orderBy: {
        earnings: {
          _sum: { amount: 'desc' }
        }
      }
    });

    // Get monthly earnings
    const monthlyEarnings = await prisma.creatorEarning.groupBy({
      by: ['createdAt'],
      where,
      _sum: { amount: true },
      _count: { id: true }
    });

    res.json({
      overview: {
        totalFlows,
        publishedFlows,
        totalEarnings: totalEarnings._sum.amount || 0,
        totalExecutions,
        totalPurchases
      },
      earningsByFlow: earningsByFlow.map(flow => ({
        id: flow.id,
        title: flow.title,
        totalEarnings: flow.earnings._sum.amount || 0,
        totalExecutions: flow._count.executions,
        totalPurchases: flow._count.purchases
      })),
      monthlyEarnings,
      period: {
        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    logger.error('Failed to get creator analytics:', error);
    res.status(500).json({ error: 'Failed to get creator analytics' });
  }
});

// Get flow analytics
router.get('/flow/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if user owns this flow
    const flow = await prisma.flow.findFirst({
      where: {
        id,
        creatorId: userId
      }
    });

    if (!flow) {
      return res.status(404).json({ error: 'Flow not found or access denied' });
    }

    const where: any = { flowId: id };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    // Get flow stats
    const [
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      totalPurchases,
      totalRevenue,
      averageExecutionTime
    ] = await Promise.all([
      prisma.flowExecution.count({ where }),
      prisma.flowExecution.count({ where: { ...where, status: 'COMPLETED' } }),
      prisma.flowExecution.count({ where: { ...where, status: 'FAILED' } }),
      prisma.purchase.count({ 
        where: { 
          flowId: id, 
          status: 'COMPLETED',
          ...where 
        } 
      }),
      prisma.purchase.aggregate({
        where: { 
          flowId: id, 
          status: 'COMPLETED',
          ...where 
        },
        _sum: { amount: true }
      }),
      prisma.flowExecution.aggregate({
        where: { ...where, status: 'COMPLETED' },
        _avg: { executionTimeMs: true }
      })
    ]);

    // Get execution trends
    const executionTrends = await prisma.flowExecution.groupBy({
      by: ['createdAt'],
      where,
      _count: { id: true }
    });

    // Get recent executions
    const recentExecutions = await prisma.flowExecution.findMany({
      where,
      include: {
        buyer: {
          select: {
            id: true,
            username: true,
            displayName: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    res.json({
      overview: {
        totalExecutions,
        successfulExecutions,
        failedExecutions,
        successRate: totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0,
        totalPurchases,
        totalRevenue: totalRevenue._sum.amount || 0,
        averageExecutionTime: averageExecutionTime._avg.executionTimeMs || 0
      },
      executionTrends,
      recentExecutions,
      period: {
        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    logger.error('Failed to get flow analytics:', error);
    res.status(500).json({ error: 'Failed to get flow analytics' });
  }
});

// Get system health metrics
router.get('/health', async (req, res) => {
  try {
    // Get system metrics
    const [
      activeUsers,
      activeFlows,
      pendingExecutions,
      failedExecutions,
      systemUptime
    ] = await Promise.all([
      prisma.user.count({
        where: {
          executions: {
            some: {
              createdAt: {
                gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
              }
            }
          }
        }
      }),
      prisma.flow.count({
        where: {
          status: 'PUBLISHED',
          executions: {
            some: {
              createdAt: {
                gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
              }
            }
          }
        }
      }),
      prisma.flowExecution.count({
        where: { status: 'PENDING' }
      }),
      prisma.flowExecution.count({
        where: {
          status: 'FAILED',
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
          }
        }
      }),
      process.uptime()
    ]);

    res.json({
      system: {
        activeUsers,
        activeFlows,
        pendingExecutions,
        failedExecutions,
        systemUptime: Math.floor(systemUptime)
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Failed to get system health metrics:', error);
    res.status(500).json({ error: 'Failed to get system health metrics' });
  }
});

export default router;




