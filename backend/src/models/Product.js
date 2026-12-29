import mongoose from 'mongoose';

const pricingSchema = new mongoose.Schema({
  type: { type: String, enum: ['kg', 'packet', 'pack_200g'], required: true },
  unitLabel: { type: String, required: true, trim: true, maxlength: 50 },
}, { _id: false });

const inventorySchema = new mongoose.Schema({
  tracked: { type: Boolean, default: false },
  quantity: { type: Number, min: 0, default: null },
}, { _id: false });

const quantityRulesSchema = new mongoose.Schema({
  minimum: { type: Number, min: 1, default: 50, validate: Number.isSafeInteger },
  step: { type: Number, min: 1, default: 50, validate: Number.isSafeInteger },
}, { _id: false });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  descriptionHi: { type: String, trim: true, maxlength: 2000, default: '' },
  descriptionEn: { type: String, trim: true, maxlength: 2000, default: '' },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  pricePaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  pricing: { type: pricingSchema, required: true },
  quantityRules: { type: quantityRulesSchema, default: undefined },
  imageUrl: { type: String, trim: true, default: '' },
  active: { type: Boolean, default: true, index: true },
  inventory: { type: inventorySchema, default: () => ({ tracked: false, quantity: null }) },
  featured: { type: Boolean, default: false, index: true },
}, { timestamps: true });

productSchema.index({ active: 1, category: 1, createdAt: -1 });
productSchema.index({ active: 1, featured: 1, createdAt: -1 });
productSchema.virtual('inStock').get(function inStock() {
  return !this.inventory?.tracked || this.inventory.quantity > 0;
});
function normalizeProductOutput(_document, value) {
  if (!value.quantityRules) {
    const minimum = value.pricing?.type === 'kg' ? 50 : 1;
    value.quantityRules = { minimum, step: minimum };
  }
  return value;
}
productSchema.set('toJSON', { virtuals: true, transform: normalizeProductOutput });
productSchema.set('toObject', { virtuals: true, transform: normalizeProductOutput });

export default mongoose.model('Product', productSchema);
