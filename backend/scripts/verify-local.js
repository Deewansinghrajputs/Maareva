import { randomUUID } from 'node:crypto';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { connectDatabase } from '../src/config/database.js';
import mongoose from 'mongoose';

const uri = new URL(env.mongoUri);
const host = uri.hostname.replace(/^\[|\]$/g, '').toLowerCase();
if (!['localhost', '127.0.0.1', '::1'].includes(host) && !host.endsWith('.localhost')) {
  throw new Error('verify:local refuses to run unless MONGODB_URI points to loopback.');
}
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment before verification.');
}

let server;
let cookie;
let categoryId;
let productId;
let categorySlug;
const origin = env.frontendOrigin.split(',')[0].trim();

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

async function check(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  await connectDatabase();
  const adminExists = await mongoose.connection.collection('admins').countDocuments();
  if (!adminExists) throw new Error('No admin exists; run `npm run admin:create` before API verification.');
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));

  const bootstrap = await request('/admin/bootstrap-status');
  await check(bootstrap.response.ok && bootstrap.data.data?.enabled === false, 'Bootstrap must be disabled after the initial admin exists.');

  const unauthorized = await request('/admin/products');
  await check(unauthorized.response.status === 401, 'Admin product API must reject unauthenticated requests.');

  const login = await request('/admin/login', { method: 'POST', body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  await check(login.response.ok && login.data.success, 'Admin login failed.');
  const cookies = login.response.headers.getSetCookie?.() || [login.response.headers.get('set-cookie')].filter(Boolean);
  const cookieHeader = cookies[0] || '';
  cookie = cookieHeader.split(';', 1)[0];
  await check(Boolean(cookie) && /httponly/i.test(cookieHeader) && /samesite=/i.test(cookieHeader), 'Login did not set a properly configured HttpOnly session cookie.');
  if (env.cookieSecure) await check(/;\s*secure(?:;|$)/i.test(cookieHeader), 'Secure cookie flag is missing.');

  const me = await request('/admin/me');
  await check(me.response.ok && me.data.data?.admin?.email, 'Authenticated admin session could not be read.');

  const suffix = randomUUID();
  categorySlug = `codex-check-${suffix}`;
  const categoryResult = await request('/admin/categories', { method: 'POST', body: { name: `Temporary verification ${suffix}`, slug: categorySlug } });
  categoryId = categoryResult.data?.data?.category?._id;
  await check(categoryResult.response.status === 201 && categoryId, 'Temporary category creation failed.');
  const updatedCategory = await request(`/admin/categories/${categoryId}`, { method: 'PUT', body: { description: 'Temporary verification only.', sortOrder: 9999 } });
  await check(updatedCategory.response.ok && updatedCategory.data.data.category.description === 'Temporary verification only.', 'Temporary category update failed.');

  const productSlug = `codex-check-product-${suffix}`;
  const productResult = await request('/admin/products', {
    method: 'POST',
    body: {
      name: `Temporary verification product ${suffix}`,
      slug: productSlug,
      category: categoryId,
      pricePaise: 0,
      pricing: { type: 'kg', unitLabel: 'per kg' },
      quantityRules: { minimum: 50, step: 50 },
      description: 'Temporary verification record.',
      imageUrl: '',
      active: true,
      featured: false,
      inventory: { tracked: false, quantity: null },
    },
  });
  productId = productResult.data?.data?.product?._id;
  await check(productResult.response.status === 201 && productId, 'Temporary product creation failed.');
  const updatedProduct = await request(`/admin/products/${productId}`, { method: 'PUT', body: { description: 'Updated temporary verification record.' } });
  await check(updatedProduct.response.ok && updatedProduct.data.data.product.description === 'Updated temporary verification record.', 'Temporary product update failed.');

  const slugLookup = await request(`/products/${encodeURIComponent(productSlug)}`);
  await check(slugLookup.response.ok && slugLookup.data.data?.product?._id === productId, 'Public product lookup by slug failed.');

  const dashboard = await request('/admin/dashboard');
  const metrics = dashboard.data.data?.metrics;
  await check(dashboard.response.ok && Number.isInteger(metrics?.totalProducts) && Number.isInteger(metrics?.activeProducts)
    && Number.isInteger(metrics?.processingOrders) && Number.isInteger(metrics?.cancelledOrders), 'Dashboard metric contract is incomplete.');

  const settings = await request('/settings/public');
  await check(settings.response.ok && typeof settings.data.data?.settings?.deliveryConfigured === 'boolean', 'Public delivery configuration contract is incomplete.');
  if (!settings.data.data.settings.deliveryConfigured) {
    const checkout = await request('/orders', { method: 'POST', body: {
      customer: {
        fullName: 'Verification Only', mobile: '0000000000', alternateMobile: '',
        address: { houseStreetArea: 'Temporary', landmark: '', city: 'Temporary', state: 'Temporary', pincode: '000000', completeAddress: 'Temporary verification request.' },
        notes: '',
      },
      items: [{ productId, quantity: 50 }],
    } });
    await check(checkout.response.status === 503 && checkout.data.error?.code === 'DELIVERY_NOT_CONFIGURED', 'Checkout must be blocked while delivery fee is unset.');
  }

  const deactivated = await request(`/admin/products/${productId}`, { method: 'DELETE' });
  await check(deactivated.response.ok && deactivated.data.data?.product?.active === false, 'Temporary product could not be deactivated.');
  productId = null;
  const hiddenProduct = await request(`/products/${encodeURIComponent(productSlug)}`);
  await check(hiddenProduct.response.status === 404, 'Inactive product must not be public.');

  const inactiveCategory = await request(`/admin/categories/${categoryId}`, { method: 'PUT', body: { active: false } });
  await check(inactiveCategory.response.ok && inactiveCategory.data.data?.category?.active === false, 'Temporary category could not be deactivated.');
  categoryId = null;

  const logout = await request('/admin/logout', { method: 'POST' });
  await check(logout.response.ok, 'Admin logout failed.');
  cookie = undefined;
  const afterLogout = await request('/admin/me');
  await check(afterLogout.response.status === 401, 'Admin cookie remained authorized after logout.');

  console.log('Local API verification passed: bootstrap lock, admin auth/cookie, protected route, temporary category/product CRUD, slug lookup, and dashboard metrics.');
  console.log(`No order was created. Delivery setting was only read${settings?.data?.data?.settings?.deliveryConfigured ? '; checkout check skipped because a fee is configured' : '; checkout correctly rejected while unset'}. Temporary catalog records were deactivated.`);
} catch (error) {
  console.error(`Local API verification failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (server) {
    if (productId) await request(`/admin/products/${productId}`, { method: 'DELETE' }).catch(() => {});
    if (categoryId) await request(`/admin/categories/${categoryId}`, { method: 'PUT', body: { active: false } }).catch(() => {});
    await new Promise(resolve => server.close(resolve));
  }
  await mongoose.disconnect();
}
