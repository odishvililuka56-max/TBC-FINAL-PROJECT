import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  text: { type: String, required: true, maxlength: 1000 },
  result: { type: mongoose.Schema.Types.Mixed, default: undefined },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const assistantConversationSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 80 },
  preview: { type: String, default: '', maxlength: 180 },
  messageCount: { type: Number, default: 0, min: 0, max: 100 },
  messages: {
    type: [messageSchema],
    default: [],
    validate: value => value.length <= 100,
  },
}, { timestamps: true, collection: 'assistantconversations' });

assistantConversationSchema.index({ owner: 1, updatedAt: -1 });
export default mongoose.model('AssistantConversation', assistantConversationSchema);
