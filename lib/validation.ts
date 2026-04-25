import { CreateSubscriptionInput, DiscordSessionUser } from "./types";

const transactionPattern = /^[a-zA-Z0-9._:-]{4,80}$/;
const allowedScreenshotTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
const maxScreenshotBytes = 2 * 1024 * 1024;

export function cleanText(value: unknown, maxLength: number) {
  return String(value ?? "")
    .trim()
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .slice(0, maxLength);
}

export function validateSubscriptionInput(body: unknown, user: DiscordSessionUser): CreateSubscriptionInput {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid request body.");
  }

  const record = body as Record<string, unknown>;
  const transactionCode = cleanText(record.transactionCode, 80);
  const note = cleanText(record.note, 400);
  const paymentScreenshot = cleanText(record.paymentScreenshot, 3_000_000);
  const paymentScreenshotName = cleanText(record.paymentScreenshotName, 120) || "payment-screenshot";
  const paymentScreenshotType = cleanText(record.paymentScreenshotType, 40);

  if (transactionCode && !transactionPattern.test(transactionCode)) {
    throw new Error("Use only letters, numbers, dots, dashes, underscores, or colons in the transaction code.");
  }

  if (!allowedScreenshotTypes.has(paymentScreenshotType)) {
    throw new Error("Upload a PNG, JPG, or WebP payment screenshot.");
  }

  const expectedPrefix = `data:${paymentScreenshotType};base64,`;
  if (!paymentScreenshot.startsWith(expectedPrefix)) {
    throw new Error("Upload a valid payment screenshot.");
  }

  const base64 = paymentScreenshot.slice(expectedPrefix.length);
  const estimatedBytes = Math.ceil((base64.length * 3) / 4);
  if (estimatedBytes < 100 || estimatedBytes > maxScreenshotBytes) {
    throw new Error("Payment screenshot must be smaller than 2 MB.");
  }

  return {
    discordId: user.id,
    discordUsername: user.username,
    email: user.email,
    transactionCode,
    note,
    paymentScreenshot,
    paymentScreenshotName,
    paymentScreenshotType
  };
}

export function getAdminSecretFromHeader(headerValue: string | null) {
  const [scheme, token] = (headerValue ?? "").split(" ");
  if (scheme !== "Bearer" || !token) return "";
  return token;
}

export function assertAdmin(secret: string) {
  const expected = process.env.ADMIN_SECRET;
  if (!expected || secret !== expected) {
    throw new Error("Admin access denied.");
  }
}
