import express from 'express';
import { PrismaClient } from '@prisma/client';
import { PaymentService } from '../services/payment-service';
import { logger } from '../utils/logger';
import { z } from 'zod';

const router = express.Router();
const prisma = new PrismaClient();

// Validation schemas
const createPaymentIntentSchema = z.object({
  flowId: z.string(),
  amount: z.number().positive(),
  currency: z.string().optional().default('usd')
});

const confirmPaymentSchema = z.object({
  paymentIntentId: z.string(),
  flowId: z.string()
});

// Create payment intent
router.post('/intent', async (req, res) => {
  try {
    const validatedData = createPaymentIntentSchema.parse(req.body);
    const { flowId, amount, currency } = validatedData;
    const buyerId = req.user?.id;

    if (!buyerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Get flow details
    const flow = await prisma.flow.findUnique({
      where: { id: flowId },
      include: { creator: true }
    });

    if (!flow) {
      return res.status(404).json({ error: 'Flow not found' });
    }

    if (flow.status !== 'PUBLISHED') {
      return res.status(400).json({ error: 'Flow is not available for purchase' });
    }

    // Check if user already purchased this flow
    const existingPurchase = await prisma.purchase.findFirst({
      where: {
        flowId,
        buyerId,
        status: 'COMPLETED'
      }
    });

    if (existingPurchase) {
      return res.status(400).json({ error: 'Flow already purchased' });
    }

    // Create payment service instance
    const paymentService = new PaymentService(prisma, {
      stripeSecretKey: process.env.STRIPE_SECRET_KEY!,
      platformFeePercentage: Number(process.env.PLATFORM_FEE_PERCENTAGE || 10),
      minimumPayoutAmount: Number(process.env.MINIMUM_PAYOUT_AMOUNT || 50)
    });

    // Create payment intent
    const { clientSecret, paymentIntentId } = await paymentService.createPaymentIntent(
      flowId,
      buyerId,
      amount
    );

    res.json({
      clientSecret,
      paymentIntentId,
      amount,
      currency,
      flow: {
        id: flow.id,
        title: flow.title,
        creator: {
          id: flow.creator.id,
          username: flow.creator.username,
          displayName: flow.creator.displayName
        }
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors
      });
    }

    logger.error('Failed to create payment intent:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// Confirm payment
router.post('/confirm', async (req, res) => {
  try {
    const validatedData = confirmPaymentSchema.parse(req.body);
    const { paymentIntentId, flowId } = validatedData;
    const buyerId = req.user?.id;

    if (!buyerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Create payment service instance
    const paymentService = new PaymentService(prisma, {
      stripeSecretKey: process.env.STRIPE_SECRET_KEY!,
      platformFeePercentage: Number(process.env.PLATFORM_FEE_PERCENTAGE || 10),
      minimumPayoutAmount: Number(process.env.MINIMUM_PAYOUT_AMOUNT || 50)
    });

    // Confirm payment
    const purchase = await paymentService.confirmPayment(paymentIntentId, flowId, buyerId);

    res.json({
      purchase: {
        id: purchase.id,
        amount: purchase.amount,
        status: purchase.status,
        createdAt: purchase.createdAt
      },
      message: 'Payment confirmed successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors
      });
    }

    logger.error('Failed to confirm payment:', error);
    res.status(500).json({ error: 'Failed to confirm payment' });
  }
});

// Get payment history
router.get('/history', async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const buyerId = req.user?.id;

    if (!buyerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const where: any = { buyerId };
    if (status) {
      where.status = status;
    }

    const purchases = await prisma.purchase.findMany({
      where,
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

    const total = await prisma.purchase.count({ where });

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
    logger.error('Failed to get payment history:', error);
    res.status(500).json({ error: 'Failed to get payment history' });
  }
});

// Get payment details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const buyerId = req.user?.id;

    if (!buyerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const purchase = await prisma.purchase.findFirst({
      where: {
        id,
        buyerId
      },
      include: {
        flow: {
          include: {
            creator: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true
              }
            }
          }
        }
      }
    });

    if (!purchase) {
      return res.status(404).json({ error: 'Purchase not found' });
    }

    res.json(purchase);
  } catch (error) {
    logger.error('Failed to get payment details:', error);
    res.status(500).json({ error: 'Failed to get payment details' });
  }
});

// Refund payment
router.post('/:id/refund', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const buyerId = req.user?.id;

    if (!buyerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const purchase = await prisma.purchase.findFirst({
      where: {
        id,
        buyerId,
        status: 'COMPLETED'
      }
    });

    if (!purchase) {
      return res.status(404).json({ error: 'Purchase not found or not eligible for refund' });
    }

    // Create payment service instance
    const paymentService = new PaymentService(prisma, {
      stripeSecretKey: process.env.STRIPE_SECRET_KEY!,
      platformFeePercentage: Number(process.env.PLATFORM_FEE_PERCENTAGE || 10),
      minimumPayoutAmount: Number(process.env.MINIMUM_PAYOUT_AMOUNT || 50)
    });

    // Process refund
    const refund = await paymentService.processRefund(purchase.id, reason);

    res.json({
      refund: {
        id: refund.id,
        amount: refund.amount,
        status: refund.status,
        reason: refund.reason
      },
      message: 'Refund processed successfully'
    });
  } catch (error) {
    logger.error('Failed to process refund:', error);
    res.status(500).json({ error: 'Failed to process refund' });
  }
});

// Stripe webhook handler
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'] as string;
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

    // Create payment service instance
    const paymentService = new PaymentService(prisma, {
      stripeSecretKey: process.env.STRIPE_SECRET_KEY!,
      platformFeePercentage: Number(process.env.PLATFORM_FEE_PERCENTAGE || 10),
      minimumPayoutAmount: Number(process.env.MINIMUM_PAYOUT_AMOUNT || 50)
    });

    // Handle webhook
    await paymentService.handleWebhook(req.body, sig, endpointSecret);

    res.json({ received: true });
  } catch (error) {
    logger.error('Webhook handling failed:', error);
    res.status(400).json({ error: 'Webhook handling failed' });
  }
});

// Get payment statistics (for creators)
router.get('/stats/earnings', async (req, res) => {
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

    // Get earnings data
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
      orderBy: { createdAt: 'desc' }
    });

    // Calculate totals
    const totalEarnings = earnings.reduce((sum, earning) => sum + Number(earning.amount), 0);
    const totalFlows = await prisma.flow.count({ where: { creatorId } });
    const totalExecutions = await prisma.flowExecution.count({
      where: {
        flow: { creatorId }
      }
    });

    res.json({
      earnings,
      totalEarnings,
      totalFlows,
      totalExecutions,
      period: {
        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    logger.error('Failed to get earnings stats:', error);
    res.status(500).json({ error: 'Failed to get earnings stats' });
  }
});

export default router;




