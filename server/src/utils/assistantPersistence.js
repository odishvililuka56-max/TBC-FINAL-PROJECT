import mongoose from 'mongoose';
import AssistantConversation from '../models/AssistantConversation.js';
import { HttpError } from './httpError.js';

export const MAX_ASSISTANT_CONVERSATIONS = 50;
export const MAX_ASSISTANT_MESSAGES = 100;
export const MAX_SAVED_BUILDS = 20;

function historyProduct(item) {
  const product = item?.product;
  if (!product) return null;
  return {
    product: {
      _id: product._id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price,
      imageUrl: product.imageUrl,
      slug: product.slug,
      stock: product.stock,
      stockStatus: product.stockStatus,
      priceIsEstimate: product.priceIsEstimate,
      stockIsDemo: product.stockIsDemo,
    },
    reasons: Array.isArray(item.reasons) ? item.reasons.slice(0, 5) : [],
    limitedData: Boolean(item.limitedData),
  };
}

function historyConfiguration(configuration) {
  if (!configuration) return undefined;
  return {
    ...configuration,
    parts: Array.isArray(configuration.parts)
      ? configuration.parts.map(part => ({
        role: part.role,
        product: historyProduct({ product: part.product })?.product,
      })).filter(part => part.product)
      : [],
  };
}

export function assistantHistoryResult(result) {
  return {
    status: result.status,
    message: result.message,
    limitedData: Boolean(result.limitedData),
    ...(result.buildInput ? { buildInput: result.buildInput } : {}),
    ...(result.dataWarnings?.length ? { dataWarnings: result.dataWarnings.slice(0, 5) } : {}),
    ...(result.products?.length ? { products: result.products.map(historyProduct).filter(Boolean) } : {}),
    ...(result.alternatives?.length ? { alternatives: result.alternatives.map(historyProduct).filter(Boolean) } : {}),
    ...(result.configuration ? { configuration: historyConfiguration(result.configuration) } : {}),
    ...(result.alternative ? { alternative: historyConfiguration(result.alternative) } : {}),
    ...(result.items?.length ? {
      items: result.items.slice(0, 4).map(item => ({
        product: historyProduct({ product: item.product })?.product,
        specs: Array.isArray(item.specs) ? item.specs.slice(0, 30) : [],
        advantages: Array.isArray(item.advantages) ? item.advantages.slice(0, 5) : [],
        disadvantages: Array.isArray(item.disadvantages) ? item.disadvantages.slice(0, 5) : [],
        intendedUse: item.intendedUse,
        limitedData: Boolean(item.limitedData),
      })).filter(item => item.product),
    } : {}),
  };
}

export async function persistAssistantTurn({ owner, conversationId, userText, answer, result }) {
  let conversation;
  if (conversationId) {
    if (!mongoose.isValidObjectId(conversationId)) throw new HttpError(400, 'ჩატის ID არასწორია.');
    conversation = await AssistantConversation.findOne({ _id: conversationId, owner });
    if (!conversation) throw new HttpError(404, 'ჩატი ვერ მოიძებნა.');
    if (conversation.messages.length + 2 > MAX_ASSISTANT_MESSAGES) {
      throw new HttpError(409, 'ამ ჩატში შეტყობინებების ლიმიტი ამოიწურა. დაიწყე ახალი ჩატი.');
    }
  } else {
    const count = await AssistantConversation.countDocuments({ owner });
    if (count >= MAX_ASSISTANT_CONVERSATIONS) {
      throw new HttpError(409, 'ჩატების შენახვის ლიმიტი ამოიწურა. წაშალე ძველი ჩატი გასაგრძელებლად.');
    }
    conversation = new AssistantConversation({
      owner,
      title: userText.replace(/\s+/g, ' ').trim().slice(0, 80) || 'ახალი ჩატი',
    });
  }

  conversation.messages.push(
    { role: 'user', text: userText },
    { role: 'assistant', text: answer, result: assistantHistoryResult(result) },
  );
  conversation.messageCount = conversation.messages.length;
  conversation.preview = answer.slice(0, 180);
  await conversation.save();
  return conversation._id;
}
