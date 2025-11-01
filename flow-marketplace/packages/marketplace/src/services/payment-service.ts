import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

export interface PaymentConfig {
  stripeSecretKey: string;
  platformFeePercentage: number;
  minimumPayoutAmount: number;
}

export class PaymentService {
  private stripe: Stripe;
  private prisma: PrismaClient;
  private platformFeePercentage: number;
  private minimumPayoutAmount: number;

  constructor(
    prisma: PrismaClient,
    config: PaymentConfig
  ) {
    this.stripe = new Stripe(config.stripeSecretKey, {
      apiVersion: '2023-10-16',
    });
    this.prisma = prisma;
    this.platformFeePercentage = config.platformFeePercentage;
    this.minimumPayoutAmount = config.minimumPayoutAmount;
  }

  // Create Payment Intent
  async createPaymentIntent(
    flowId: string,
    buyerId: string,
    amount: number,
    currency: string = 'usd'
  ): Promise<{ clientSecret: string; paymentIntentId: string }> {
    try {
      const flow = await this.prisma.flow.findUnique({
        where: { id: flowId },
        include: { creator: true }
      });

      if (!flow) {
        throw new Error('Flow not found');
      }

      // Calculate platform fee and creator revenue
      const platformFee = amount * (this.platformFeePercentage / 100);
      const creatorRevenue = amount - platformFee;

      // Create payment intent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        metadata: {
          flowId,
          buyerId,
          creatorId: flow.creatorId,
          platformFee: platformFee.toString(),
          creatorRevenue: creatorRevenue.toString(),
        },
      });

      // Create purchase record
      await this.prisma.purchase.create({
        data: {
          flowId,
          buyerId,
          amount,
          platformFee,
          creatorRevenue,
          stripePaymentIntentId: paymentIntent.id,
          status: 'PENDING',
        },
      });

      logger.info(`Payment intent created for flow ${flowId}, buyer ${buyerId}`);

      return {
        clientSecret: paymentIntent.client_secret!,
        paymentIntentId: paymentIntent.id,
      };
    } catch (error) {
      logger.error('Failed to create payment intent:', error);
      throw new Error('Failed to create payment intent');
    }
  }

  // Confirm Payment
  async confirmPayment(paymentIntentId: string): Promise<void> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status === 'succeeded') {
        // Update purchase status
        await this.prisma.purchase.update({
          where: { stripePaymentIntentId: paymentIntentId },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        });

        // Create creator earning
        const purchase = await this.prisma.purchase.findUnique({
          where: { stripePaymentIntentId: paymentIntentId },
          include: { flow: true }
        });

        if (purchase) {
          await this.prisma.creatorEarning.create({
            data: {
              creatorId: purchase.flow.creatorId,
              flowId: purchase.flowId,
              amount: purchase.creatorRevenue,
              description: `Revenue from flow execution`,
            },
          });

          logger.info(`Payment confirmed for purchase ${purchase.id}`);
        }
      }
    } catch (error) {
      logger.error('Failed to confirm payment:', error);
      throw new Error('Failed to confirm payment');
    }
  }

  // Process Refund
  async processRefund(purchaseId: string, reason?: string): Promise<void> {
    try {
      const purchase = await this.prisma.purchase.findUnique({
        where: { id: purchaseId },
        include: { flow: true }
      });

      if (!purchase || !purchase.stripePaymentIntentId) {
        throw new Error('Purchase not found or no payment intent');
      }

      // Create refund in Stripe
      const refund = await this.stripe.refunds.create({
        payment_intent: purchase.stripePaymentIntentId,
        reason: reason ? 'requested_by_customer' : 'duplicate',
        metadata: {
          purchaseId,
          reason: reason || 'Refund requested',
        },
      });

      // Update purchase status
      await this.prisma.purchase.update({
        where: { id: purchaseId },
        data: {
          status: 'REFUNDED',
        },
      });

      // Deduct from creator earnings
      await this.prisma.creatorEarning.create({
        data: {
          creatorId: purchase.flow.creatorId,
          flowId: purchase.flowId,
          amount: -purchase.creatorRevenue, // Negative amount
          description: `Refund for purchase ${purchaseId}`,
        },
      });

      logger.info(`Refund processed for purchase ${purchaseId}`);
    } catch (error) {
      logger.error('Failed to process refund:', error);
      throw new Error('Failed to process refund');
    }
  }

  // Get Creator Earnings
  async getCreatorEarnings(creatorId: string, limit: number = 50, offset: number = 0) {
    try {
      const earnings = await this.prisma.creatorEarning.findMany({
        where: { creatorId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          flow: {
            select: {
              id: true,
              title: true,
            }
          }
        }
      });

      const totalEarnings = await this.prisma.creatorEarning.aggregate({
        where: { creatorId },
        _sum: { amount: true }
      });

      return {
        earnings,
        totalEarnings: totalEarnings._sum.amount || 0,
        hasMore: earnings.length === limit,
      };
    } catch (error) {
      logger.error('Failed to get creator earnings:', error);
      throw new Error('Failed to get creator earnings');
    }
  }

  // Calculate Payout Amount
  async calculatePayoutAmount(creatorId: string): Promise<number> {
    try {
      const totalEarnings = await this.prisma.creatorEarning.aggregate({
        where: { creatorId },
        _sum: { amount: true }
      });

      const total = totalEarnings._sum.amount || 0;
      return Math.max(0, total); // Ensure non-negative
    } catch (error) {
      logger.error('Failed to calculate payout amount:', error);
      throw new Error('Failed to calculate payout amount');
    }
  }

  // Check if payout is available
  isPayoutAvailable(amount: number): boolean {
    return amount >= this.minimumPayoutAmount;
  }
}





