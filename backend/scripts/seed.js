import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/database.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';
import StoreSettings from '../src/models/StoreSettings.js';

const categories = [
  { name: 'Papad & Other Products', slug: 'papad-other-products', sortOrder: 1 },
  { name: 'Achar & Chutney', slug: 'achar-chutney', sortOrder: 2 },
  { name: 'Vrat Special Atta', slug: 'vrat-special-atta', sortOrder: 3 },
];

const products = [
  { name: 'मूंग/चना पापड़', category: 'papad-other-products', rupees: 280, pricing: { type: 'kg', unitLabel: 'per kg' }, quantityRules: { minimum: 50, step: 50 } },
  { name: 'मूंग बड़ी', category: 'papad-other-products', rupees: 70, pricing: { type: 'packet', unitLabel: 'per packet' }, quantityRules: { minimum: 1, step: 1 } },
  { name: 'मक्का पापड़', category: 'papad-other-products', rupees: 270, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'चावल पापड़', category: 'papad-other-products', rupees: 270, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'ज्वार पापड़', category: 'papad-other-products', rupees: 270, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'आलू पापड़', category: 'papad-other-products', rupees: 320, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'आलू-साबूदाना कुलई', category: 'papad-other-products', rupees: 350, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'चावल कुलई', category: 'papad-other-products', rupees: 350, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'पापड़ कतरण', category: 'papad-other-products', rupees: 230, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'नींबू-मिर्ची मिक्स अचार', category: 'achar-chutney', rupees: 220, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'नींबू अचार', category: 'achar-chutney', rupees: 300, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'नींबू चटनी', category: 'achar-chutney', rupees: 300, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'कैरी अचार (खट्टा-मीठा, मूंगफली तेल युक्त)', category: 'achar-chutney', rupees: 400, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'कैरी का खट्टा अचार', category: 'achar-chutney', rupees: 350, pricing: { type: 'kg', unitLabel: 'per kg' } },
  { name: 'राजगिरा आटा', category: 'vrat-special-atta', rupees: 65, pricing: { type: 'pack_200g', unitLabel: 'per 200 grams' }, quantityRules: { minimum: 1, step: 1 }, description: 'शुद्ध, घर की चक्की में पिसा हुआ।', descriptionHi: 'शुद्ध, घर की चक्की में पिसा हुआ।', descriptionEn: 'Pure, ground in a home flour mill.' },
  { name: 'सिंघाड़ा आटा', category: 'vrat-special-atta', rupees: 75, pricing: { type: 'pack_200g', unitLabel: 'per 200 grams' }, quantityRules: { minimum: 1, step: 1 } },
];

try {
  await connectDatabase();
  for (const category of categories) {
    await Category.updateOne({ slug: category.slug }, { $setOnInsert: category }, { upsert: true });
  }
  const categoryDocs = await Category.find({ slug: { $in: categories.map(category => category.slug) } }).select('_id slug');
  const categoryIds = new Map(categoryDocs.map(category => [category.slug, category._id]));
  for (const item of products) {
    await Product.updateOne({ slug: slugFor(item.name) }, {
      $setOnInsert: {
        name: item.name,
        slug: slugFor(item.name),
        description: item.description || '',
        descriptionHi: item.descriptionHi || '',
        descriptionEn: item.descriptionEn || '',
        category: categoryIds.get(item.category),
        pricePaise: item.rupees * 100,
        pricing: item.pricing,
        quantityRules: item.quantityRules || { minimum: 50, step: 50 },
        imageUrl: '',
        active: true,
        inventory: { tracked: false, quantity: null },
      },
    }, { upsert: true });
    if (item.descriptionEn) {
      await Product.updateOne({ slug: slugFor(item.name), descriptionEn: { $in: [null, ''] } }, { $set: { descriptionEn: item.descriptionEn } });
    }
    if (item.descriptionHi) {
      await Product.updateOne({ slug: slugFor(item.name), descriptionHi: { $in: [null, ''] } }, { $set: { descriptionHi: item.descriptionHi } });
    }
  }
  await StoreSettings.updateOne({ key: 'main' }, { $setOnInsert: {
    key: 'main',
    businessName: 'माँ रेखा अचार एवं पापड़',
    tagline: 'घर जैसा स्वाद, शुद्धता का विश्वास',
    whatsappNumber: '7694066496',
    deliveryFeePaise: null,
  } }, { upsert: true });
  console.log(`Seeded ${categories.length} categories and ${products.length} products. Existing admin edits were preserved.`);
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

function slugFor(value) {
  return value.normalize('NFKD').toLowerCase().trim().replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-+|-+$/g, '');
}
