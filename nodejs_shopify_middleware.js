// server.js - Main Express server with Shopify integration
require('dotenv').config();
const express = require('express');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Shopify configuration
const SHOPIFY_CONFIG = {
  shop: process.env.SHOPIFY_SHOP_NAME, // your-store.myshopify.com
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecret: process.env.SHOPIFY_API_SECRET,
  accessToken: process.env.SHOPIFY_ACCESS_TOKEN,
  apiVersion: '2024-01'
};

// ============================================
// SHOPIFY MIDDLEWARE
// ============================================

/**
 * Creates an Axios instance configured for Shopify Admin API
 */
const createShopifyClient = () => {
  return axios.create({
    baseURL: `https://${SHOPIFY_CONFIG.shop}/admin/api/${SHOPIFY_CONFIG.apiVersion}`,
    headers: {
      'X-Shopify-Access-Token': SHOPIFY_CONFIG.accessToken,
      'Content-Type': 'application/json'
    },
    timeout: 10000
  });
};

/**
 * Middleware to validate Shopify webhook requests
 */
const verifyShopifyWebhook = (req, res, next) => {
  const crypto = require('crypto');
  const hmac = req.get('X-Shopify-Hmac-Sha256');
  const body = req.rawBody || JSON.stringify(req.body);
  
  const hash = crypto
    .createHmac('sha256', SHOPIFY_CONFIG.apiSecret)
    .update(body, 'utf8')
    .digest('base64');
  
  if (hash === hmac) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized webhook request' });
  }
};

/**
 * Error handler for Shopify API calls
 */
const handleShopifyError = (error, res) => {
  console.error('Shopify API Error:', error.response?.data || error.message);
  
  if (error.response) {
    return res.status(error.response.status).json({
      error: 'Shopify API error',
      message: error.response.data.errors || error.response.statusText,
      status: error.response.status
    });
  }
  
  return res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
};

// ============================================
// PRODUCT SYNC ENDPOINTS
// ============================================

/**
 * GET /api/products
 * Fetch all products from Shopify
 */
app.get('/api/products', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const { limit = 50, page_info } = req.query;
    
    const params = { limit };
    if (page_info) params.page_info = page_info;
    
    const response = await shopify.get('/products.json', { params });
    
    // Extract pagination info from Link header
    const linkHeader = response.headers.link;
    const pagination = parseLinkHeader(linkHeader);
    
    res.json({
      products: response.data.products,
      pagination,
      count: response.data.products.length
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

/**
 * GET /api/products/:id
 * Fetch a single product by ID
 */
app.get('/api/products/:id', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const { id } = req.params;
    
    const response = await shopify.get(`/products/${id}.json`);
    
    res.json({
      product: response.data.product
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

/**
 * POST /api/products/sync
 * Sync products from Shopify to local database
 */
app.post('/api/products/sync', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const syncedProducts = [];
    let hasNextPage = true;
    let pageInfo = null;
    
    // Fetch all products with pagination
    while (hasNextPage) {
      const params = { limit: 250 };
      if (pageInfo) params.page_info = pageInfo;
      
      const response = await shopify.get('/products.json', { params });
      const products = response.data.products;
      
      // Process each product
      for (const product of products) {
        // Transform product data for your database
        const transformedProduct = {
          shopify_id: product.id,
          title: product.title,
          handle: product.handle,
          description: product.body_html,
          vendor: product.vendor,
          product_type: product.product_type,
          tags: product.tags,
          published_at: product.published_at,
          created_at: product.created_at,
          updated_at: product.updated_at,
          variants: product.variants.map(v => ({
            shopify_id: v.id,
            title: v.title,
            price: v.price,
            sku: v.sku,
            inventory_quantity: v.inventory_quantity,
            weight: v.weight,
            weight_unit: v.weight_unit
          })),
          images: product.images.map(img => ({
            shopify_id: img.id,
            src: img.src,
            alt: img.alt,
            position: img.position
          }))
        };
        
        // Save to your database here
        // await db.products.upsert(transformedProduct);
        
        syncedProducts.push(transformedProduct);
      }
      
      // Check for next page
      const linkHeader = response.headers.link;
      const pagination = parseLinkHeader(linkHeader);
      
      if (pagination.next) {
        pageInfo = pagination.next;
      } else {
        hasNextPage = false;
      }
      
      // Add delay to respect rate limits (2 calls per second max)
      await sleep(500);
    }
    
    res.json({
      success: true,
      synced: syncedProducts.length,
      message: `Successfully synced ${syncedProducts.length} products`,
      products: syncedProducts
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

/**
 * PUT /api/products/:id/inventory
 * Update product inventory
 */
app.put('/api/products/:id/inventory', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const { id } = req.params;
    const { inventory_item_id, location_id, available } = req.body;
    
    if (!inventory_item_id || !location_id || available === undefined) {
      return res.status(400).json({
        error: 'Missing required fields: inventory_item_id, location_id, available'
      });
    }
    
    const response = await shopify.post('/inventory_levels/set.json', {
      inventory_item_id,
      location_id,
      available
    });
    
    res.json({
      success: true,
      inventory_level: response.data.inventory_level
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

// ============================================
// ORDER ENDPOINTS
// ============================================

/**
 * GET /api/orders
 * Fetch orders with filters
 */
app.get('/api/orders', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const { status, limit = 50, created_at_min, created_at_max } = req.query;
    
    const params = { limit };
    if (status) params.status = status;
    if (created_at_min) params.created_at_min = created_at_min;
    if (created_at_max) params.created_at_max = created_at_max;
    
    const response = await shopify.get('/orders.json', { params });
    
    res.json({
      orders: response.data.orders,
      count: response.data.orders.length
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

/**
 * GET /api/orders/:id
 * Fetch a single order
 */
app.get('/api/orders/:id', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const { id } = req.params;
    
    const response = await shopify.get(`/orders/${id}.json`);
    
    res.json({
      order: response.data.order
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

// ============================================
// CUSTOMER ENDPOINTS
// ============================================

/**
 * GET /api/customers/:id
 * Fetch customer details
 */
app.get('/api/customers/:id', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const { id } = req.params;
    
    const response = await shopify.get(`/customers/${id}.json`);
    
    res.json({
      customer: response.data.customer
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

/**
 * POST /api/customers
 * Create a new customer
 */
app.post('/api/customers', async (req, res) => {
  try {
    const shopify = createShopifyClient();
    const customerData = req.body;
    
    const response = await shopify.post('/customers.json', {
      customer: customerData
    });
    
    res.status(201).json({
      success: true,
      customer: response.data.customer
    });
  } catch (error) {
    handleShopifyError(error, res);
  }
});

// ============================================
// WEBHOOK ENDPOINTS
// ============================================

/**
 * POST /webhooks/products/create
 * Handle product creation webhook
 */
app.post('/webhooks/products/create', verifyShopifyWebhook, async (req, res) => {
  const product = req.body;
  
  console.log('Product created:', product.id, product.title);
  
  // Process the webhook
  // Save to database, trigger notifications, etc.
  
  res.status(200).send('Webhook received');
});

/**
 * POST /webhooks/products/update
 * Handle product update webhook
 */
app.post('/webhooks/products/update', verifyShopifyWebhook, async (req, res) => {
  const product = req.body;
  
  console.log('Product updated:', product.id, product.title);
  
  // Process the webhook
  
  res.status(200).send('Webhook received');
});

/**
 * POST /webhooks/orders/create
 * Handle order creation webhook
 */
app.post('/webhooks/orders/create', verifyShopifyWebhook, async (req, res) => {
  const order = req.body;
  
  console.log('Order created:', order.id, order.order_number);
  
  // Process the webhook
  // Send confirmation email, update inventory, etc.
  
  res.status(200).send('Webhook received');
});

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Parse Link header for pagination
 */
function parseLinkHeader(header) {
  if (!header) return {};
  
  const links = {};
  const parts = header.split(',');
  
  parts.forEach(part => {
    const section = part.split(';');
    if (section.length !== 2) return;
    
    const url = section[0].replace(/<(.*)>/, '$1').trim();
    const name = section[1].replace(/rel="(.*)"/, '$1').trim();
    
    // Extract page_info parameter
    const pageInfo = new URL(url).searchParams.get('page_info');
    links[name] = pageInfo;
  });
  
  return links;
}

/**
 * Sleep utility for rate limiting
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// HEALTH CHECK
// ============================================

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    shopify: {
      shop: SHOPIFY_CONFIG.shop,
      apiVersion: SHOPIFY_CONFIG.apiVersion
    }
  });
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Shopify shop: ${SHOPIFY_CONFIG.shop}`);
  console.log(`API version: ${SHOPIFY_CONFIG.apiVersion}`);
});

module.exports = app;