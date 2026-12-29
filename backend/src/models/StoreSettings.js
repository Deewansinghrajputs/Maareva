import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'main', unique: true, required: true },
  businessName: { type: String, default: 'माँ रेखा अचार एवं पापड़', trim: true },
  tagline: { type: String, default: 'घर जैसा स्वाद, शुद्धता का विश्वास', trim: true },
  whatsappNumber: { type: String, default: '7694066496', trim: true },
  deliveryFeePaise: {
    type: Number,
    default: null,
    min: 0,
    validate: { validator: value => value === null || Number.isSafeInteger(value), message: 'Delivery fee must be a whole number of paise.' },
  },
}, { timestamps: true });

export default mongoose.model('StoreSettings', storeSettingsSchema);
