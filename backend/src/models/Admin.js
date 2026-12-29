import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema({
  name: { type: String, trim: true, maxlength: 120, default: '' },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  active: { type: Boolean, default: true, index: true },
  bootstrapClaim: { type: Boolean, default: false, select: false },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true });

adminSchema.index({ bootstrapClaim: 1 }, { unique: true, partialFilterExpression: { bootstrapClaim: true } });

export default mongoose.model('Admin', adminSchema);
