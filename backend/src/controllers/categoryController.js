import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler, sendData } from '../utils/api.js';
import { slugify } from '../utils/normalize.js';

export const listCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ active: true }).sort({ sortOrder: 1, name: 1 });
  sendData(res, { categories });
});

export const adminListCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
  sendData(res, { categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  if (!name) throw new ApiError(400, 'VALIDATION_ERROR', 'Category name is required.');
  const slug = typeof req.body.slug === 'string' && req.body.slug.trim() ? slugify(req.body.slug) : slugify(name);
  if (!slug) throw new ApiError(400, 'VALIDATION_ERROR', 'Category slug is invalid.');
  const category = await Category.create({ name, slug, description: req.body.description || '', sortOrder: Number.isSafeInteger(req.body.sortOrder) ? req.body.sortOrder : 0 });
  sendData(res, { category }, 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.name !== undefined) {
    if (typeof req.body.name !== 'string' || !req.body.name.trim()) throw new ApiError(400, 'VALIDATION_ERROR', 'Category name cannot be empty.');
    update.name = req.body.name.trim();
  }
  if (req.body.slug !== undefined) update.slug = slugify(req.body.slug);
  if (req.body.description !== undefined) update.description = String(req.body.description).trim();
  if (req.body.active !== undefined) {
    if (typeof req.body.active !== 'boolean') throw new ApiError(400, 'VALIDATION_ERROR', 'Active must be true or false.');
    update.active = req.body.active;
  }
  if (req.body.sortOrder !== undefined) {
    if (!Number.isSafeInteger(req.body.sortOrder)) throw new ApiError(400, 'VALIDATION_ERROR', 'Sort order must be a whole number.');
    update.sortOrder = req.body.sortOrder;
  }
  if (!Object.keys(update).length) throw new ApiError(400, 'EMPTY_UPDATE', 'Provide at least one category field to update.');
  const category = await Category.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
  if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
  sendData(res, { category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
  const productsExist = await Product.exists({ category: category._id });
  if (productsExist) throw new ApiError(409, 'CATEGORY_IN_USE', 'Move or remove the category products before deleting this category.');
  await category.deleteOne();
  sendData(res, { deleted: true });
});

