import { mailConfigured } from "./config";

export class MailNotConfiguredError extends Error {
  constructor() {
    super("Email sending is not configured.");
    this.name = "MailNotConfiguredError";
  }
}

export async function sendVerificationEmail(opts: {
  to: string;
  username: string;
  code: string;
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
      subject: "Your PokeYield verification code",
      text: [
        `Hi ${opts.username},`,
        "",
        `Your PokeYield verification code is ${opts.code}.`,
        "It expires in 15 minutes.",
        "",
        "If you did not create a PokeYield account, you can ignore this email.",
      ].join("\n"),
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Could not send the verification email.${detail ? ` ${detail.slice(0, 180)}` : ""}`);
  }
}
