import nodemailer from 'nodemailer';
import { fileURLToPath } from 'node:url';

const requiredEmailVariables = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM', 'APP_URL'];
const devshopLogoPath = fileURLToPath(new URL('../assets/devshop-logo.png', import.meta.url));
const emailBrandLogo = '<div style="background:#050a12;padding:14px;text-align:center;border-radius:8px"><img src="cid:devshop-logo" alt="DevShop — Build Your Setup" style="display:inline-block;width:220px;max-width:100%;height:auto"></div>';
const createBrandLogoAttachment = () => [{ filename: 'devshop-logo.png', path: devshopLogoPath, cid: 'devshop-logo' }];

export function isEmailConfigured() {
  const port = Number(process.env.SMTP_PORT);
  let validAppUrl = false;
  try {
    const appUrl = new URL(process.env.APP_URL);
    validAppUrl = ['http:', 'https:'].includes(appUrl.protocol);
  } catch {
    validAppUrl = false;
  }
  return requiredEmailVariables.every(name => Boolean(process.env[name]?.trim()))
    && ['true', 'false'].includes((process.env.SMTP_SECURE || '').toLowerCase())
    && Number.isInteger(port)
    && port > 0
    && port <= 65535
    && validAppUrl;
}

function escapeHtml(value = '') {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export async function sendPasswordResetEmail({ email, name, token }) {
  if (!isEmailConfigured()) throw new Error('Email configuration is incomplete.');
  const resetUrl = new URL(`/reset-password/${encodeURIComponent(token)}`, process.env.APP_URL).toString();
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE.toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const greeting = name ? `გამარჯობა, ${escapeHtml(name)}` : 'გამარჯობა';
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'DevShop — პაროლის აღდგენა',
    text: `DevShop\n\n${greeting},\n\nპაროლის აღსადგენად გახსენით ეს ბმული: ${resetUrl}\n\nბმული ვადაგასულია 15 წუთში. თუ ეს მოთხოვნა თქვენ არ გაგიკეთებიათ, შეგიძლიათ ეს ელფოსტა უგულებელყოთ.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:32px auto;padding:32px;border:1px solid #e5eaf1;border-radius:12px;color:#172338">${emailBrandLogo}<p>${greeting},</p><p>დააჭირეთ ღილაკს პაროლის აღსადგენად:</p><p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:13px 22px;background:#2269ba;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold">პაროლის აღდგენა</a></p><p>ან გახსენით ეს ბმული:</p><p><a href="${escapeHtml(resetUrl)}">${escapeHtml(resetUrl)}</a></p><p>ბმული ვადაგასულია 15 წუთში.</p><p>თუ პაროლის აღდგენა თქვენ არ მოგთხოვეთ, შეგიძლიათ ეს ელფოსტა უგულებელყოთ.</p></div>`,
    attachments: createBrandLogoAttachment(),
  });
}

export async function sendContactVerificationEmail({ email, code }) {
  if (!isEmailConfigured()) throw new Error('Email configuration is incomplete.');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE.toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'DevShop — ელფოსტის შეცვლის კოდი',
    text: `DevShop\n\nელფოსტის მისამართის შესაცვლელად გამოიყენეთ ეს კოდი: ${code}\n\nკოდი მოქმედებს 10 წუთის განმავლობაში. თუ ეს ცვლილება თქვენ არ მოგითხოვიათ, უგულებელყავით ეს წერილი.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:32px auto;padding:32px;border:1px solid #e5eaf1;border-radius:12px;color:#172338">${emailBrandLogo}<p>ელფოსტის მისამართის შესაცვლელად შეიყვანეთ დადასტურების კოდი:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>კოდი მოქმედებს 10 წუთის განმავლობაში.</p><p>თუ ეს ცვლილება თქვენ არ მოგითხოვიათ, უგულებელყავით ეს წერილი.</p></div>`,
    attachments: createBrandLogoAttachment(),
  });
}
