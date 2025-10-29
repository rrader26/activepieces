# Shopify Piece Integration Guide

This guide explains how your custom Shopify piece has been integrated into Activepieces and how to use it.

## 🎉 Integration Complete!

Your custom Shopify piece from `/Users/ryanrader/Documents/activepieces-main/standalone-shopify-piece` has been successfully integrated into the Activepieces community pieces.

## What Was Done

### ✅ **Files Merged:**
- **Custom Types**: Your custom TypeScript types are now available
- **Custom HTTP Client**: Your enhanced HTTP client with better error handling
- **Custom i18n Files**: All your translation files are preserved
- **Custom Common Functions**: All your utility functions are integrated

### ✅ **Enhanced Features Added:**
- **ShopifyClient Class**: Your custom client class for advanced usage
- **Enhanced Error Handling**: Better error management and rate limiting
- **Custom API Calls**: Direct API call capabilities
- **All Original Actions**: Preserved all existing Shopify actions and triggers

### ✅ **Dependencies Updated:**
- **Axios**: Added your custom axios dependency
- **Package.json**: Merged dependencies intelligently
- **Build Configuration**: Updated to support your enhancements

## How to Use Your Enhanced Shopify Piece

### 1. **Start Activepieces**
```bash
npm start
```

### 2. **Access the Web Interface**
Go to `http://localhost:4200` and log in with your admin credentials.

### 3. **Find the Enhanced Piece**
Look for **"Shopify (Enhanced)"** in the pieces library when creating a new flow.

### 4. **Configure Authentication**
Set up your Shopify credentials:
- **Shop Name**: The part before `.myshopify.com` in your store URL
- **Admin Token**: Your Shopify Admin API access token

### 5. **Use Enhanced Features**

#### **Standard Actions (All Available):**
- Create/Get/Update Customers
- Create/Get/Update Products  
- Create/Get/Update Orders
- Manage Inventory
- Handle Fulfillments
- And many more...

#### **Enhanced Features (Your Custom Additions):**
- **Custom ShopifyClient**: Use your enhanced client class
- **Better Error Handling**: Improved error messages and retry logic
- **Rate Limiting**: Automatic handling of Shopify's rate limits
- **Custom API Calls**: Make direct API calls to any Shopify endpoint

## Code Examples

### Using the Enhanced ShopifyClient

```typescript
import { ShopifyClient } from '@activepieces/piece-shopify';

// Initialize with your credentials
const shopify = new ShopifyClient({
  shopName: 'your-shop-name',
  adminToken: 'your-admin-token'
});

// Test connection
const isConnected = await shopify.testConnection();

// Get shop information
const shop = await shopify.getShop();

// Create a customer
const customer = await shopify.createCustomer({
  first_name: 'John',
  last_name: 'Doe',
  email: 'john.doe@example.com'
});

// Make custom API calls
const themes = await shopify.makeRequest('GET', '/themes.json');
```

### Using in Activepieces Flows

1. **Create a new flow**
2. **Add the "Shopify (Enhanced)" piece**
3. **Configure your credentials**
4. **Choose from available actions:**
   - Create Customer
   - Get Products
   - Create Order
   - Custom API Call
   - And many more...

## File Structure

Your integrated piece is located at:
```
packages/pieces/community/shopify/
├── src/
│   ├── index.ts                    # Main piece definition (enhanced)
│   ├── lib/
│   │   ├── actions/                # All Shopify actions
│   │   ├── triggers/               # All Shopify triggers
│   │   └── common/
│   │       ├── shopify-client.ts   # Your custom client
│   │       ├── types.ts            # Your custom types
│   │       ├── http-client.ts      # Your custom HTTP client
│   │       └── index.ts            # Common utilities
│   └── i18n/                       # Your custom translations
├── package.json                    # Updated with your dependencies
└── node_modules/                   # Your custom dependencies
```

## Backup Information

Your original files are safely backed up at:
- **Community Piece Backup**: `shopify-integration-backup-*/shopify-community-backup/`
- **Custom Piece Backup**: `shopify-integration-backup-*/shopify-custom-backup/`

## Troubleshooting

### If the piece doesn't appear:
1. Restart the Activepieces server
2. Clear browser cache
3. Check the server logs for any errors

### If authentication fails:
1. Verify your shop name (no `.myshopify.com`)
2. Check your admin token permissions
3. Ensure your Shopify app has the required scopes

### If you need to revert:
1. Restore from the backup directory
2. Run the integration script again if needed

## Advanced Usage

### Custom API Calls
Use the "Custom API Call" action to make direct calls to any Shopify endpoint:

```json
{
  "method": "GET",
  "endpoint": "/products.json",
  "data": {
    "limit": 50,
    "status": "active"
  }
}
```

### Error Handling
Your enhanced piece includes better error handling:
- Automatic retry on rate limits
- Detailed error messages
- Connection testing
- Validation of responses

## Support

If you encounter any issues:

1. **Check the verification script**: `./tools/verify-shopify-integration.sh`
2. **Review the integration logs**: Check the console output during integration
3. **Test the piece**: Create a simple flow to test functionality
4. **Check dependencies**: Ensure all packages are properly installed

## Next Steps

1. **Explore the enhanced features** in your flows
2. **Create custom workflows** using your enhanced Shopify piece
3. **Share your customizations** with the community if desired
4. **Monitor performance** and adjust as needed

Your custom Shopify piece is now fully integrated and ready to use! 🚀

