import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/database.js';
import Order from '../src/models/Order.js';
import Product from '../src/models/Product.js';
import StoreSettings from '../src/models/StoreSettings.js';

const demoOrderId = 'MRV-DEMO-0001';

try {
  await connectDatabase();
  const settings = await StoreSettings.findOne({ key: 'main' }).lean();
  if (!Number.isSafeInteger(settings?.deliveryFeePaise) || settings.deliveryFeePaise < 0) {
    throw new Error('Demo order not created: set an explicit delivery fee in admin settings first.');
  }
  const existing = await Order.findOne({ orderId: demoOrderId });
  if (existing) {
    if (!existing.isDemo) throw new Error('Demo order ID is already used by a non-demo order; no data was changed.');
    console.log('Demo order already exists; no changes made.');
  } else {
    const product = await Product.findOne({ slug: slugFor('नींबू अचार'), active: true });
    if (!product) throw new Error('Demo order not created: run the catalog seed and ensure नींबू अचार is active.');
    const quantity = product.pricing.type === 'kg' ? 500 : 1;
    const unit = product.pricing.type === 'kg' ? 'g' : product.pricing.type === 'packet' ? 'packet' : 'pack_200g';
    const lineTotalPaise = product.pricing.type === 'kg' ? Math.round(product.pricePaise * quantity / 1000) : product.pricePaise;
    const subtotalPaise = lineTotalPaise;
    const totalPaise = subtotalPaise + settings.deliveryFeePaise;
    if (!Number.isSafeInteger(totalPaise)) throw new Error('Demo order not created: configured total is outside supported range.');
    await Order.create({
      orderId: demoOrderId,
      isDemo: true,
      customer: {
        fullName: 'Demo Customer',
        mobile: '0000000000',
        alternateMobile: '',
        address: { houseStreetArea: 'Demo Only', landmark: '', city: 'Demo City', state: 'Demo State', pincode: '000000', completeAddress: 'Synthetic demo address; not a real delivery.' },
        notes: 'DEMO ORDER. Do not process or deliver.',
      },
      items: [{ product: product._id, productName: product.name, quantity, unit, unitPricePaise: product.pricePaise, lineTotalPaise, stockTracked: false }],
      subtotalPaise,
      deliveryFeePaise: settings.deliveryFeePaise,
      totalPaise,
      paymentStatus: 'pending',
      status: 'Pending',
    });
    console.log('Created idempotent demo order MRV-DEMO-0001 from current database product price and configured delivery fee.');
  }
} catch (error) {
  if (error?.code === 11000) {
    const existing = await Order.findOne({ orderId: demoOrderId }).catch(() => null);
    if (existing?.isDemo) {
      console.log('Demo order already exists; no changes made.');
    } else {
      console.error(`Demo order seeding failed: ${error.message}`);
      process.exitCode = 1;
    }
  } else {
  console.error(`Demo order seeding failed: ${error.message}`);
  process.exitCode = 1;
  }
} finally {
  await mongoose.disconnect();
}

function slugFor(value) {
  return value.normalize('NFKD').toLowerCase().trim().replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-+|-+$/g, '');
}
