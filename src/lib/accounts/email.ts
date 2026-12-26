import { mailConfigured } from "./config";

export class MailNotConfiguredError extends Error {
  constructor() {
    super("Email sending is not configured on this host.");
    this.name = "MailNotConfiguredError";
  }
}

export class MailSendError extends Error {
  constructor(message = "Could not send the email.") {
    super(message);
    this.name = "MailSendError";
  }
}

export function marketingMailDisabled(): boolean {
  return process.env.MARKETING_MAIL_DISABLED === "1";
}

async function sendMail(opts: {
  to: string;
  subject: string;
  text: string;
  headers?: Record<string, string>;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from || !mailConfigured()) {
    throw new MailNotConfiguredError();
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject: opts.subject,
      text: opts.text,
      ...(opts.headers ? { headers: opts.headers } : {}),
    }),
  });

  if (!res.ok) {
    throw new MailSendError("Could not send the email.");
  }
}

export async function sendVerificationEmail(opts: {
  to: string;
  username: string;
  code: string;
}): Promise<void> {
  await sendMail({
    to: opts.to,
    subject: "Your PokeYield verification code",
    text: [
      `Hi ${opts.username},`,
      "",
      `Your PokeYield verification code is ${opts.code}.`,
      "It expires in 15 minutes.",
      "",
      "If you did not create or update a PokeYield account, you can ignore this email.",
    ].join("\n"),
  });
}

export async function sendPasswordResetEmail(opts: {
  to: string;
  username: string;
  code: string;
}): Promise<void> {
  await sendMail({
    to: opts.to,
    subject: "Your PokeYield password reset code",
    text: [
      `Hi ${opts.username},`,
      "",
      `Your PokeYield password reset code is ${opts.code}.`,
      "It expires in 15 minutes.",
      "",
      "If you did not ask to reset a PokeYield password, you can ignore this email.",
    ].join("\n"),
  });
}

export async function sendPasswordChangeEmail(opts: {
  to: string;
  username: string;
  code: string;
}): Promise<void> {
  await sendMail({
    to: opts.to,
    subject: "Your PokeYield password change code",
    text: [
      `Hi ${opts.username},`,
      "",
      `Your PokeYield password change code is ${opts.code}.`,
      "It expires in 15 minutes.",
      "",
      "If you did not ask to change a PokeYield password, you can ignore this email.",
    ].join("\n"),
  });
}

export async function sendPriceAlertEmail(opts: {
  to: string;
  username: string;
  cardName: string;
  cardUrl: string;
  currentLabel: string;
  reasonLines: string[];
}): Promise<void> {
  await sendMail({
    to: opts.to,
    subject: `PokeYield price alert: ${opts.cardName}`,
    text: [
      `Hi ${opts.username},`,
      "",
      `PokeYield has a price alert for ${opts.cardName}.`,
      ...opts.reasonLines,
      `Current site price: ${opts.currentLabel}.`,
      "",
      opts.cardUrl,
      "",
      "Not financial advice.",
    ].join("\n"),
  });
}

export async function sendMarketingEmail(opts: {
  to: string;
  subject: string;
  text: string;
  unsubscribeUrl: string;
}): Promise<void> {
  if (marketingMailDisabled()) {
    throw new MailSendError("Marketing email sending is turned off.");
  }
  await sendMail({
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    headers: {
      "List-Unsubscribe": `<${opts.unsubscribeUrl}>`,
    },
  });
}

// Receipt emails wait until a purchase or subscription flow exists.
// This project does not take payments yet, so no receipt mail is sent.
