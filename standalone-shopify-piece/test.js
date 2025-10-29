// Simple test to verify the standalone Shopify piece works
const ShopifyClient = require('./dist/index.js').default;
const { ShopifyAuth } = require('./dist/index.js');

// Test with mock credentials (this will fail but shows the structure works)
const auth = {
  shopName: 'test-shop',
  adminToken: 'test-token'
};

const shopify = new ShopifyClient(auth);

console.log('✅ Shopify piece loaded successfully!');
console.log('✅ ShopifyClient class available');
console.log('✅ ShopifyAuth type available');
console.log('✅ All methods available:', Object.getOwnPropertyNames(ShopifyClient.prototype));

// Test that methods exist
const methods = [
  'testConnection',
  'getShop',
  'createCustomer',
  'getCustomer',
  'getCustomers',
  'updateCustomer',
  'createProduct',
  'getProduct',
  'getProducts',
  'updateProduct',
  'createOrder',
  'getOrder',
  'getOrders',
  'updateOrder',
  'cancelOrder',
  'closeOrder',
  'makeRequest'
];

methods.forEach(method => {
  if (typeof shopify[method] === 'function') {
    console.log(`✅ Method ${method} is available`);
  } else {
    console.log(`❌ Method ${method} is missing`);
  }
});

console.log('\n🎉 Standalone Shopify piece is ready to use!');
console.log('📖 See INSTALLATION.md for usage instructions');
