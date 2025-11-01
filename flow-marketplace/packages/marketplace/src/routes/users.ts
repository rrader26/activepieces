import express from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { logger } from '../utils/logger';

const router = express.Router();
const prisma = new PrismaClient();

// Validation schemas
const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional()
});

// Get user profile
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        isCreator: true,
        isVerified: true,
        createdAt: true,
        _count: {
          select: {
            createdFlows: true,
            purchases: true,
            executions: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    logger.error('Failed to get user profile:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

// Update user profile
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = updateProfileSchema.parse(req.body);
    const userId = req.user?.id; // Assuming auth middleware sets req.user

    if (userId !== id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: validatedData,
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        isCreator: true,
        isVerified: true,
        updatedAt: true
      }
    });

    res.json(updatedUser);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors
      });
    }

    logger.error('Failed to update user profile:', error);
    res.status(500).json({ error: 'Failed to update user profile' });
  }
});

// Get user's flows
router.get('/:id/flows', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20, status } = req.query;

    const where: any = { creatorId: id };
    if (status) {
      where.status = status;
    }

    const flows = await prisma.flow.findMany({
      where,
      include: {
        _count: {
          select: {
            executions: true,
            reviews: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    });

    const total = await prisma.flow.count({ where });

    res.json({
      flows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Failed to get user flows:', error);
    res.status(500).json({ error: 'Failed to get user flows' });
  }
});

// Get user's purchases
router.get('/:id/purchases', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const userId = req.user?.id;

    if (userId !== id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const purchases = await prisma.purchase.findMany({
      where: { buyerId: id },
      include: {
        flow: {
          select: {
            id: true,
            title: true,
            description: true,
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
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    });

    const total = await prisma.purchase.count({ where: { buyerId: id } });

    res.json({
      purchases,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Failed to get user purchases:', error);
    res.status(500).json({ error: 'Failed to get user purchases' });
  }
});

// Get user's earnings (for creators)
router.get('/:id/earnings', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    const userId = req.user?.id;

    if (userId !== id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const where: any = { creatorId: id };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    const earnings = await prisma.creatorEarning.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    });

    const total = await prisma.creatorEarning.count({ where });

    // Calculate total earnings
    const totalEarnings = await prisma.creatorEarning.aggregate({
      where: { creatorId: id },
      _sum: { amount: true }
    });

    res.json({
      earnings,
      totalEarnings: totalEarnings._sum.amount || 0,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Failed to get user earnings:', error);
    res.status(500).json({ error: 'Failed to get user earnings' });
  }
});

// Become a creator
router.post('/:id/become-creator', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (userId !== id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isCreator: true },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        isCreator: true,
        isVerified: true
      }
    });

    res.json({
      user: updatedUser,
      message: 'Successfully became a creator'
    });
  } catch (error) {
    logger.error('Failed to become creator:', error);
    res.status(500).json({ error: 'Failed to become creator' });
  }
});

export default router;




