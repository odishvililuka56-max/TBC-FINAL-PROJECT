import twilio from 'twilio';

const isE164PhoneNumber = value => /^\+[1-9]\d{7,14}$/.test(value || '');

export function isSmsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim()
    && process.env.TWILIO_AUTH_TOKEN?.trim()
    && isE164PhoneNumber(process.env.TWILIO_FROM_NUMBER?.trim()),
  );
}

export async function sendContactVerificationSms({ phone, code }) {
  if (!isSmsConfigured()) throw new Error('Twilio configuration is incomplete.');
  const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  await client.messages.create({
    body: `DevShop: ნომრის შეცვლის კოდი ${code}. კოდი მოქმედებს 10 წუთის განმავლობაში.`,
    from: process.env.TWILIO_FROM_NUMBER,
    to: phone,
  });
}
