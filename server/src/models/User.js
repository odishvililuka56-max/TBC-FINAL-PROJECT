import mongoose from 'mongoose';

const pendingContactChangeSchema = new mongoose.Schema({
  field: { type: String, enum: ['email', 'phone'], required: true },
  value: { type: String, required: true },
  codeHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  deliveryChannel: { type: String, enum: ['email', 'sms'], required: true },
  deliveryDestination: { type: String, required: true },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, default: '', trim: true, maxlength: 30 },
  location: { type: String, default: '', trim: true, maxlength: 200 },
  passwordHash: { type: String, required: true, select: false },
  resetPasswordToken: { type: String, default: null, select: false },
  resetPasswordExpires: { type: Date, default: null, select: false },
  pendingContactChange: { type: pendingContactChangeSchema, default: null, select: false },
  tokenVersion: { type: Number, default: 0, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
  isActive: { type: Boolean, default: true, index: true },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true, collection: 'users' });

userSchema.pre('validate', function () {
  if (this.email) this.email = this.email.toLowerCase().trim();
});
userSchema.index({ createdAt: -1 });
export default mongoose.model('User', userSchema);
