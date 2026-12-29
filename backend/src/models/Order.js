import mongoose from 'mongoose';

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  productName: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  unit: { type: String, enum: ['g', 'packet', 'pack_200g'], required: true },
  unitPricePaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  lineTotalPaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  stockTracked: { type: Boolean, default: false },
}, { _id: false });

const addressSchema = new mongoose.Schema({
  houseStreetArea: { type: String, required: true, trim: true, maxlength: 300 },
  landmark: { type: String, trim: true, maxlength: 200, default: '' },
  city: { type: String, required: true, trim: true, maxlength: 100 },
  state: { type: String, required: true, trim: true, maxlength: 100 },
  pincode: { type: String, required: true, trim: true, match: /^\d{6}$/ },
  completeAddress: { type: String, required: true, trim: true, maxlength: 1000 },
}, { _id: false });

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, enum: ORDER_STATUSES, required: true },
  at: { type: Date, default: Date.now },
  by: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true, index: true },
  idempotencyKey: { type: String, unique: true, sparse: true, select: false },
  customer: {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    mobile: { type: String, required: true, trim: true, index: true },
    alternateMobile: { type: String, trim: true, default: '' },
    address: { type: addressSchema, required: true },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  items: { type: [orderItemSchema], required: true, validate: value => value.length > 0 },
  subtotalPaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  deliveryFeePaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  totalPaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'pending', index: true },
  status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
  statusHistory: { type: [statusHistorySchema], default: () => [{ status: 'Pending', at: new Date() }] },
  stockRestoredAt: { type: Date, default: null },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true });

orderSchema.index({ createdAt: -1, status: 1 });
orderSchema.index({ orderId: 1, 'customer.mobile': 1 });
export default mongoose.model('Order', orderSchema);
