import { createHmac, randomInt } from 'node:crypto';
import { isEmailConfigured, sendContactVerificationEmail } from './email.js';
import { isSmsConfigured, sendContactVerificationSms } from './sms.js';

export const contactVerificationLifetimeMs = 10 * 60 * 1000;
export const maxContactVerificationAttempts = 5;

export function createContactVerificationCode() {
  return randomInt(100000, 1000000).toString();
}

export function hashContactVerificationCode(code) {
  return createHmac('sha256', process.env.JWT_SECRET).update(code).digest('hex');
}

export function isContactVerificationConfigured(field, fallbackEmail) {
  return field === 'email'
    ? isEmailConfigured()
    : isSmsConfigured() || (Boolean(fallbackEmail) && isEmailConfigured());
}

export async function sendContactVerificationCode({ field, value, code, fallbackEmail }) {
  if (field === 'email') {
    await sendContactVerificationEmail({ email: value, code });
    return { channel: 'email', destination: value };
  }

  let smsError = new Error('Twilio SMS configuration is incomplete.');
  if (isSmsConfigured()) {
    try {
      await sendContactVerificationSms({ phone: value, code });
      return { channel: 'sms', destination: value };
    } catch (error) {
      smsError = error;
    }
  }

  if (fallbackEmail && isEmailConfigured()) {
    if (isSmsConfigured()) console.warn('Contact verification SMS failed; using account email fallback.');
    await sendContactVerificationEmail({ email: fallbackEmail, code });
    return { channel: 'email', destination: fallbackEmail };
  }

  throw smsError;
}

export function maskContactDestination(field, value) {
  if (field === 'email') {
    const [localPart, domain] = value.split('@');
    return `${localPart.slice(0, 1)}***@${domain}`;
  }
  return `${'*'.repeat(Math.max(0, value.length - 3))}${value.slice(-3)}`;
}
