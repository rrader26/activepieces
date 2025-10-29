// Example usage of the standalone Shopify piece

import ShopifyClient, { ShopifyAuth } from './src/index';

// Example usage
async function example() {
  // Initialize the client with your Shopify credentials
  const auth: ShopifyAuth = {
    shopName: 'your-shop-name', // e.g., 'my-store' for my-store.myshopify.com
    adminToken: 'your-admin-token'
  };

  const shopify = new ShopifyClient(auth);

  try {
    // Test the connection
    const isConnected = await shopify.testConnection();
    console.log('Connected to Shopify:', isConnected);

    if (isConnected) {
      // Get shop information
      const shop = await shopify.getShop();
      console.log('Shop:', shop.shop.name);

      // Get all products
      const products = await shopify.getProducts();
      console.log('Products count:', products.length);

      // Get all customers
      const customers = await shopify.getCustomers();
      console.log('Customers count:', customers.length);

      // Get all orders
      const orders = await shopify.getOrders();
      console.log('Orders count:', orders.length);

      // Create a new customer
      const newCustomer = await shopify.createCustomer({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890'
      });
      console.log('Created customer:', newCustomer.id);

      // Create a new product
      const newProduct = await shopify.createProduct({
        title: 'Test Product',
        body_html: '<p>This is a test product</p>',
        vendor: 'Test Vendor',
        product_type: 'Test Type',
        status: 'active'
      });
      console.log('Created product:', newProduct.id);

      // Make a custom API call
      const themes = await shopify.makeRequest('GET', '/themes.json');
      console.log('Themes count:', themes.themes.length);
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the example if this file is executed directly
if (require.main === module) {
  example();
}
