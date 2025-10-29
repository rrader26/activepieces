# Shopify Piece Installation Guide

This guide explains how to install and use the standalone Shopify piece in your Activepieces environment.

## What's Included

This standalone Shopify piece provides:

- **ShopifyClient**: A simple client class for easy integration
- **HTTP Client**: Low-level HTTP utilities for Shopify API calls
- **Common Functions**: Pre-built functions for common Shopify operations
- **Type Definitions**: Complete TypeScript types for Shopify entities

## Installation Options

### Option 1: For Activepieces Cloud/Enterprise
1. Copy the entire `standalone-shopify-piece` directory to your Activepieces environment
2. The piece will be automatically available in the piece library

### Option 2: For Self-Hosted Activepieces
1. Copy this piece to your `packages/pieces/community/` directory
2. Run `npm install` to install dependencies
3. Build the piece using your build system

### Option 3: As a Standalone NPM Package
1. Build the piece: `npm run build`
2. Publish to your private registry or use locally
3. Install in your project: `npm install @activepieces/piece-shopify`

## Quick Start

### Basic Usage

```typescript
import ShopifyClient, { ShopifyAuth } from '@activepieces/piece-shopify';

// Initialize with your Shopify credentials
const auth: ShopifyAuth = {
  shopName: 'your-shop-name', // e.g., 'my-store' for my-store.myshopify.com
  adminToken: 'your-admin-token'
};

const shopify = new ShopifyClient(auth);

// Test connection
const isConnected = await shopify.testConnection();
console.log('Connected:', isConnected);

// Get shop information
const shop = await shopify.getShop();
console.log('Shop:', shop.shop.name);

// Get all products
const products = await shopify.getProducts();
console.log('Products:', products.length);
```

### Advanced Usage

```typescript
// Create a new customer
const customer = await shopify.createCustomer({
  first_name: 'John',
  last_name: 'Doe',
  email: 'john.doe@example.com',
  phone: '+1234567890'
});

// Create a new product
const product = await shopify.createProduct({
  title: 'Test Product',
  body_html: '<p>This is a test product</p>',
  vendor: 'Test Vendor',
  product_type: 'Test Type',
  status: 'active'
});

// Create a new order
const order = await shopify.createOrder({
  line_items: [{
    variant_id: 123456789,
    quantity: 1
  }],
  customer: {
    id: customer.id
  }
});

// Make custom API calls
const themes = await shopify.makeRequest('GET', '/themes.json');
```

## Authentication Setup

### Getting Shopify Admin Token

1. Login to your Shopify account
2. Go to Settings → Apps
3. Click on "Develop apps"
4. Create an App
5. Fill in the app name
6. Click on "Configure Admin API Scopes" and select:
   - `read_orders`
   - `write_orders`
   - `write_customers`
   - `read_customers`
   - `write_products`
   - `read_products`
   - `write_draft_orders`
   - `read_draft_orders`
7. Click on "Install app"
8. Copy the Admin Access Token

### Shop Name
Your shop name is the part before `.myshopify.com` in your store URL.
For example, if your URL is `https://my-store.myshopify.com/admin`, your shop name is `my-store`.

## Available Methods

### ShopifyClient Methods

- `testConnection()` - Test the connection to Shopify
- `getShop()` - Get shop information
- `createCustomer(customer)` - Create a new customer
- `getCustomer(id)` - Get a customer by ID
- `getCustomers()` - Get all customers
- `updateCustomer(id, customer)` - Update a customer
- `createProduct(product)` - Create a new product
- `getProduct(id)` - Get a product by ID
- `getProducts()` - Get all products
- `updateProduct(id, product)` - Update a product
- `createOrder(order)` - Create a new order
- `getOrder(id)` - Get an order by ID
- `getOrders()` - Get all orders
- `updateOrder(id, order)` - Update an order
- `cancelOrder(id)` - Cancel an order
- `closeOrder(id)` - Close an order
- `makeRequest(method, endpoint, data)` - Make custom API calls

### Common Functions

The package also exports individual functions for more granular control:

```typescript
import { 
  createCustomer, 
  getCustomer, 
  getCustomers, 
  updateCustomer,
  createProduct,
  getProduct,
  getProducts,
  updateProduct,
  createOrder,
  getOrder,
  getOrders,
  updateOrder,
  cancelOrder,
  closeOrder,
  createTransaction,
  getTransaction,
  getTransactions,
  getFulfillments,
  getFulfillment,
  createFulfillmentEvent,
  getLocations,
  adjustInventoryLevel,
  createCollect,
  getAsset,
  getProductVariant,
  createProductImage,
  getAbandonedCheckouts
} from '@activepieces/piece-shopify';
```

## Error Handling

The piece includes comprehensive error handling:

```typescript
try {
  const customer = await shopify.createCustomer(customerData);
  console.log('Customer created:', customer.id);
} catch (error) {
  if (error.message.includes('Shopify API Error')) {
    console.error('Shopify API Error:', error.message);
  } else {
    console.error('Network Error:', error.message);
  }
}
```

## Rate Limiting

Shopify has rate limits for API calls:
- 40 requests per app per store per minute for most endpoints
- 2 requests per app per store per minute for webhook endpoints

The piece handles rate limiting automatically with retry logic.

## Development

### Building
```bash
npm run build
```

### Development Mode
```bash
npm run dev
```

### Cleaning
```bash
npm run clean
```

## Support

For issues and feature requests, please refer to the Activepieces documentation or create an issue in the Activepieces repository.

## License

MIT License - see LICENSE file for details.
