import dotenv from 'dotenv';
dotenv.config();

const num = (v: string | undefined, d: number) => (v ? Number(v) : d);
const bool = (v: string | undefined, d: boolean) =>
  v === undefined ? d : v.toLowerCase() === 'true';

export const env = {
  port: num(process.env.PORT, 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  sendDelayMs: num(process.env.SEND_DELAY_MS, 250),
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: num(process.env.SMTP_PORT, 587),
    secure: bool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    fromName: process.env.SMTP_FROM_NAME ?? 'Spectent',
    fromEmail: process.env.SMTP_FROM_EMAIL ?? process.env.SMTP_USER ?? '',
  },
};

export const hasDefaultSmtp = () =>
  !!(env.smtp.host && env.smtp.user && env.smtp.pass);
