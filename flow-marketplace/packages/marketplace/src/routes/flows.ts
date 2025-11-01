import express from 'express';
import { PrismaClient } from '@prisma/client';
import { ActivepiecesAdapter } from '../adapters/activepieces-adapter';
import { PaymentService } from '../services/payment-service';
import { logger } from '../utils/logger';

const router = express.Router();
const prisma = new PrismaClient();

// Get all flows (marketplace)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, category, search, pricing } = req.query;
    
    const where: any = {
      status: 'PUBLISHED'
    };

    if (category) {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
        { tags: { has: search as string } }
      ];
    }

    if (pricing) {
      where.pricingModel = pricing;
    }

    const flows = await prisma.flow.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            isVerified: true
          }
        },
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
    logger.error('Failed to get flows:', error);
    res.status(500).json({ error: 'Failed to get flows' });
  }
});

// Get flow by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const flow = await prisma.flow.findUnique({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            isVerified: true
          }
        },
        reviews: {
          include: {
            reviewer: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            executions: true,
            reviews: true
          }
        }
      }
    });

    if (!flow) {
      return res.status(404).json({ error: 'Flow not found' });
    }

    res.json(flow);
  } catch (error) {
    logger.error('Failed to get flow:', error);
    res.status(500).json({ error: 'Failed to get flow' });
  }
});

// Execute flow
router.post('/:id/execute', async (req, res) => {
  try {
    const { id } = req.params;
    const { inputs } = req.body;
    const buyerId = req.user?.id; // Assuming auth middleware sets req.user

    if (!buyerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const flow = await prisma.flow.findUnique({
      where: { id },
      include: { creator: true }
    });

    if (!flow) {
      return res.status(404).json({ error: 'Flow not found' });
    }

    if (flow.status !== 'PUBLISHED') {
      return res.status(400).json({ error: 'Flow is not available' });
    }

    // Check if payment is required
    if (flow.pricingModel !== 'FREE' && flow.price) {
      // Create payment intent
      const paymentService = new PaymentService(prisma, {
        stripeSecretKey: process.env.STRIPE_SECRET_KEY!,
        platformFeePercentage: Number(process.env.PLATFORM_FEE_PERCENTAGE || 10),
        minimumPayoutAmount: Number(process.env.MINIMUM_PAYOUT_AMOUNT || 50)
      });

      const { clientSecret, paymentIntentId } = await paymentService.createPaymentIntent(
        flow.id,
        buyerId,
        Number(flow.price)
      );

      return res.json({
        requiresPayment: true,
        clientSecret,
        paymentIntentId,
        amount: flow.price
      });
    }

    // Execute flow directly (free flow)
    const activepiecesAdapter = new ActivepiecesAdapter({
      baseUrl: process.env.ACTIVEPIECES_API_URL!,
      apiKey: process.env.ACTIVEPIECES_API_KEY
    });

    const execution = await activepiecesAdapter.executeFlow(flow.activepiecesFlowId, inputs);

    // Track execution
    await prisma.flowExecution.create({
      data: {
        flowId: flow.id,
        buyerId,
        activepiecesExecutionId: execution.id,
        inputs,
        status: 'COMPLETED',
        completedAt: new Date()
      }
    });

    // Update execution count
    await prisma.flow.update({
      where: { id: flow.id },
      data: { executionCount: { increment: 1 } }
    });

    res.json({
      executionId: execution.id,
      status: execution.status,
      outputs: execution.outputs
    });
  } catch (error) {
    logger.error('Failed to execute flow:', error);
    res.status(500).json({ error: 'Failed to execute flow' });
  }
});

// Publish flow
router.post('/:id/publish', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, pricingModel, price, tags } = req.body;
    const creatorId = req.user?.id;

    if (!creatorId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const flow = await prisma.flow.findUnique({
      where: { id, creatorId }
    });

    if (!flow) {
      return res.status(404).json({ error: 'Flow not found' });
    }

    const updatedFlow = await prisma.flow.update({
      where: { id },
      data: {
        title,
        description,
        category,
        pricingModel,
        price: price ? Number(price) : null,
        tags: tags || [],
        status: 'PUBLISHED'
      }
    });

    res.json(updatedFlow);
  } catch (error) {
    logger.error('Failed to publish flow:', error);
    res.status(500).json({ error: 'Failed to publish flow' });
  }
});

export default router;





