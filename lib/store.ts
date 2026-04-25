import { promises as fs } from "fs";
import path from "path";
import { CreateSubscriptionInput, Subscription, SubscriptionStatus } from "./types";

const dataDir = path.join(process.cwd(), ".data");
const dataFile = path.join(dataDir, "subscriptions.json");

function hasPostgres() {
  return Boolean(process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL_NON_POOLING);
}

async function postgresSql() {
  const postgres = (await import("postgres")).default;
  return postgres(process.env.POSTGRES_URL!, {
    max: 1,
    ssl: "require"
  });
}

async function ensurePostgresTable() {
  const sql = await postgresSql();
  await sql`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      discord_id TEXT NOT NULL,
      discord_username TEXT NOT NULL,
      email TEXT NOT NULL,
      transaction_code TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      payment_screenshot TEXT NOT NULL DEFAULT '',
      payment_screenshot_name TEXT NOT NULL DEFAULT '',
      payment_screenshot_type TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      approved_at TEXT
    )
  `;
  await sql`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS payment_screenshot TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS payment_screenshot_name TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS payment_screenshot_type TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_transaction_code_key`;
}

function fromRow(row: Record<string, string | null>): Subscription {
  return {
    id: row.id ?? "",
    discordId: row.discord_id ?? "",
    discordUsername: row.discord_username ?? "",
    email: row.email ?? "",
    transactionCode: row.transaction_code ?? "",
    note: row.note ?? "",
    paymentScreenshot: row.payment_screenshot ?? "",
    paymentScreenshotName: row.payment_screenshot_name ?? "",
    paymentScreenshotType: row.payment_screenshot_type ?? "",
    status: (row.status ?? "pending") as SubscriptionStatus,
    createdAt: row.created_at ?? "",
    updatedAt: row.updated_at ?? "",
    approvedAt: row.approved_at ?? undefined
  };
}

async function readLocal(): Promise<Subscription[]> {
  try {
    const content = await fs.readFile(dataFile, "utf8");
    return JSON.parse(content) as Subscription[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeLocal(subscriptions: Subscription[]) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(subscriptions, null, 2), "utf8");
}

export async function createSubscription(input: CreateSubscriptionInput) {
  const now = new Date().toISOString();
  const subscription: Subscription = {
    id: crypto.randomUUID(),
    ...input,
    status: "pending",
    createdAt: now,
    updatedAt: now
  };

  if (hasPostgres()) {
    await ensurePostgresTable();
    const sql = await postgresSql();
    const result = await sql<[]>`
      INSERT INTO subscriptions (
        id, discord_id, discord_username, email, transaction_code, note, payment_screenshot,
        payment_screenshot_name, payment_screenshot_type, status, created_at, updated_at
      )
      VALUES (
        ${subscription.id}, ${subscription.discordId}, ${subscription.discordUsername}, ${subscription.email},
        ${subscription.transactionCode}, ${subscription.note}, ${subscription.paymentScreenshot},
        ${subscription.paymentScreenshotName}, ${subscription.paymentScreenshotType}, ${subscription.status}, ${subscription.createdAt},
        ${subscription.updatedAt}
      )
      RETURNING *
    `;
    return fromRow(result[0] as Record<string, string | null>);
  }

  const subscriptions = await readLocal();
  if (input.transactionCode && subscriptions.some((item) => item.transactionCode === input.transactionCode)) {
    throw new Error("This transaction code has already been submitted.");
  }

  subscriptions.unshift(subscription);
  await writeLocal(subscriptions);
  return subscription;
}

export async function listSubscriptions() {
  if (hasPostgres()) {
    await ensurePostgresTable();
    const sql = await postgresSql();
    const result = await sql`SELECT * FROM subscriptions ORDER BY created_at DESC`;
    return result.map((row) => fromRow(row as Record<string, string | null>));
  }

  return readLocal();
}

export async function getSubscription(id: string) {
  if (hasPostgres()) {
    await ensurePostgresTable();
    const sql = await postgresSql();
    const result = await sql`SELECT * FROM subscriptions WHERE id = ${id} LIMIT 1`;
    if (!result[0]) throw new Error("Subscription request not found.");
    return fromRow(result[0] as Record<string, string | null>);
  }

  const subscription = (await readLocal()).find((item) => item.id === id);
  if (!subscription) throw new Error("Subscription request not found.");
  return subscription;
}

export async function updateSubscriptionStatus(id: string, status: SubscriptionStatus) {
  const now = new Date().toISOString();
  const approvedAt = status === "approved" ? now : undefined;

  if (hasPostgres()) {
    await ensurePostgresTable();
    const sql = await postgresSql();
    const result = await sql<[]>`
      UPDATE subscriptions
      SET status = ${status}, updated_at = ${now}, approved_at = ${approvedAt ?? null}
      WHERE id = ${id}
      RETURNING *
    `;
    if (!result[0]) throw new Error("Subscription request not found.");
    return fromRow(result[0] as Record<string, string | null>);
  }

  const subscriptions = await readLocal();
  const index = subscriptions.findIndex((item) => item.id === id);
  if (index === -1) throw new Error("Subscription request not found.");

  subscriptions[index] = {
    ...subscriptions[index],
    status,
    updatedAt: now,
    approvedAt
  };
  await writeLocal(subscriptions);
  return subscriptions[index];
}
