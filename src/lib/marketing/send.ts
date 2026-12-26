import { marketingMailDisabled, sendMarketingEmail } from "../accounts/email";
import { mailConfigured } from "../accounts/config";
import { readMeta } from "../data/store";
import { buildMembershipEmail, buildWeeklyEmail } from "./digest";
import { loadWeekChanges } from "./moves";
import {
  listMembershipRecipients,
  listWeeklyRecipients,
  markMembershipSent,
  markWeeklySent,
  type MarketingRecipient,
} from "./preferences";
import { isoWeekKey, unsubscribeUrl } from "./site";

export type MarketingSendResult = {
  dryRun: boolean;
  weekKey: string;
  weeklyEligible: number;
  weeklySent: number;
  weeklySkipped: number;
  weeklyFailed: number;
  membershipEligible: number;
  membershipSent: number;
  membershipSkipped: number;
  membershipFailed: number;
};

function canSendMarketing(): boolean {
  return mailConfigured() && !marketingMailDisabled();
}

async function deliver(
  recipient: MarketingRecipient,
  email: { subject: string; text: string },
): Promise<"sent" | "skipped" | "failed"> {
  if (!canSendMarketing()) return "skipped";
  try {
    await sendMarketingEmail({
      to: recipient.email,
      subject: email.subject,
      text: email.text,
      unsubscribeUrl: unsubscribeUrl(recipient.unsubscribeToken),
    });
    return "sent";
  } catch {
    return "failed";
  }
}

export async function sendMarketingEmails(now = new Date()): Promise<MarketingSendResult> {
  const weekKey = isoWeekKey(now);
  const dryRun = !canSendMarketing();
  const asOf = readMeta().generatedAt || now.toISOString();
  const weekChanges = dryRun ? new Map<string, number>() : await loadWeekChanges(asOf);

  const weeklyRecipients = await listWeeklyRecipients();
  let weeklySent = 0;
  let weeklySkipped = 0;
  let weeklyFailed = 0;
  for (const recipient of weeklyRecipients) {
    if (recipient.weeklyKey === weekKey) {
      weeklySkipped += 1;
      continue;
    }
    const email = buildWeeklyEmail({
      name: recipient.name,
      unsubscribeToken: recipient.unsubscribeToken,
      weekChanges,
    });
    const result = await deliver(recipient, email);
    if (result === "sent") {
      await markWeeklySent(recipient, weekKey);
      weeklySent += 1;
    } else if (result === "skipped") {
      weeklySkipped += 1;
    } else {
      weeklyFailed += 1;
    }
  }

  const membershipRecipients = await listMembershipRecipients(now);
  let membershipSent = 0;
  let membershipSkipped = 0;
  let membershipFailed = 0;
  for (const recipient of membershipRecipients) {
    const email = buildMembershipEmail({
      name: recipient.name,
      unsubscribeToken: recipient.unsubscribeToken,
    });
    const result = await deliver(recipient, email);
    if (result === "sent") {
      await markMembershipSent(recipient, now);
      membershipSent += 1;
    } else if (result === "skipped") {
      membershipSkipped += 1;
    } else {
      membershipFailed += 1;
    }
  }

  return {
    dryRun,
    weekKey,
    weeklyEligible: weeklyRecipients.length,
    weeklySent,
    weeklySkipped,
    weeklyFailed,
    membershipEligible: membershipRecipients.length,
    membershipSent,
    membershipSkipped,
    membershipFailed,
  };
}
