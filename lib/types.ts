export type SubscriptionStatus = "pending" | "approved" | "rejected";

export type Subscription = {
  id: string;
  discordId: string;
  discordUsername: string;
  email: string;
  transactionCode: string;
  note: string;
  paymentScreenshot: string;
  paymentScreenshotName: string;
  paymentScreenshotType: string;
  status: SubscriptionStatus;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
};

export type CreateSubscriptionInput = {
  discordId: string;
  discordUsername: string;
  email: string;
  transactionCode: string;
  note: string;
  paymentScreenshot: string;
  paymentScreenshotName: string;
  paymentScreenshotType: string;
};

export type DiscordSessionUser = {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string;
};
