import { 
  createPaymentlyCheckoutSession, 
  createCodCheckoutOrder,
  createManualPortalCheckoutOrder,
  verifyPaymentlyPayment, 
  cancelPaymentlyCheckout,
  handlePaymentlyWebhook, 
  getAdminTransactions, 
  getAdminOrders,
  getPaymentlyConfig,
  requestPaymentlyRefund
} from './paymentlyService.js';
import { getAllTransactions, getAllOrders, processRefund, updateOrderFulfillmentStatus } from './db.js';
import orderTrackingHandler from '../api/orders/track.js';
import fs from 'fs';
import path from 'path';
import { verifyAdminAuth } from './adminAuth.js';
import { computeCatalogSync, writeCatalogFiles } from './catalogSyncEngine.js';

export async function handlePaymentRoutes(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`);
  const pathname = url.pathname;
  const method = req.method;

  // 1. GET /api/payments/status - Gateway status & configuration
  if (pathname === '/api/payments/status' && method === 'GET') {
    const config = getPaymentlyConfig();
    const txns = await getAllTransactions();
    const orders = await getAllOrders();

    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: true,
      gateway: {
        gateway_name: 'Paymently',
        merchant_name: config.merchantName,
        domain: 'azraq.paymently.io',
        base_url: config.baseUrl,
        currency: config.currency,
        has_api_key: Boolean(config.apiKey && config.apiKey.length > 5),
        has_database: Boolean(process.env.DATABASE_URL),
        total_real_transactions: txns.length,
        total_real_orders: orders.length,
        supported_methods: ['bKash', 'Nagad', 'Rocket', 'Upay', 'Visa', 'Mastercard', 'Cash on Delivery'],
        brand_palette: {
          primary: '#0877C9',
          dark: '#062B4F',
          accent: '#50DDF0',
          light: '#F8FCFF'
        }
      }
    }));
    return true;
  }

  // 2. GET /api/payments/transactions - List genuine transactions for Admin Panel (Requires Admin Auth)
  if (pathname === '/api/payments/transactions' && method === 'GET') {
    const auth = verifyAdminAuth(req);
    if (!auth.authenticated) {
      res.statusCode = auth.statusCode || 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: false, code: 'UNAUTHORIZED_ADMIN', error: auth.error }));
      return true;
    }

    const transactions = await getAdminTransactions();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true, transactions }));
    return true;
  }

  // 3. GET /api/orders - List genuine customer orders (Requires Admin Auth)
  if (pathname === '/api/orders' && method === 'GET') {
    const auth = verifyAdminAuth(req);
    if (!auth.authenticated) {
      res.statusCode = auth.statusCode || 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: false, code: 'UNAUTHORIZED_ADMIN', error: auth.error }));
      return true;
    }

    const orders = await getAdminOrders();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true, orders }));
    return true;
  }

  // 3a. POST /api/admin/auth - Authenticate Admin Session
  if (pathname === '/api/admin/auth' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        if (payload.adminKey && !req.headers['x-admin-key'] && !req.headers['authorization']) {
          req.headers['x-admin-key'] = String(payload.adminKey).trim();
        }
        const auth = verifyAdminAuth(req);
        if (!auth.authenticated) {
          res.statusCode = auth.statusCode || 401;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, code: 'UNAUTHORIZED_ADMIN', error: auth.error }));
          return;
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: true, message: 'Administrator session authenticated successfully.' }));
      } catch (err) {
        console.error('[paymentRoutes /api/admin/auth Error]:', err.message);
        const isDbOrStorage = 
          err.code === 'MISSING_DATABASE_CONFIG' ||
          err.code === 'DURABLE_STORAGE_FAILED' ||
          err.code === 'DURABLE_STORAGE_UNAVAILABLE' ||
          err.code === 'DB_CONNECTION_FAILED' ||
          err.message.includes('DATABASE_CONFIGURATION_REQUIRED') ||
          err.message.includes('PostgreSQL') ||
          err.message.includes('DURABLE_STORAGE');

        res.statusCode = isDbOrStorage ? 503 : (err.message.includes('required') ? 400 : 500);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: false,
          code: isDbOrStorage ? 'STORE_CHECKOUT_UNAVAILABLE' : 'CHECKOUT_ERROR',
          error: isDbOrStorage
            ? 'Our checkout system is temporarily unavailable due to scheduled database maintenance. Your cart items are safe. Please try again shortly or contact our store concierge.'
            : (err.message.includes('required') ? err.message : 'An unexpected error occurred while preparing your order. Please try again in a few moments.')
        }));
      }
    });
    return true;
  }

  // 3a-2. POST /api/admin/catalog-sync - Authenticated Automated Supplier Catalog Sync
  if (pathname === '/api/admin/catalog-sync' && method === 'POST') {
    const auth = verifyAdminAuth(req);
    if (!auth.authenticated) {
      res.statusCode = auth.statusCode || 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: false, code: 'UNAUTHORIZED_ADMIN', error: auth.error }));
      return true;
    }

    const MAX_BYTES = 10 * 1024 * 1024;
    let body = '';
    let exceeded = false;
    req.on('data', chunk => {
      if (exceeded) return;
      body += chunk;
      if (Buffer.byteLength(body, 'utf8') > MAX_BYTES) {
        exceeded = true;
      }
    });
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (exceeded) {
        res.statusCode = 413;
        res.end(JSON.stringify({ success: false, code: 'PAYLOAD_TOO_LARGE', error: 'Sync payload exceeds 10 MB limit.' }));
        return;
      }
      try {
        const payload = JSON.parse(body || '{}');
        if (!Array.isArray(payload.products)) {
          res.statusCode = 400;
          res.end(JSON.stringify({ success: false, code: 'INVALID_PAYLOAD', error: 'JSON body must include a products array.' }));
          return;
        }
        const rootDir = process.cwd();
        const centralRaw = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'central_products.json'), 'utf8'));
        const colsRaw = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'collections.json'), 'utf8'));
        const syncResult = computeCatalogSync({
          existingProducts: centralRaw.products || [],
          existingCollections: colsRaw.collections || [],
          incomingProducts: payload.products,
          mode: payload.mode === 'full' ? 'full' : 'delta',
          allowLargeDrop: Boolean(payload.allow_large_drop),
          sourceUrl: payload.source_url || 'admin-api-sync',
        });
        if (!payload.dry_run) {
          writeCatalogFiles(rootDir, syncResult);
        }
        res.end(JSON.stringify({
          success: true,
          dry_run: Boolean(payload.dry_run),
          mode: payload.mode === 'full' ? 'full' : 'delta',
          synced_at: syncResult.report.generated_at,
          metrics: syncResult.report.metrics,
        }));
      } catch (err) {
        res.statusCode = err.code === 'CATALOG_SYNC_SAFETY_GUARD' ? 422 : 400;
        res.end(JSON.stringify({
          success: false,
          code: err.code || 'CATALOG_SYNC_ERROR',
          error: err.message,
        }));
      }
    });
    return true;
  }

  // 3b. POST /api/orders/update-status - Admin Update Order Status
  if (pathname === '/api/orders/update-status' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const auth = verifyAdminAuth(req);
        if (!auth.authenticated) {
          res.statusCode = auth.statusCode || 401;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, code: 'UNAUTHORIZED_ADMIN', error: auth.error }));
          return;
        }

        const payload = JSON.parse(body || '{}');
        const { orderId, status, courierName, courierTrackingId, notes } = payload;
        if (!orderId || !status) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'Order ID and status are required.' }));
          return;
        }

        const updatedOrder = await updateOrderFulfillmentStatus(orderId, status, {
          actorSource: 'ADMIN_PANEL',
          notes: notes || `Admin updated order status to ${status}`,
          courierName,
          courierTrackingId
        });

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: true, order: updatedOrder }));
      } catch (err) {
        res.statusCode = err.message.includes('not found') ? 404 : 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return true;
  }

  // 3c. POST /api/payments/refund - Admin Process Refund
  if (pathname === '/api/payments/refund' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const auth = verifyAdminAuth(req);
        if (!auth.authenticated) {
          res.statusCode = auth.statusCode || 401;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, code: 'UNAUTHORIZED_ADMIN', error: auth.error }));
          return;
        }

        const payload = JSON.parse(body || '{}');
        const { orderId, amount, reason } = payload;
        if (!orderId) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'Order ID is required for refund.' }));
          return;
        }

        const allTxns = await getAllTransactions();
        const txn = allTxns.find(t => t.order_id === orderId);
        
        let providerResult = null;
        const config = getPaymentlyConfig();
        if (config.supportsAutomatedRefund && txn?.gateway_invoice_id) {
          providerResult = await requestPaymentlyRefund({
            orderId,
            invoiceId: txn.gateway_invoice_id,
            transactionId: txn.transaction_id,
            amount: amount ? Number(amount) : Number(txn.amount),
            reason
          });
        } else {
          providerResult = {
            success: false,
            supported: false,
            code: 'AUTOMATED_REFUND_UNSUPPORTED',
            message: 'Payment gateway does not support automated refunds for this merchant account.'
          };
        }

        const refundResult = await processRefund({
          orderId,
          amount: amount !== undefined && amount !== null ? Number(amount) : null,
          reason: reason || 'Customer requested return / refund',
          actorSource: 'ADMIN_PANEL',
          providerResult
        });

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(refundResult));
      } catch (err) {
        let statusCode = 500;
        if (err.code === 'ORDER_NOT_FOUND' || err.message.includes('not found')) statusCode = 404;
        else if (err.code === 'INVALID_REFUND_AMOUNT' || err.code === 'EXCEEDS_CAPTURED_AMOUNT') statusCode = 400;
        else if (err.code === 'GATEWAY_REFUND_REJECTED') statusCode = 502;
        res.statusCode = statusCode;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, code: err.code || 'REFUND_ERROR', error: err.message }));
      }
    });
    return true;
  }

  // 3b. Customer Order Tracking (GET or POST /api/orders/track)
  if (pathname === '/api/orders/track') {
    if (!res.status) {
      res.status = function(code) { this.statusCode = code; return this; };
    }
    if (!res.json) {
      res.json = function(data) { this.setHeader('Content-Type', 'application/json'); this.end(JSON.stringify(data)); return this; };
    }
    if (method === 'GET') {
      req.query = Object.fromEntries(url.searchParams);
      await orderTrackingHandler(req, res);
      return true;
    }
    if (method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', async () => {
        try {
          req.body = JSON.parse(body || '{}');
        } catch (e) {
          req.body = {};
        }
        try {
          await orderTrackingHandler(req, res);
        } catch (err) {
          console.error('[API /api/orders/track Async Error]:', err.message);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: 'Internal Server Error' }));
          }
        }
      });
      return true;
    }
  }

  // 4. POST /api/payments/create - Create verified checkout session (or COD)
  if (pathname === '/api/payments/create' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const { customer, items, deliveryArea, promoCode, paymentMethod, preferredChannel, returnBaseUrl, notes, allowManualFallback } = payload;

        if (!customer) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'Missing customer information.' }));
          return;
        }

        if (paymentMethod === 'COD') {
          const codResult = await createCodCheckoutOrder({
            customer,
            items,
            deliveryArea: deliveryArea || 'inside',
            promoCode: promoCode || null,
            notes: notes || ''
          });
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            success: true,
            mode: 'COD',
            order: codResult.order,
            items: codResult.items
          }));
          return;
        }

        if (paymentMethod === 'MANUAL_PORTAL') {
          const manualResult = await createManualPortalCheckoutOrder({
            customer,
            items,
            deliveryArea: deliveryArea || 'inside',
            promoCode: promoCode || null,
            notes: notes || ''
          });
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(manualResult));
          return;
        }

        const session = await createPaymentlyCheckoutSession({
          customer,
          items,
          deliveryArea: deliveryArea || 'inside',
          promoCode: promoCode || null,
          notes: notes || '',
          preferredChannel: preferredChannel || null,
          returnBaseUrl: returnBaseUrl || null,
          allowManualFallback: allowManualFallback === true
        });

        if (!session.success) {
          const statusMap = {
            'GATEWAY_CREDENTIALS_MISSING': 503,
            'GATEWAY_TIMEOUT': 504,
            'GATEWAY_CONNECTION_FAILED': 502,
            'GATEWAY_UNTRUSTED_URL': 502,
            'GATEWAY_REJECTED': 400
          };
          res.statusCode = statusMap[session.code] || 400;
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(session));
      } catch (err) {
        console.error('[paymentRoutes /api/payments/create Error]:', err.message);
        const isDbOrStorage = 
          err.code === 'MISSING_DATABASE_CONFIG' ||
          err.code === 'DURABLE_STORAGE_FAILED' ||
          err.code === 'DURABLE_STORAGE_UNAVAILABLE' ||
          err.code === 'DB_CONNECTION_FAILED' ||
          err.message.includes('DATABASE_CONFIGURATION_REQUIRED') ||
          err.message.includes('PostgreSQL') ||
          err.message.includes('DURABLE_STORAGE');

        res.statusCode = isDbOrStorage ? 503 : (err.message.includes('required') ? 400 : 500);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: false,
          code: isDbOrStorage ? 'STORE_CHECKOUT_UNAVAILABLE' : 'CHECKOUT_ERROR',
          error: isDbOrStorage
            ? 'Our checkout system is temporarily unavailable due to scheduled database maintenance. Your cart items are safe. Please try again shortly or contact our store concierge.'
            : (err.message.includes('required') ? err.message : 'An unexpected error occurred while preparing your order. Please try again in a few moments.')
        }));
      }
    });
    return true;
  }

  // 5. POST /api/payments/verify - Server-side verification with Paymently
  if (pathname === '/api/payments/verify' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const { invoiceId, checkoutId, manualTrxId, checkoutSnapshot } = payload;

        if (!invoiceId && !checkoutId) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'Invoice ID or Checkout ID is required for verification.' }));
          return;
        }

        const verification = await verifyPaymentlyPayment({
          invoiceId,
          checkoutId,
          manualTrxId,
          checkoutSnapshot: checkoutSnapshot || null
        });

        if (
          !verification.verified && 
          verification.status !== 'PENDING' && 
          verification.status !== 'PENDING_VERIFICATION' &&
          verification.status !== 'PENDING_MANUAL_REVIEW' &&
          verification.status !== 'AWAITING_PAYMENT' &&
          verification.status !== 'AWAITING_TRX_ID'
        ) {
          res.statusCode = 400;
        }

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(verification));
      } catch (err) {
        console.error('[paymentRoutes /api/payments/verify Error]:', err.message);
        const isDbOrStorage = 
          err.code === 'MISSING_DATABASE_CONFIG' ||
          err.code === 'DURABLE_STORAGE_FAILED' ||
          err.code === 'DURABLE_STORAGE_UNAVAILABLE' ||
          err.code === 'DB_CONNECTION_FAILED' ||
          err.message.includes('DATABASE_CONFIGURATION_REQUIRED') ||
          err.message.includes('PostgreSQL') ||
          err.message.includes('DURABLE_STORAGE');

        res.statusCode = isDbOrStorage ? 503 : (err.message.includes('required') ? 400 : 500);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: false,
          code: isDbOrStorage ? 'STORE_CHECKOUT_UNAVAILABLE' : 'CHECKOUT_ERROR',
          error: isDbOrStorage
            ? 'Our checkout system is temporarily unavailable due to scheduled database maintenance. Your cart items are safe. Please try again shortly or contact our store concierge.'
            : (err.message.includes('required') ? err.message : 'An unexpected error occurred while preparing your order. Please try again in a few moments.')
        }));
      }
    });
    return true;
  }

  // 6. POST /api/payments/cancel - Cancel checkout attempt
  if (pathname === '/api/payments/cancel' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const { checkoutId, invoiceId, cancelToken, cancel_token, customerPhone, phone } = payload;

        const cancelResult = await cancelPaymentlyCheckout({
          checkoutId,
          invoiceId,
          cancelToken: cancelToken || cancel_token,
          customerPhone: customerPhone || phone,
          req
        });

        res.statusCode = cancelResult.success ? 200 : (cancelResult.statusCode || 403);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(cancelResult));
      } catch (err) {
        console.error('[paymentRoutes /api/payments/cancel Error]:', err.message);
        const isDbOrStorage = 
          err.code === 'MISSING_DATABASE_CONFIG' ||
          err.code === 'DURABLE_STORAGE_FAILED' ||
          err.code === 'DURABLE_STORAGE_UNAVAILABLE' ||
          err.code === 'DB_CONNECTION_FAILED' ||
          err.message.includes('DATABASE_CONFIGURATION_REQUIRED') ||
          err.message.includes('PostgreSQL') ||
          err.message.includes('DURABLE_STORAGE');

        res.statusCode = isDbOrStorage ? 503 : (err.message.includes('required') ? 400 : 500);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: false,
          code: isDbOrStorage ? 'STORE_CHECKOUT_UNAVAILABLE' : 'CHECKOUT_ERROR',
          error: isDbOrStorage
            ? 'Our checkout system is temporarily unavailable due to scheduled database maintenance. Your cart items are safe. Please try again shortly or contact our store concierge.'
            : (err.message.includes('required') ? err.message : 'An unexpected error occurred while preparing your order. Please try again in a few moments.')
        }));
      }
    });
    return true;
  }

  // 7. POST /api/payments/webhook - Server-to-server IPN notification
  if (pathname === '/api/payments/webhook' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const webhookResult = await handlePaymentlyWebhook(payload, req.headers);

        if (!webhookResult.success) {
          res.statusCode = 400;
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(webhookResult));
      } catch (err) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return true;
  }

  return false;
}
