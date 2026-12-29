import StoreSettings from '../models/StoreSettings.js';
import { ApiError, asyncHandler, sendData } from '../utils/api.js';
import { normalizePhone } from '../utils/normalize.js';

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await StoreSettings.findOne({ key: 'main' }).lean();
  const deliveryFeePaise = settings?.deliveryFeePaise ?? null;
  sendData(res, { settings: {
    businessName: settings?.businessName || 'माँ रेखा अचार एवं पापड़',
    tagline: settings?.tagline || 'घर जैसा स्वाद, शुद्धता का विश्वास',
    whatsappNumber: settings?.whatsappNumber || '7694066496',
    deliveryConfigured: Number.isSafeInteger(deliveryFeePaise) && deliveryFeePaise >= 0,
    deliveryFeePaise,
  } });
});

export const getAdminSettings = asyncHandler(async (_req, res) => {
  const settings = await StoreSettings.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  sendData(res, { settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const update = {};
  for (const field of ['businessName', 'tagline']) {
    if (req.body[field] !== undefined) {
      if (typeof req.body[field] !== 'string' || !req.body[field].trim()) throw new ApiError(400, 'VALIDATION_ERROR', `${field} cannot be empty.`);
      update[field] = req.body[field].trim();
    }
  }
  if (req.body.whatsappNumber !== undefined) {
    const phone = normalizePhone(req.body.whatsappNumber);
    if (!/^\d{10,15}$/.test(phone)) throw new ApiError(400, 'VALIDATION_ERROR', 'Enter a valid WhatsApp number with country code if needed.');
    update.whatsappNumber = phone;
  }
  if (req.body.deliveryFeePaise !== undefined) {
    const fee = req.body.deliveryFeePaise;
    if (fee !== null && (!Number.isSafeInteger(fee) || fee < 0)) throw new ApiError(400, 'VALIDATION_ERROR', 'Delivery fee must be null or a non-negative whole amount in paise.');
    update.deliveryFeePaise = fee;
  }
  if (!Object.keys(update).length) throw new ApiError(400, 'EMPTY_UPDATE', 'Provide at least one store setting to update.');
  const settings = await StoreSettings.findOneAndUpdate({ key: 'main' }, { $set: update, $setOnInsert: { key: 'main' } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
  sendData(res, { settings });
});

