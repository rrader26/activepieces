# Shopify Piece for Activepieces

A standalone Shopify piece that can be loaded into Activepieces environments. This piece provides comprehensive Shopify integration with actions and triggers for ecommerce automation.

## Features

### Actions
- **Customer Management**: Create, update, and retrieve customers
- **Product Management**: Create, update, and manage products with images
- **Order Management**: Create, update, cancel, and close orders
- **Inventory Management**: Adjust inventory levels
- **Transaction Management**: Create and retrieve transactions
- **Fulfillment Management**: Manage order fulfillments and events
- **Draft Orders**: Create and manage draft orders
- **Collections**: Create product collections
- **Assets**: Retrieve theme assets
- **Locations**: Get store locations
- **Custom API Calls**: Make custom API calls to Shopify

### Triggers
- **New Customer**: Triggered when a new customer is created
- **New Order**: Triggered when a new order is placed
- **New Paid Order**: Triggered when an order is paid
- **New Abandoned Checkout**: Triggered when a checkout is abandoned
- **New Cancelled Order**: Triggered when an order is cancelled
- **Updated Product**: Triggered when a product is updated

## Installation

### For Activepieces Cloud/Enterprise
1. Install the package in your Activepieces environment
2. The piece will be automatically available in the piece library

### For Self-Hosted Activepieces
1. Copy this piece to your `packages/pieces/community/` directory
2. Run `npm install` to install dependencies
3. Build the piece using your build system

## Setup

### Authentication
To use this piece, you'll need:

1. **Shop Name**: Your Shopify store name (e.g., if your URL is `https://example.myshopify.com/admin`, your shop name is `example`)
2. **Admin Token**: A Shopify Admin API access token

### Getting Admin Token
1. Login to your Shopify account
2. Go to Settings → Apps
3. Click on "Develop apps"
4. Create an App
5. Fill in the app name
6. Click on "Configure Admin API Scopes" and select the following scopes:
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

## Usage

### Basic Setup
1. Add the Shopify piece to your flow
2. Configure authentication with your shop name and admin token
3. Choose from available actions or triggers
4. Configure the specific parameters for your use case

### Example Actions
- **Get Products**: Retrieve all products from your store
- **Create Customer**: Add a new customer to your store
- **Create Order**: Create a new order programmatically
- **Update Product**: Modify product details
- **Get Customer Orders**: Retrieve orders for a specific customer

### Example Triggers
- **New Order**: Automatically process new orders
- **New Customer**: Welcome new customers with automated emails
- **Abandoned Checkout**: Send recovery emails for abandoned carts

## API Reference

This piece uses the Shopify Admin API (version 2023-10). All actions and triggers are built on top of the official Shopify REST API endpoints.

### Rate Limits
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

## Dependencies

- `@activepieces/pieces-common`: Common utilities for Activepieces pieces
- `@activepieces/pieces-framework`: Framework for building Activepieces pieces
- `@activepieces/shared`: Shared types and utilities

## Support

For issues and feature requests, please refer to the Activepieces documentation or create an issue in the Activepieces repository.

## License

MIT License - see LICENSE file for details.
