import mongoose from 'mongoose';

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  brand: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1, max: 20 },
  unitPrice: { type: Number, required: true, min: 0 },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: { type: [orderItemSchema], required: true, validate: v => v.length > 0 },
  customer: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
  },
  subtotal: { type: Number, required: true, min: 0 },
  deliveryFee: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: [...ORDER_STATUSES, 'completed'], default: 'pending', index: true },
  paymentMethod: { type: String, enum: ['cash_on_delivery', 'bank_transfer'], default: 'cash_on_delivery' },
  note: { type: String, default: '', maxlength: 500 },
  idempotencyKey: { type: String, required: true, maxlength: 100, select: false },
  requestHash: { type: String, required: true, select: false },
}, { timestamps: true, collection: 'orders' });

orderSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
export default mongoose.model('Order', orderSchema);
