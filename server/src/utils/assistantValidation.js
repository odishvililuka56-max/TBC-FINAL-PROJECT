import mongoose from 'mongoose';
import { PRODUCT_CATEGORIES } from '../models/Product.js';
import { ASSISTANT_PRIORITIES, ASSISTANT_USE_CASES } from './assistantEngine.js';
import { HttpError } from './httpError.js';

const MAX_BUDGET = 500000;

export function assertAssistantBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'მოთხოვნის მონაცემები არასწორია.');
  }
}

export function validateAssistantBudget(value, { required = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new HttpError(400, 'მიუთითეთ ბიუჯეტი.');
    return;
  }
  if (!['number', 'string'].includes(typeof value)) {
    throw new HttpError(400, 'ბიუჯეტი რიცხვი უნდა იყოს.');
  }
  const budget = Number(value);
  if (!Number.isFinite(budget) || budget <= 0 || budget > MAX_BUDGET) {
    throw new HttpError(400, `ბიუჯეტი უნდა იყოს 0-ზე მეტი და ${MAX_BUDGET}-ზე ნაკლები ან ტოლი.`);
  }
}

export function validateAssistantPreferences(body) {
  if (body.category !== undefined && body.category !== 'ALL' && !PRODUCT_CATEGORIES.includes(body.category)) {
    throw new HttpError(400, 'პროდუქტის კატეგორია არასწორია.');
  }
  if (body.useCase !== undefined && !ASSISTANT_USE_CASES.includes(body.useCase)) {
    throw new HttpError(400, 'გამოყენების ტიპი არასწორია.');
  }
  if (body.priority !== undefined && !ASSISTANT_PRIORITIES.includes(body.priority)) {
    throw new HttpError(400, 'პრიორიტეტი არასწორია.');
  }
  if (body.brand !== undefined && (typeof body.brand !== 'string' || body.brand.length > 80)) {
    throw new HttpError(400, 'ბრენდის დასახელება მაქსიმუმ 80 სიმბოლო უნდა იყოს.');
  }
  if (body.requirements !== undefined) {
    const requirements = Array.isArray(body.requirements) ? body.requirements : [body.requirements];
    if (requirements.length > 10 || requirements.some(item => typeof item !== 'string' || item.length > 80)) {
      throw new HttpError(400, 'მოთხოვნები უნდა შეიცავდეს მაქსიმუმ 10 ტექსტურ პირობას, თითოეული 80 სიმბოლომდე.');
    }
  }
}

export function parseAssistantBuildInput(body) {
  validateAssistantBudget(body.budget, { required: true });
  validateAssistantPreferences(body);

  for (const field of ['preferredCpu', 'preferredGpu']) {
    if (body[field] !== undefined && (typeof body[field] !== 'string' || body[field].length > 100)) {
      throw new HttpError(400, `${field} უნდა იყოს ტექსტი მაქსიმუმ 100 სიმბოლომდე.`);
    }
  }
  for (const [field, min, max] of [['ramGb', 4, 512], ['storageGb', 32, 100000]]) {
    const value = body[field];
    if (value !== undefined && (typeof value === 'boolean' || !Number.isInteger(Number(value)) || Number(value) < min || Number(value) > max)) {
      throw new HttpError(400, `${field} უნდა იყოს ${min}-დან ${max}-მდე მთელი რიცხვი.`);
    }
  }

  return {
    budget: Number(body.budget),
    useCase: body.useCase || 'gaming',
    priority: body.priority || 'balanced',
    preferredCpu: typeof body.preferredCpu === 'string' ? body.preferredCpu.replace(/[\u0000-\u001f<>]/g, '').trim() : '',
    preferredGpu: typeof body.preferredGpu === 'string' ? body.preferredGpu.replace(/[\u0000-\u001f<>]/g, '').trim() : '',
    ...(body.ramGb !== undefined ? { ramGb: Number(body.ramGb) } : {}),
    ...(body.storageGb !== undefined ? { storageGb: Number(body.storageGb) } : {}),
  };
}

export function validateSavedBuildName(value) {
  if (value !== undefined && (typeof value !== 'string' || value.trim().length > 80)) {
    throw new HttpError(400, 'Build-ის სახელი უნდა იყოს ტექსტი მაქსიმუმ 80 სიმბოლომდე.');
  }
}

export function validateComparisonIds(productIds) {
  if (!Array.isArray(productIds) || productIds.length < 2 || productIds.length > 4
    || productIds.some(id => typeof id !== 'string' || !mongoose.isValidObjectId(id))) {
    throw new HttpError(400, 'შედარებისთვის მიუთითეთ 2–4 სწორი პროდუქტის ID.');
  }
  const ids = [...new Set(productIds)];
  if (ids.length !== productIds.length) throw new HttpError(400, 'შედარების სიაში ერთი და იგივე პროდუქტი მეორდება.');
  return ids;
}
