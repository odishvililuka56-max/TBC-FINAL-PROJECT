import mongoose from 'mongoose';

const savedBuildSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  input: {
    budget: { type: Number, required: true, min: 1, max: 500000 },
    useCase: { type: String, required: true, maxlength: 30 },
    priority: { type: String, required: true, maxlength: 20 },
    preferredCpu: { type: String, default: '', maxlength: 100 },
    preferredGpu: { type: String, default: '', maxlength: 100 },
    ramGb: { type: Number, default: null },
    storageGb: { type: Number, default: null },
  },
  configuration: { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true, collection: 'savedbuilds' });

savedBuildSchema.index({ owner: 1, createdAt: -1 });
export default mongoose.model('SavedBuild', savedBuildSchema);
