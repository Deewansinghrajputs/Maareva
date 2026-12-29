import { Router } from 'express';
import { createProduct, deleteProduct, updateProduct } from '../controllers/productController.js';
import { adminListCategories, createCategory, deleteCategory, updateCategory } from '../controllers/categoryController.js';
import { getDashboard, getAdminOrder, listAdminOrders, updateOrderStatus, updatePaymentStatus } from '../controllers/orderController.js';
import { getAdminSettings, updateSettings } from '../controllers/settingsController.js';
import { saveProductImage, uploadProductImage } from '../controllers/uploadController.js';
import { createAdmin } from '../controllers/authController.js';
import { requireAdmin } from '../middleware/auth.js';
import { verifyAdminOrigin } from '../middleware/origin.js';
import { asyncHandler } from '../utils/api.js';

const router = Router();
router.use(requireAdmin, verifyAdminOrigin);

router.get('/dashboard', getDashboard);
router.post('/admins', createAdmin);
router.post('/uploads/product-image', uploadProductImage, saveProductImage);

router.get('/products', asyncHandler(async (req, res) => {
  const Product = (await import('../models/Product.js')).default;
  const products = await Product.find().populate('category', 'name slug').sort({ createdAt: -1 });
  const { sendData } = await import('../utils/api.js');
  sendData(res, { products });
}));
router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

router.get('/categories', adminListCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/orders', listAdminOrders);
router.get('/orders/:id', getAdminOrder);
router.patch('/orders/:id/status', updateOrderStatus);
router.patch('/orders/:id/payment-status', updatePaymentStatus);

router.get('/settings', getAdminSettings);
router.put('/settings', updateSettings);

export default router;
