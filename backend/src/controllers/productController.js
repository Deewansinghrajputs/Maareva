import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler, sendData } from '../utils/api.js';
import { slugify } from '../utils/normalize.js';

const pricingTypes = new Set(['kg', 'packet', 'pack_200g']);
const writableFields = ['name', 'slug', 'description', 'descriptionHi', 'descriptionEn', 'category', 'pricePaise', 'pricing', 'quantityRules', 'imageUrl', 'active', 'featured', 'inventory'];

function validateProductInput(input, partial = false) {
  if (!partial || input.name !== undefined) {
    if (typeof input.name !== 'string' || !input.name.trim()) throw new ApiError(400, 'VALIDATION_ERROR', 'Product name is required.');
  }
  if (!partial || input.category !== undefined) {
    if (!mongoose.isValidObjectId(input.category)) throw new ApiError(400, 'VALIDATION_ERROR', 'Select a valid category.');
  }
  if (!partial || input.pricePaise !== undefined) {
    if (!Number.isSafeInteger(input.pricePaise) || input.pricePaise < 0) throw new ApiError(400, 'VALIDATION_ERROR', 'Price must be a non-negative integer amount in paise.');
  }
  if (!partial || input.pricing !== undefined) {
    if (!input.pricing || !pricingTypes.has(input.pricing.type) || typeof input.pricing.unitLabel !== 'string' || !input.pricing.unitLabel.trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Choose a supported pricing type and enter its unit label.');
    }
  }
  if (input.quantityRules !== undefined) {
    const { minimum, step } = input.quantityRules || {};
    if (!Number.isSafeInteger(minimum) || minimum < 1 || !Number.isSafeInteger(step) || step < 1) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Quantity minimum and step must be positive whole numbers.');
    }
  }
  if (input.inventory !== undefined) {
    const { tracked, quantity } = input.inventory || {};
    if (typeof tracked !== 'boolean' || (tracked && (!Number.isSafeInteger(quantity) || quantity < 0)) || (!tracked && quantity != null)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Inventory requires tracked=true with a whole quantity, or tracked=false with quantity=null.');
    }
  }
  if (input.active !== undefined && typeof input.active !== 'boolean') throw new ApiError(400, 'VALIDATION_ERROR', 'Active must be true or false.');
  if (input.featured !== undefined && typeof input.featured !== 'boolean') throw new ApiError(400, 'VALIDATION_ERROR', 'Featured must be true or false.');
  for (const field of ['description', 'descriptionHi', 'descriptionEn']) {
    if (input[field] !== undefined && (typeof input[field] !== 'string' || input[field].length > 2000)) {
      throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be text of 2000 characters or fewer.`);
    }
  }
}

function pickProductInput(body) {
  const selected = Object.fromEntries(writableFields.filter(field => body[field] !== undefined).map(field => [field, body[field]]));
  if (selected.name && !selected.slug) selected.slug = slugify(selected.name);
  if (selected.pricing && selected.quantityRules === undefined) {
    const minimum = selected.pricing.type === 'kg' ? 50 : 1;
    selected.quantityRules = { minimum, step: minimum };
  }
  if (selected.quantityRules) {
    selected.quantityRules = {
      minimum: selected.quantityRules.minimum ?? 50,
      step: selected.quantityRules.step ?? selected.quantityRules.minimum ?? 50,
    };
  }
  return selected;
}

export const listProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
  const limit = Math.max(1, Math.min(48, Number.parseInt(req.query.limit, 10) || 24));
  const filter = { active: true };
  if (req.query.category) {
    const category = await Category.findOne({ slug: String(req.query.category).trim().toLowerCase(), active: true }).select('_id');
    if (!category) return sendData(res, { products: [], pagination: { page, limit, total: 0, pages: 0 } });
    filter.category = category._id;
  }
  if (req.query.search) {
    const term = String(req.query.search).trim().slice(0, 80);
    if (term) filter.$or = [
      { name: { $regex: escapeRegex(term), $options: 'i' } },
      { description: { $regex: escapeRegex(term), $options: 'i' } },
    ];
  }
  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort({ featured: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  sendData(res, { products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getProduct = asyncHandler(async (req, res) => {
  const identity = mongoose.isValidObjectId(req.params.id)
    ? { _id: req.params.id }
    : { slug: req.params.id };
  const product = await Product.findOne({ ...identity, active: true }).populate('category', 'name slug');
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  sendData(res, { product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const input = pickProductInput(req.body);
  validateProductInput(input);
  const category = await Category.findOne({ _id: input.category, active: true });
  if (!category) throw new ApiError(400, 'INVALID_CATEGORY', 'Select an active category.');
  const product = await Product.create(input);
  await product.populate('category', 'name slug');
  sendData(res, { product }, 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const input = pickProductInput(req.body);
  if (Object.keys(input).length === 0) throw new ApiError(400, 'EMPTY_UPDATE', 'Provide at least one product field to update.');
  validateProductInput(input, true);
  if (input.category && !await Category.exists({ _id: input.category, active: true })) throw new ApiError(400, 'INVALID_CATEGORY', 'Select an active category.');
  const product = await Product.findByIdAndUpdate(req.params.id, { $set: input }, { new: true, runValidators: true }).populate('category', 'name slug');
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  sendData(res, { product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { $set: { active: false } }, { new: true });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  sendData(res, { product });
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

