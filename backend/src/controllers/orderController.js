import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Order, { ORDER_STATUSES, PAYMENT_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import { ApiError, asyncHandler, sendData } from '../utils/api.js';
import { normalizePhone } from '../utils/normalize.js';
import { createWhatsAppUrl } from '../utils/whatsapp.js';

const quantityUnits = { kg: 'g', packet: 'packet', pack_200g: 'pack_200g' };
const nextStatuses = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

function normalizeIndianMobile(value) {
  const digits = normalizePhone(value);
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

function validateCustomer(customer) {
  if (!customer || typeof customer !== 'object') throw new ApiError(400, 'VALIDATION_ERROR', 'Customer details are required.');
  for (const [field, max] of [['fullName', 120], ['mobile', 20]]) {
    if (typeof customer[field] !== 'string' || !customer[field].trim() || customer[field].trim().length > max) {
      throw new ApiError(400, 'VALIDATION_ERROR', `${field} is required and must be ${max} characters or fewer.`);
    }
  }
  const mobile = normalizeIndianMobile(customer.mobile);
  if (!/^\d{10}$/.test(mobile)) throw new ApiError(400, 'VALIDATION_ERROR', 'Enter a valid 10-digit mobile number.');
  const alternateMobile = customer.alternateMobile ? normalizeIndianMobile(customer.alternateMobile) : '';
  if (alternateMobile && !/^\d{10}$/.test(alternateMobile)) throw new ApiError(400, 'VALIDATION_ERROR', 'Enter a valid alternate mobile number.');
  const address = customer.address;
  if (!address || typeof address !== 'object') throw new ApiError(400, 'VALIDATION_ERROR', 'Delivery address is required.');
  for (const field of ['houseStreetArea', 'city', 'state', 'completeAddress']) {
    if (typeof address[field] !== 'string' || !address[field].trim()) throw new ApiError(400, 'VALIDATION_ERROR', `${field} is required.`);
  }
  if (!/^\d{6}$/.test(String(address.pincode || ''))) throw new ApiError(400, 'VALIDATION_ERROR', 'Enter a valid 6-digit pincode.');
  if (address.landmark && (typeof address.landmark !== 'string' || address.landmark.length > 200)) throw new ApiError(400, 'VALIDATION_ERROR', 'Landmark must be 200 characters or fewer.');
  if (customer.notes && (typeof customer.notes !== 'string' || customer.notes.length > 1000)) throw new ApiError(400, 'VALIDATION_ERROR', 'Customer notes must be 1000 characters or fewer.');
  return {
    fullName: customer.fullName.trim(), mobile, alternateMobile,
    address: {
      houseStreetArea: address.houseStreetArea.trim(), landmark: String(address.landmark || '').trim(),
      city: address.city.trim(), state: address.state.trim(), pincode: String(address.pincode),
      completeAddress: address.completeAddress.trim(),
    },
    notes: String(customer.notes || '').trim(),
  };
}

function validateItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) throw new ApiError(400, 'VALIDATION_ERROR', 'Add between 1 and 50 different products.');
  const seen = new Set();
  return items.map(item => {
    if (!item || !mongoose.isValidObjectId(item.productId)) throw new ApiError(400, 'VALIDATION_ERROR', 'Each item must include a valid product ID.');
    const id = String(item.productId);
    if (seen.has(id)) throw new ApiError(400, 'DUPLICATE_ORDER_ITEM', 'Add each product once and adjust its quantity.');
    seen.add(id);
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) throw new ApiError(400, 'VALIDATION_ERROR', 'Product quantities must be positive whole numbers.');
    return { productId: id, quantity: item.quantity };
  });
}

function sameIdempotentPayload(order, customer, requested) {
  const savedCustomer = order.customer;
  const addressFields = ['houseStreetArea', 'landmark', 'city', 'state', 'pincode', 'completeAddress'];
  if (savedCustomer.fullName !== customer.fullName || savedCustomer.mobile !== customer.mobile
    || savedCustomer.alternateMobile !== customer.alternateMobile || savedCustomer.notes !== customer.notes
    || addressFields.some(field => savedCustomer.address[field] !== customer.address[field])
    || order.items.length !== requested.length) return false;
  const savedItems = new Map(order.items.map(item => [String(item.product), item.quantity]));
  return requested.every(item => savedItems.get(item.productId) === item.quantity);
}

function makeOrderId() {
  const day = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  return `MRV-${day}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function confirmation(order, whatsappUrl) {
  return {
    order: {
      id: order.id,
      orderId: order.orderId,
      items: order.items.map(item => ({ productName: item.productName, quantity: item.quantity, unit: item.unit, unitPricePaise: item.unitPricePaise, lineTotalPaise: item.lineTotalPaise })),
      subtotalPaise: order.subtotalPaise,
      deliveryFeePaise: order.deliveryFeePaise,
      totalPaise: order.totalPaise,
      status: order.status,
      createdAt: order.createdAt,
    },
    whatsappUrl,
  };
}

export const createOrder = asyncHandler(async (req, res) => {
  const key = req.get('idempotency-key')?.trim();
  if (key && (key.length < 8 || key.length > 100 || !/^[\w.:=-]+$/.test(key))) throw new ApiError(400, 'INVALID_IDEMPOTENCY_KEY', 'The idempotency key is invalid.');
  const customer = validateCustomer(req.body.customer);
  const requested = validateItems(req.body.items);
  if (key) {
    const existing = await Order.findOne({ idempotencyKey: key });
    if (existing) {
      if (!sameIdempotentPayload(existing, customer, requested)) throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'This checkout key was already used for a different order. Start a new checkout.');
      const settings = await StoreSettings.findOne({ key: 'main' }).lean();
      return sendData(res, confirmation(existing, createWhatsAppUrl(existing, settings || { whatsappNumber: '7694066496' })), 200);
    }
  }
  const settings = await StoreSettings.findOne({ key: 'main' }).lean();
  if (!Number.isSafeInteger(settings?.deliveryFeePaise) || settings.deliveryFeePaise < 0) {
    throw new ApiError(503, 'DELIVERY_NOT_CONFIGURED', 'Checkout is temporarily unavailable until delivery charges are configured.');
  }

  const products = await Product.find({ _id: { $in: requested.map(item => item.productId) }, active: true });
  const byId = new Map(products.map(product => [product.id, product]));
  if (byId.size !== requested.length) throw new ApiError(400, 'PRODUCT_UNAVAILABLE', 'One or more selected products are unavailable. Refresh the shop and try again.');

  let subtotalPaise = 0;
  const items = requested.map(({ productId, quantity }) => {
    const product = byId.get(productId);
    const unit = quantityUnits[product.pricing.type];
    if (!unit) throw new ApiError(400, 'PRODUCT_CONFIGURATION_ERROR', 'A selected product has invalid pricing configuration.');
    const rules = product.quantityRules || { minimum: product.pricing.type === 'kg' ? 50 : 1, step: product.pricing.type === 'kg' ? 50 : 1 };
    if (quantity < rules.minimum || (quantity - rules.minimum) % rules.step !== 0) {
      throw new ApiError(400, 'INVALID_QUANTITY', `This product has a minimum quantity of ${rules.minimum} with increments of ${rules.step}.`);
    }
    const lineTotalPaise = product.pricing.type === 'kg'
      ? Math.round(product.pricePaise * quantity / 1000)
      : product.pricePaise * quantity;
    if (!Number.isSafeInteger(lineTotalPaise) || lineTotalPaise < 0) throw new ApiError(400, 'INVALID_TOTAL', 'The order total is outside the supported range.');
    if (product.inventory.tracked && product.inventory.quantity < quantity) throw new ApiError(409, 'OUT_OF_STOCK', `${product.name} does not have enough stock for that quantity.`);
    subtotalPaise += lineTotalPaise;
    return { product: product._id, productName: product.name, quantity, unit, unitPricePaise: product.pricePaise, lineTotalPaise, tracked: product.inventory.tracked };
  });
  if (!Number.isSafeInteger(subtotalPaise)) throw new ApiError(400, 'INVALID_TOTAL', 'The order total is outside the supported range.');
  const deliveryFeePaise = settings.deliveryFeePaise;
  const totalPaise = subtotalPaise + deliveryFeePaise;
  if (!Number.isSafeInteger(totalPaise)) throw new ApiError(400, 'INVALID_TOTAL', 'The order total is outside the supported range.');

  const orderDocument = {
    orderId: makeOrderId(), idempotencyKey: key || undefined, customer,
    items: items.map(({ tracked, ...item }) => ({ ...item, stockTracked: tracked })),
    subtotalPaise, deliveryFeePaise, totalPaise,
  };
  let order;
  const trackedItems = items.filter(item => item.tracked);
  try {
    if (trackedItems.length) {
      const hello = await mongoose.connection.db.admin().command({ hello: 1 });
      if (!hello.setName && hello.msg !== 'isdbgrid') {
        throw new ApiError(503, 'TRANSACTIONS_REQUIRED', 'Checkout for inventory-tracked products requires MongoDB replica-set transactions. Configure MongoDB as a replica set, then retry.');
      }
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          for (const item of trackedItems) {
            const updated = await Product.findOneAndUpdate(
              { _id: item.product, active: true, 'inventory.tracked': true, 'inventory.quantity': { $gte: item.quantity } },
              { $inc: { 'inventory.quantity': -item.quantity } },
              { new: true, session },
            );
            if (!updated) throw new ApiError(409, 'OUT_OF_STOCK', `${item.productName} does not have enough stock for that quantity.`);
          }
          [order] = await Order.create([orderDocument], { session });
        });
      } catch (error) {
        if (error?.code === 20 || /transaction numbers are only allowed|replica set/i.test(error?.message || '')) {
          throw new ApiError(503, 'TRANSACTIONS_REQUIRED', 'Checkout for inventory-tracked products requires MongoDB replica-set transactions. Configure MongoDB as a replica set, then retry.');
        }
        throw error;
      } finally {
        await session.endSession();
      }
    } else {
      order = await Order.create(orderDocument);
    }
  } catch (error) {
    if (error?.code === 11000 && key) {
      const existing = await Order.findOne({ idempotencyKey: key });
      if (existing) {
        if (!sameIdempotentPayload(existing, customer, requested)) throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'This checkout key was already used for a different order. Start a new checkout.');
        return sendData(res, confirmation(existing, createWhatsAppUrl(existing, settings)), 200);
      }
    }
    throw error;
  }
  return sendData(res, confirmation(order, createWhatsAppUrl(order, settings)), 201);
});

export const trackOrder = asyncHandler(async (req, res) => {
  const orderId = typeof req.body.orderId === 'string' ? req.body.orderId.trim().toUpperCase() : '';
  const mobile = normalizeIndianMobile(req.body.mobileNumber || '');
  if (!orderId || !/^\d{10}$/.test(mobile)) throw new ApiError(400, 'VALIDATION_ERROR', 'Enter a valid order ID and 10-digit mobile number.');
  const order = await Order.findOne({ orderId, 'customer.mobile': mobile }).select('orderId items totalPaise status statusHistory createdAt');
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'We could not find an order with those details. Check them and try again.');
  sendData(res, { order: {
    orderId: order.orderId,
    createdAt: order.createdAt,
    items: order.items.map(({ productName, quantity, unit, lineTotalPaise }) => ({ productName, quantity, unit, lineTotalPaise })),
    totalPaise: order.totalPaise,
    status: order.status,
    statusHistory: order.statusHistory.map(({ status, at }) => ({ status, at })),
  } });
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
  const filter = {};
  if (req.query.status && ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.search) {
    const search = String(req.query.search).trim().slice(0, 100);
    filter.$or = [
      { orderId: { $regex: escapeRegex(search), $options: 'i' } },
      { 'customer.mobile': normalizeIndianMobile(search) || search },
    ];
  }
  const [orders, total] = await Promise.all([
    Order.find(filter).select('-idempotencyKey').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
  ]);
  sendData(res, { orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getAdminOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).select('-idempotencyKey');
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  sendData(res, { order });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const status = req.body.status;
  if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, 'INVALID_ORDER_STATUS', 'Select a supported order status.');
  const current = await Order.findById(req.params.id);
  if (!current) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  if (current.status === status) return sendData(res, { order: current });
  if (!nextStatuses[current.status]?.includes(status)) {
    throw new ApiError(409, 'INVALID_STATUS_TRANSITION', `An order cannot move from ${current.status} to ${status}.`);
  }

  const needsStockRestore = status === 'Cancelled' && current.items.some(item => item.stockTracked && item.product);
  if (!needsStockRestore) {
    const order = await Order.findOneAndUpdate(
      { _id: current._id, status: current.status },
      { $set: { status }, $push: { statusHistory: { status, by: req.admin._id, at: new Date() } } },
      { new: true, runValidators: true },
    );
    if (!order) throw new ApiError(409, 'ORDER_CHANGED', 'This order was changed by another admin. Refresh and try again.');
    return sendData(res, { order });
  }

  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    throw new ApiError(503, 'TRANSACTIONS_REQUIRED', 'Canceling an order with reserved inventory requires MongoDB replica-set transactions. Configure MongoDB as a replica set, then retry.');
  }
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      const currentOrder = await Order.findOne({ _id: current._id, status: current.status }).session(session);
      if (!currentOrder) throw new ApiError(409, 'ORDER_CHANGED', 'This order was changed by another admin. Refresh and try again.');
      for (const item of currentOrder.items) {
        if (item.stockTracked && item.product) {
          const restored = await Product.updateOne(
            { _id: item.product, 'inventory.tracked': true },
            { $inc: { 'inventory.quantity': item.quantity } },
            { session },
          );
          if (restored.matchedCount !== 1) throw new ApiError(409, 'STOCK_RESTORE_FAILED', 'Reserved stock could not be restored; the order remains unchanged.');
        }
      }
      currentOrder.stockRestoredAt = new Date();
      currentOrder.status = status;
      currentOrder.statusHistory.push({ status, by: req.admin._id, at: new Date() });
      await currentOrder.save({ session });
      order = currentOrder;
    });
  } catch (error) {
    if (error?.code === 20 || /transaction numbers are only allowed|replica set/i.test(error?.message || '')) {
      throw new ApiError(503, 'TRANSACTIONS_REQUIRED', 'Canceling an order with reserved inventory requires MongoDB replica-set transactions. Configure MongoDB as a replica set, then retry.');
    }
    throw error;
  } finally {
    await session.endSession();
  }
  sendData(res, { order });
});

export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const paymentStatus = req.body.paymentStatus;
  if (!PAYMENT_STATUSES.includes(paymentStatus)) throw new ApiError(400, 'INVALID_PAYMENT_STATUS', 'Select a supported payment status.');
  const order = await Order.findByIdAndUpdate(req.params.id, { $set: { paymentStatus } }, { new: true, runValidators: true });
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  sendData(res, { order });
});

export const getDashboard = asyncHandler(async (_req, res) => {
  const genuineOrders = { isDemo: { $ne: true } };
  const [totalProducts, activeProducts, orderCounts, demoOrderCount, paidSales] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ active: true }),
    Order.aggregate([{ $match: genuineOrders }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.countDocuments({ isDemo: true }),
    Order.aggregate([{ $match: { ...genuineOrders, paymentStatus: 'paid' } }, { $group: { _id: null, totalPaise: { $sum: '$totalPaise' } } }]),
  ]);
  const counts = Object.fromEntries(orderCounts.map(item => [item._id, item.count]));
  sendData(res, { metrics: {
    totalProducts,
    activeProducts,
    totalOrders: Object.values(counts).reduce((total, count) => total + count, 0),
    pendingOrders: counts.Pending || 0,
    confirmedOrders: counts.Confirmed || 0,
    processingOrders: counts.Processing || 0,
    shippedOrders: counts.Shipped || 0,
    deliveredOrders: counts.Delivered || 0,
    cancelledOrders: counts.Cancelled || 0,
    totalSalesPaise: paidSales[0]?.totalPaise || 0,
    demoOrderCount,
    salesRule: 'Only orders manually marked paid are included; no payment provider is configured.',
  } });
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

