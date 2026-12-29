import { randomBytes, randomUUID } from 'node:crypto';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const configuredUri = new URL(process.env.MONGODB_URI || '');
const configuredHost = configuredUri.hostname.replace(/^\[|\]$/g, '').toLowerCase();
if (!['localhost', '127.0.0.1', '::1'].includes(configuredHost) && !configuredHost.endsWith('.localhost')) {
  throw new Error('verify:isolated refuses to run unless MONGODB_URI points to loopback.');
}

const databaseName = `maareva_verify_${randomUUID().replaceAll('-', '')}`;
configuredUri.pathname = `/${databaseName}`;
process.env.MONGODB_URI = configuredUri.toString();
process.env.ADMIN_BOOTSTRAP_TOKEN = randomBytes(32).toString('hex');

const [{ default: app }, { connectDatabase }, { default: Category }, { default: Product }, { default: Order }] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/database.js'),
  import('../src/models/Category.js'),
  import('../src/models/Product.js'),
  import('../src/models/Order.js'),
]);

const origin = process.env.FRONTEND_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173';
const email = `admin-${randomUUID()}@verification.invalid`;
const password = `Verify-${randomBytes(20).toString('hex')}`;
let server;
let cookie = '';

function check(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
    method,
    headers: {
      Origin: origin,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  return { response, data };
}

try {
  await connectDatabase();
  check(mongoose.connection.name === databaseName, 'Verification refused an unexpected database name.');
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));

  const open = await request('/admin/bootstrap-status');
  check(open.response.ok && open.data.data?.enabled === true, 'One-time setup should be enabled in the isolated database.');
  const unauthorized = await request('/admin/dashboard');
  check(unauthorized.response.status === 401, 'Protected admin routes must reject unauthenticated requests.');

  const token = process.env.ADMIN_BOOTSTRAP_TOKEN;
  const mismatch = await request('/admin/bootstrap', {
    method: 'POST',
    headers: { 'X-Admin-Bootstrap-Token': token },
    body: { name: 'Verification Admin', email, password, confirmPassword: `${password}wrong` },
  });
  check(mismatch.response.status === 400, 'Bootstrap must reject a mismatched confirmation.');

  const signup = await request('/admin/bootstrap', {
    method: 'POST',
    headers: { 'X-Admin-Bootstrap-Token': token },
    body: { name: 'Verification Admin', email, password, confirmPassword: password },
  });
  check(signup.response.status === 201 && signup.data.data?.admin?.name === 'Verification Admin', 'Secure initial admin signup failed.');
  const signupCookies = signup.response.headers.getSetCookie?.() || [signup.response.headers.get('set-cookie')].filter(Boolean);
  const signupCookie = signupCookies[0] || '';
  check(/httponly/i.test(signupCookie) && /samesite=/i.test(signupCookie), 'Signup did not issue a secure session cookie.');
  cookie = signupCookie.split(';', 1)[0];
  const statusClosed = await request('/admin/bootstrap-status');
  check(statusClosed.data.data?.enabled === false, 'Initial setup remained open after the first admin was created.');
  const secondBootstrap = await request('/admin/bootstrap', {
    method: 'POST',
    headers: { 'X-Admin-Bootstrap-Token': token },
    body: { name: 'Second Admin', email: `second-${randomUUID()}@verification.invalid`, password, confirmPassword: password },
  });
  check(secondBootstrap.response.status === 409, 'Initial setup must reject additional public signup after bootstrap.');

  const me = await request('/admin/me');
  check(me.response.ok && me.data.data?.admin?.email === email, 'Bootstrap login cookie did not persist the admin session.');
  const invalidLogin = await request('/admin/login', { method: 'POST', body: { email, password: 'incorrect-password' } });
  check(invalidLogin.response.status === 401, 'Invalid credentials should be rejected.');
  const login = await request('/admin/login', { method: 'POST', body: { email, password } });
  check(login.response.ok, 'Valid admin login failed.');
  const loginCookies = login.response.headers.getSetCookie?.() || [login.response.headers.get('set-cookie')].filter(Boolean);
  cookie = (loginCookies[0] || '').split(';', 1)[0];

  const secondAdmin = await request('/admin/admins', {
    method: 'POST',
    body: { name: 'Second Verification Admin', email: `second-${randomUUID()}@verification.invalid`, password: `${password}2`, confirmPassword: `${password}2` },
  });
  check(secondAdmin.response.status === 201, 'Authenticated admin should be able to create another admin.');

  const category = await request('/admin/categories', {
    method: 'POST',
    body: { name: 'Verification category', slug: `verify-${randomUUID()}` },
  });
  check(category.response.status === 201, 'Category creation through the API failed.');
  const product = await request('/admin/products', {
    method: 'POST',
    body: {
      name: 'Verification product', slug: `verify-${randomUUID()}`,
      category: category.data.data.category._id, pricePaise: 28000,
      pricing: { type: 'kg', unitLabel: 'per kg' }, quantityRules: { minimum: 50, step: 50 },
      inventory: { tracked: false, quantity: null }, active: true,
    },
  });
  check(product.response.status === 201, 'Product creation through the API failed.');

  await request('/admin/settings', { method: 'GET' });
  const settings = await request('/admin/settings', { method: 'PUT', body: { deliveryFeePaise: 0 } });
  check(settings.response.ok && settings.data.data?.settings?.deliveryFeePaise === 0, 'Isolated verification delivery setting failed.');
  const customer = {
    fullName: 'Verification Customer', mobile: '0000000000', alternateMobile: '',
    address: { houseStreetArea: 'Verification only', landmark: '', city: 'Test City', state: 'Test State', pincode: '000000', completeAddress: 'Synthetic verification address.' },
    notes: 'TEST ONLY. No real delivery.',
  };
  const items = [{ productId: product.data.data.product._id, quantity: 500 }];
  const idempotencyKey = `verify-${randomUUID()}`;
  const placed = await request('/orders', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: { customer, items } });
  check(placed.response.status === 201 && placed.data.data?.order?.totalPaise === 14000 && placed.data.data?.whatsappUrl, 'Database-backed checkout failed.');
  const duplicate = await request('/orders', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: { customer, items } });
  check(duplicate.response.status === 200 && duplicate.data.data.order.orderId === placed.data.data.order.orderId, 'Checkout idempotency did not return the original order.');
  const orderId = placed.data.data.order.orderId;
  const trackBefore = await request('/orders/track', { method: 'POST', body: { orderId, mobileNumber: customer.mobile } });
  check(trackBefore.response.ok && trackBefore.data.data?.order?.status === 'Pending' && !trackBefore.data.data.order.customer, 'Public order tracking failed or exposed customer data.');

  const invalidTransition = await request(`/admin/orders/${placed.data.data.order.id}/status`, { method: 'PATCH', body: { status: 'Shipped' } });
  check(invalidTransition.response.status === 409, 'Order status transition guard did not reject a skipped state.');
  const confirmation = await request(`/admin/orders/${placed.data.data.order.id}/status`, { method: 'PATCH', body: { status: 'Confirmed' } });
  check(confirmation.response.ok, 'Valid order status transition failed.');
  const trackAfter = await request('/orders/track', { method: 'POST', body: { orderId, mobileNumber: customer.mobile } });
  check(trackAfter.response.ok && trackAfter.data.data?.order?.status === 'Confirmed', 'Tracking did not show the latest order status.');
  const paid = await request(`/admin/orders/${placed.data.data.order.id}/payment-status`, { method: 'PATCH', body: { paymentStatus: 'paid' } });
  check(paid.response.ok, 'Payment status update failed.');
  const dashboard = await request('/admin/dashboard');
  check(dashboard.response.ok && dashboard.data.data.metrics.totalSalesPaise === 14000, 'Dashboard sales aggregation is incorrect.');

  const tracked = await request('/admin/products', { method: 'GET' });
  const trackedProduct = await request(`/admin/products/${product.data.data.product._id}`, {
    method: 'PUT',
    body: { inventory: { tracked: true, quantity: 1000 } },
  });
  check(tracked.response.ok && trackedProduct.response.ok, 'Could not prepare tracked-stock verification product.');
  const stockFailure = await request('/orders', { method: 'POST', body: { customer, items: [{ productId: product.data.data.product._id, quantity: 50 }] } });
  check(stockFailure.response.status === 503 && stockFailure.data.error?.code === 'TRANSACTIONS_REQUIRED', 'Tracked checkout should fail clearly on standalone MongoDB.');
  const stockAfter = await Product.findById(product.data.data.product._id).lean();
  check(stockAfter.inventory.quantity === 1000, 'Tracked checkout changed stock without a transaction.');

  await request('/admin/logout', { method: 'POST' });
  cookie = '';
  check((await request('/admin/me')).response.status === 401, 'Logout did not revoke the cookie session.');
  await mongoose.disconnect();
  await connectDatabase();
  check(await Order.countDocuments({ orderId }) === 1, 'Order did not persist after reconnecting to MongoDB.');

  console.log('Isolated MongoDB workflow passed: guarded signup, login/logout, protected admin creation, product/category APIs, order persistence/idempotency, WhatsApp link, private tracking/status update, sales metrics, and standalone stock-transaction guard.');
  console.log('All records are confined to a newly created local verification database; no existing database was modified or dropped.');
} catch (error) {
  console.error(`Isolated verification failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (server) await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect().catch(() => {});
}
