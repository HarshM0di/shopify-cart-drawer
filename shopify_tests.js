// tests/server.test.js
const request = require('supertest');
const app = require('../server');

describe('Shopify Middleware API Tests', () => {
  
  describe('Health Check', () => {
    test('GET /health should return healthy status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);
      
      expect(response.body.status).toBe('healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body.shopify).toHaveProperty('shop');
    });
  });

  describe('Products API', () => {
    test('GET /api/products should return products list', async () => {
      const response = await request(app)
        .get('/api/products')
        .expect(200);
      
      expect(response.body).toHaveProperty('products');
      expect(response.body).toHaveProperty('count');
    });

    test('GET /api/products with limit should respect pagination', async () => {
      const response = await request(app)
        .get('/api/products?limit=10')
        .expect(200);
      
      expect(response.body.products.length).toBeLessThanOrEqual(10);
    });
  });

  describe('Rate Limiting', () => {
    test('Should enforce rate limits', async () => {
      const requests = [];
      
      // Make 101 requests (exceeds limit of 100)
      for (let i = 0; i < 101; i++) {
        requests.push(request(app).get('/api/products'));
      }
      
      const responses = await Promise.all(requests);
      const rateLimited = responses.some(r => r.status === 429);
      
      expect(rateLimited).toBe(true);
    });
  });
});

// utils/shopifyHelpers.js
/**
 * Utility functions for Shopify integration
 */

/**
 * Transform Shopify product to internal format
 */
function transformProduct(shopifyProduct) {
  return {
    id: shopifyProduct.id,
    title: shopifyProduct.title,
    handle: shopifyProduct.handle,
    description: stripHtml(shopifyProduct.body_html),
    vendor: shopifyProduct.vendor,
    productType: shopifyProduct.product_type,
    tags: shopifyProduct.tags.split(',').map(t => t.trim()),
    price: getLowestPrice(shopifyProduct.variants),
    compareAtPrice: getHighestComparePrice(shopifyProduct.variants),
    available: isProductAvailable(shopifyProduct.variants),
    images: shopifyProduct.images.map(img => ({
      id: img.id,
      url: img.src,
      alt: img.alt || shopifyProduct.title,
      width: img.width,
      height: img.height
    })),
    variants: shopifyProduct.variants.map(v => ({
      id: v.id,
      title: v.title,
      price: parseFloat(v.price),
      sku: v.sku,
      available: v.inventory_quantity > 0,
      inventoryQuantity: v.inventory_quantity,
      weight: v.weight,
      weightUnit: v.weight_unit
    })),
    options: shopifyProduct.options,
    publishedAt: shopifyProduct.published_at,
    createdAt: shopifyProduct.created_at,
    updatedAt: shopifyProduct.updated_at
  };
}

/**
 * Strip HTML tags from string
 */
function stripHtml(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').trim();
}

/**
 * Get lowest price from variants
 */
function getLowestPrice(variants) {
  if (!variants || variants.length === 0) return 0;
  return Math.min(...variants.map(v => parseFloat(v.price)));
}

/**
 * Get highest compare at price
 */
function getHighestComparePrice(variants) {
  if (!variants || variants.length === 0) return null;
  const prices = variants
    .map(v => v.compare_at_price ? parseFloat(v.compare_at_price) : null)
    .filter(p => p !== null);
  
  return prices.length > 0 ? Math.max(...prices) : null;
}

/**
 * Check if product has any available variants
 */
function isProductAvailable(variants) {
  if (!variants || variants.length === 0) return false;
  return variants.some(v => v.inventory_quantity > 0);
}

/**
 * Batch process array with delay
 */
async function batchProcess(items, batchSize, delayMs, processFn) {
  const results = [];
  
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(processFn));
    results.push(...batchResults);
    
    // Add delay between batches
    if (i + batchSize < items.length) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  
  return results;
}

/**
 * Retry failed requests with exponential backoff
 */
async function retryWithBackoff(fn, maxRetries = 3, initialDelay = 1000) {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on 4xx errors
      if (error.response && error.response.status >= 400 && error.response.status < 500) {
        throw error;
      }
      
      const delay = initialDelay * Math.pow(2, i);
      console.log(`Retry ${i + 1}/${maxRetries} after ${delay}ms`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}

/**
 * Calculate Shopify webhook signature
 */
function calculateWebhookSignature(body, secret) {
  const crypto = require('crypto');
  return crypto
    .createHmac('sha256', secret)
    .update(body, 'utf8')
    .digest('base64');
}

/**
 * Format money for display
 */
function formatMoney(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(cents / 100);
}

/**
 * Parse Shopify date
 */
function parseShopifyDate(dateString) {
  return new Date(dateString);
}

/**
 * Generate SKU from product title
 */
function generateSKU(title, variantTitle = '') {
  const cleanTitle = title
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .map(word => word.substring(0, 3).toUpperCase())
    .join('');
  
  const variantPart = variantTitle
    ? '-' + variantTitle.substring(0, 3).toUpperCase()
    : '';
  
  const timestamp = Date.now().toString().slice(-6);
  
  return `${cleanTitle}${variantPart}-${timestamp}`;
}

/**
 * Validate Shopify product data
 */
function validateProductData(product) {
  const errors = [];
  
  if (!product.title || product.title.trim() === '') {
    errors.push('Product title is required');
  }
  
  if (!product.variants || product.variants.length === 0) {
    errors.push('At least one variant is required');
  }
  
  if (product.variants) {
    product.variants.forEach((variant, index) => {
      if (!variant.price || variant.price <= 0) {
        errors.push(`Variant ${index + 1} must have a valid price`);
      }
    });
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Build product search query
 */
function buildSearchQuery(filters) {
  const queries = [];
  
  if (filters.title) {
    queries.push(`title:${filters.title}*`);
  }
  
  if (filters.vendor) {
    queries.push(`vendor:${filters.vendor}`);
  }
  
  if (filters.productType) {
    queries.push(`product_type:${filters.productType}`);
  }
  
  if (filters.tag) {
    queries.push(`tag:${filters.tag}`);
  }
  
  if (filters.priceMin || filters.priceMax) {
    const priceQuery = [];
    if (filters.priceMin) priceQuery.push(`>=${filters.priceMin}`);
    if (filters.priceMax) priceQuery.push(`<=${filters.priceMax}`);
    queries.push(`variants.price:${priceQuery.join(' AND ')}`);
  }
  
  return queries.join(' AND ');
}

module.exports = {
  transformProduct,
  stripHtml,
  getLowestPrice,
  getHighestComparePrice,
  isProductAvailable,
  batchProcess,
  retryWithBackoff,
  calculateWebhookSignature,
  formatMoney,
  parseShopifyDate,
  generateSKU,
  validateProductData,
  buildSearchQuery
};

// middleware/logger.js
/**
 * Request logging middleware
 */
const logger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const log = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent')
    };
    
    console.log(JSON.stringify(log));
  });
  
  next();
};

module.exports = logger;

// middleware/rawBody.js
/**
 * Middleware to capture raw body for webhook verification
 */
const rawBody = (req, res, next) => {
  if (req.path.startsWith('/webhooks/')) {
    let data = '';
    
    req.on('data', chunk => {
      data += chunk;
    });
    
    req.on('end', () => {
      req.rawBody = data;
      next();
    });
  } else {
    next();
  }
};

module.exports = rawBody;

// config/shopify.js
/**
 * Shopify configuration and constants
 */
module.exports = {
  // API rate limits
  RATE_LIMITS: {
    REST_PER_SECOND: 2,
    GRAPHQL_POINTS_PER_SECOND: 1000,
    BURST_CAPACITY: 40
  },
  
  // API versions
  API_VERSIONS: {
    STABLE: '2024-01',
    UNSTABLE: '2024-04'
  },
  
  // Product status values
  PRODUCT_STATUS: {
    ACTIVE: 'active',
    DRAFT: 'draft',
    ARCHIVED: 'archived'
  },
  
  // Order status values
  ORDER_STATUS: {
    OPEN: 'open',
    CLOSED: 'closed',
    CANCELLED: 'cancelled',
    ANY: 'any'
  },
  
  // Financial status values
  FINANCIAL_STATUS: {
    PENDING: 'pending',
    AUTHORIZED: 'authorized',
    PAID: 'paid',
    PARTIALLY_PAID: 'partially_paid',
    REFUNDED: 'refunded',
    VOIDED: 'voided',
    PARTIALLY_REFUNDED: 'partially_refunded'
  },
  
  // Fulfillment status values
  FULFILLMENT_STATUS: {
    FULFILLED: 'fulfilled',
    PARTIAL: 'partial',
    UNFULFILLED: 'unfulfilled',
    RESTOCKED: 'restocked'
  },
  
  // Webhook topics
  WEBHOOK_TOPICS: {
    PRODUCTS_CREATE: 'products/create',
    PRODUCTS_UPDATE: 'products/update',
    PRODUCTS_DELETE: 'products/delete',
    ORDERS_CREATE: 'orders/create',
    ORDERS_UPDATE: 'orders/update',
    ORDERS_PAID: 'orders/paid',
    ORDERS_CANCELLED: 'orders/cancelled',
    ORDERS_FULFILLED: 'orders/fulfilled',
    CUSTOMERS_CREATE: 'customers/create',
    CUSTOMERS_UPDATE: 'customers/update',
    CUSTOMERS_DELETE: 'customers/delete'
  }
};

// scripts/setupWebhooks.js
/**
 * Script to automatically set up Shopify webhooks
 */
const axios = require('axios');
require('dotenv').config();

const SHOPIFY_CONFIG = {
  shop: process.env.SHOPIFY_SHOP_NAME,
  accessToken: process.env.SHOPIFY_ACCESS_TOKEN,
  apiVersion: '2024-01'
};

const WEBHOOK_URL = process.env.WEBHOOK_BASE_URL || 'https://your-domain.com';

const webhooks = [
  { topic: 'products/create', address: `${WEBHOOK_URL}/webhooks/products/create` },
  { topic: 'products/update', address: `${WEBHOOK_URL}/webhooks/products/update` },
  { topic: 'orders/create', address: `${WEBHOOK_URL}/webhooks/orders/create` }
];

async function setupWebhooks() {
  const shopify = axios.create({
    baseURL: `https://${SHOPIFY_CONFIG.shop}/admin/api/${SHOPIFY_CONFIG.apiVersion}`,
    headers: {
      'X-Shopify-Access-Token': SHOPIFY_CONFIG.accessToken,
      'Content-Type': 'application/json'
    }
  });

  console.log('Setting up webhooks...\n');

  for (const webhook of webhooks) {
    try {
      const response = await shopify.post('/webhooks.json', {
        webhook: {
          topic: webhook.topic,
          address: webhook.address,
          format: 'json'
        }
      });

      console.log(`✓ Created webhook: ${webhook.topic}`);
      console.log(`  ID: ${response.data.webhook.id}`);
      console.log(`  Address: ${webhook.address}\n`);
    } catch (error) {
      console.error(`✗ Failed to create webhook: ${webhook.topic}`);
      console.error(`  Error: ${error.response?.data?.errors || error.message}\n`);
    }
  }

  console.log('Webhook setup complete!');
}

setupWebhooks();