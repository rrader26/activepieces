# Template Marketplace - Stripe Setup Requirements

This document outlines all Stripe configuration requirements for the template marketplace system, including environment variables, webhook setup, and testing procedures.

## Overview

The template marketplace supports three monetization types:
- **FREE**: No payment required
- **RENT**: Pay-per-execution (billing handled separately)
- **SELL**: One-time purchase via Stripe Checkout

## Environment Variables

### Required Variables

Add these environment variables to your `.env` file or deployment configuration:

```bash
# Stripe Secret Key (from Stripe Dashboard > Developers > API keys)
STRIPE_SECRET_KEY=sk_test_...  # Use sk_live_... for production

# Stripe Webhook Secret (from Stripe Dashboard > Developers > Webhooks)
STRIPE_WEBHOOK_SECRET=whsec_...  # Use production webhook secret for production
```

### Where These Are Used

- **STRIPE_SECRET_KEY**: Used in `template-purchase-service.ts` to:
  - Create Stripe checkout sessions for SELL templates
  - Initialize Stripe client for API calls
  
- **STRIPE_WEBHOOK_SECRET**: Used in `custom-flow-template-controller.ts` to:
  - Verify webhook signatures from Stripe
  - Ensure webhook requests are legitimate

### System Properties

These are accessed via:
```typescript
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../helper/system/system'

const stripeSecret = system.get(AppSystemProp.STRIPE_SECRET_KEY)
const webhookSecret = system.get(AppSystemProp.STRIPE_WEBHOOK_SECRET)
```

## Stripe Dashboard Configuration

### 1. API Keys Setup

1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Developers > API keys**
3. Copy your **Secret key** (starts with `sk_test_` for test mode, `sk_live_` for production)
4. Add to `STRIPE_SECRET_KEY` environment variable

### 2. Webhook Configuration

#### Step 1: Create Webhook Endpoint

1. Go to **Developers > Webhooks** in Stripe Dashboard
2. Click **"Add endpoint"**
3. Configure:
   - **Endpoint URL**: 
     - Development: `http://localhost:8080/v1/custom-flow-templates/webhook/stripe`
     - Production: `https://your-domain.com/v1/custom-flow-templates/webhook/stripe`
   - **Description**: "Template Marketplace Purchase Webhooks"
   - **Events to send**: Select `checkout.session.completed`

#### Step 2: Get Webhook Secret

1. After creating the endpoint, click on it
2. Copy the **Signing secret** (starts with `whsec_`)
3. Add to `STRIPE_WEBHOOK_SECRET` environment variable

#### Step 3: Test Webhook (Optional)

Stripe provides a test webhook button to verify your endpoint is working.

### 3. Product Configuration

Templates with `monetizationType: 'SELL'` will automatically create Stripe products on-the-fly during checkout. No pre-configuration needed in Stripe Dashboard.

## API Endpoints

### Webhook Endpoint

**URL**: `/v1/custom-flow-templates/webhook/stripe`  
**Method**: `POST`  
**Authentication**: None (verified via Stripe signature)  
**Content-Type**: `application/json`

This endpoint:
- Accepts Stripe webhook events
- Verifies webhook signatures
- Processes `checkout.session.completed` events
- Handles both single purchases and cart checkouts

### Checkout Endpoints

**Single Purchase**: `POST /v1/custom-flow-templates/:id/purchase`  
**Cart Checkout**: `POST /v1/custom-flow-templates/cart/checkout`

Both create Stripe checkout sessions when templates have `monetizationType: 'SELL'`.

## Webhook Event Handling

### Supported Events

- `checkout.session.completed`: Handles successful payment completion

### Event Metadata

The webhook handler checks metadata to determine the purchase type:

#### Single Template Purchase
```json
{
  "type": "template_purchase",
  "purchaseId": "purchase_123",
  "templateId": "template_456",
  "userId": "user_789",
  "platformId": "platform_abc",
  "projectId": "project_xyz"
}
```

#### Cart Checkout
```json
{
  "type": "template_cart_checkout",
  "purchaseIds": "purchase_1,purchase_2,purchase_3",
  "userId": "user_789",
  "platformId": "platform_abc"
}
```

### Webhook Flow

1. User completes payment on Stripe
2. Stripe sends `checkout.session.completed` event to webhook endpoint
3. Server verifies webhook signature
4. Handler extracts purchase IDs from metadata
5. Updates purchase records to `COMPLETED` status
6. Loads templates into projects as flows
7. Returns `200 OK` to Stripe

## Testing

### Test Mode Setup

1. Use Stripe test mode API keys (`sk_test_...`)
2. Use Stripe test mode webhook secret (`whsec_...`)
3. Configure webhook endpoint URL for local development using Stripe CLI (see below)

### Using Stripe CLI for Local Testing

1. Install [Stripe CLI](https://stripe.com/docs/stripe-cli)
2. Login: `stripe login`
3. Forward webhooks to local server:
   ```bash
   stripe listen --forward-to localhost:8080/v1/custom-flow-templates/webhook/stripe
   ```
4. Copy the webhook signing secret shown (starts with `whsec_`)
5. Add to `STRIPE_WEBHOOK_SECRET` environment variable

### Test Cards

Use Stripe test cards for testing payments:

- **Success**: `4242 4242 4242 4242`
- **Decline**: `4000 0000 0000 0002`
- **3D Secure**: `4000 0025 0000 3155`

Use any future expiry date, any CVC, and any postal code.

### Manual Webhook Testing

1. Trigger a purchase in the application
2. Complete payment with test card
3. Check Stripe Dashboard > Webhooks > Your endpoint > Recent events
4. Verify webhook was received and processed successfully
5. Check application logs for webhook processing

## Error Handling

### Common Issues

#### 1. "Stripe is not configured"
- **Cause**: Missing `STRIPE_SECRET_KEY` or `STRIPE_WEBHOOK_SECRET`
- **Fix**: Add both environment variables

#### 2. "Webhook signature verification failed"
- **Cause**: Wrong webhook secret or malformed request
- **Fix**: 
  - Verify `STRIPE_WEBHOOK_SECRET` matches Stripe Dashboard
  - Ensure webhook endpoint is receiving raw body (not parsed JSON)

#### 3. "Missing stripe-signature header"
- **Cause**: Request not from Stripe or misconfigured webhook
- **Fix**: Verify webhook URL in Stripe Dashboard matches your endpoint

#### 4. Purchase not completing after payment
- **Cause**: Webhook not received or failed to process
- **Fix**:
  - Check Stripe Dashboard for webhook delivery status
  - Check application logs for errors
  - Verify webhook endpoint is accessible from Stripe

## Production Checklist

Before going to production:

- [ ] Switch to production Stripe API keys (`sk_live_...`)
- [ ] Create production webhook endpoint in Stripe Dashboard
- [ ] Update `STRIPE_SECRET_KEY` with production key
- [ ] Update `STRIPE_WEBHOOK_SECRET` with production webhook secret
- [ ] Update webhook URL to production domain
- [ ] Test webhook delivery in production
- [ ] Set up webhook monitoring/alerts
- [ ] Configure retry policy in Stripe Dashboard
- [ ] Test full purchase flow in production mode

## Webhook Security

### Signature Verification

All webhooks are verified using Stripe's signature verification:
- Uses HMAC SHA-256 with webhook secret
- Prevents unauthorized webhook requests
- Ensures data integrity

### Best Practices

1. **Always verify signatures** - Done automatically in the handler
2. **Use HTTPS** - Required for production webhooks
3. **Idempotent processing** - Handler checks purchase status before processing
4. **Logging** - All webhook events are logged for debugging
5. **Error handling** - Failed webhooks are logged but don't crash the server

## Monitoring

### What to Monitor

1. **Webhook delivery success rate** - Check Stripe Dashboard
2. **Purchase completion rate** - Compare checkout sessions vs completed purchases
3. **Error logs** - Monitor for webhook processing errors
4. **Response times** - Ensure webhook processing is fast (< 5 seconds)

### Stripe Dashboard

Monitor webhooks in:
- **Developers > Webhooks > Your endpoint**
- View recent events, delivery status, and response codes

### Application Logs

Look for:
- `Processing cart checkout completion` - Successful webhook
- `Template loaded into project after payment` - Successful flow creation
- `Failed to load template into project` - Error during flow creation
- `Webhook signature verification failed` - Security issue

## API Version

The Stripe client is initialized with:
```typescript
apiVersion: '2025-05-28.basil'
```

**Important**: If upgrading Stripe SDK, verify this API version is still supported.

## Support

### Resources

- [Stripe Webhooks Documentation](https://stripe.com/docs/webhooks)
- [Stripe Checkout Documentation](https://stripe.com/docs/payments/checkout)
- [Stripe Testing Guide](https://stripe.com/docs/testing)

### Troubleshooting

1. Check application logs for detailed error messages
2. Use Stripe Dashboard to view webhook delivery attempts
3. Test with Stripe CLI for local development
4. Verify environment variables are set correctly
5. Ensure webhook endpoint is publicly accessible (for production)

## Code References

### Key Files

- **Webhook Handler**: `packages/server/api/src/app/custom-features/flow-templates/custom-flow-template-controller.ts`
  - Endpoint: `/webhook/stripe`
  - Handles signature verification and event routing

- **Purchase Service**: `packages/server/api/src/app/custom-features/flow-templates/template-purchase-service.ts`
  - Method: `handleCheckoutCompleted()`
  - Processes completed checkouts and loads templates

- **Checkout Service**: `packages/server/api/src/app/custom-features/flow-templates/template-purchase-service.ts`
  - Method: `checkoutCart()`
  - Creates Stripe checkout sessions

### Configuration Files

- Environment variables are accessed via `system.get(AppSystemProp.STRIPE_SECRET_KEY)`
- System properties are defined in `@activepieces/server-shared`

