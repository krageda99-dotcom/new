# Supscripe

Supscripe is a responsive subscription page for Discord communities. Members sign in with Discord, pay through a protected eSewa QR, submit their payment details, and an admin manually approves the request. On approval, the server securely calls Discord and assigns the configured role.

## How it works

1. Member logs in with Discord.
2. Supscripe stores a signed private session and uses Discord's verified user ID.
3. Member scans the protected eSewa QR and uploads a payment screenshot. The transaction code and note are optional.
4. Admin opens the private slug URL, enters `ADMIN_SECRET`, verifies the payment manually, and clicks approve.
5. The Vercel API uses `DISCORD_BOT_TOKEN` privately on the server to add `DISCORD_ROLE_ID` to that member in `DISCORD_GUILD_ID`.

This does not need a 24/7 bot host for role assignment. Vercel runs the secure approval API only when the admin approves.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Local development stores requests in `.data/subscriptions.json` when no Postgres URL is configured. Vercel serverless storage is not permanent, so production should use Neon or another Postgres database.

## Discord setup

1. Go to the Discord Developer Portal and create an application.
2. In OAuth2, add this redirect URL:
   - Local: `http://localhost:3000/api/auth/discord/callback`
   - Vercel: `https://your-domain.com/api/auth/discord/callback`
3. Copy the OAuth client ID into `DISCORD_CLIENT_ID`.
4. Copy the OAuth client secret into `DISCORD_CLIENT_SECRET`.
5. Add a bot user.
6. Copy the bot token into `DISCORD_BOT_TOKEN`.
7. Invite the bot to your server with the `Manage Roles` permission.
8. In Discord server settings, move the bot's highest role above the paid role it will assign.
9. Enable Developer Mode in Discord, then copy:
   - Server ID into `DISCORD_GUILD_ID`
   - Paid role ID into `DISCORD_ROLE_ID`

Security note: do not give the bot Administrator permission. It only needs Manage Roles, and it can only manage roles below its own top role.

## Vercel deployment

1. Push this project to GitHub.
2. Import it in Vercel.
3. Add environment variables from `.env.example`.
4. Add Neon from the Vercel Marketplace, or connect another Postgres database, and make sure `POSTGRES_URL` is present.
5. Set `NEXT_PUBLIC_APP_URL` to your production URL.
6. Deploy.
7. Replace `private/esewa-qr.svg` with your real eSewa QR image. Keep the filename as `esewa-qr.svg`, or update the image path in `app/api/qr/route.ts`.
8. Payment screenshots are stored with each subscription request. The current upload limit is 2 MB for PNG, JPG, or WebP images.

Your private admin URL is:

```text
/manage/<ADMIN_SLUG>
```

## Admin security checklist

- Rotate your Discord bot token immediately if it was ever pasted into a file or chat.
- Use a long random `ADMIN_SECRET`.
- Use a hard-to-guess `ADMIN_SLUG`; do not link it publicly.
- Use a long random `COOKIE_SECRET`.
- Keep `DISCORD_BOT_TOKEN` only in Vercel environment variables.
- Keep `DISCORD_CLIENT_SECRET` only in Vercel environment variables.
- Never expose the bot token in the browser or GitHub.
- Give the Discord bot only `Manage Roles`.
- Keep the paid role below the bot role.
- Verify eSewa payments manually before approving.
- Rotate the bot token immediately if it is ever leaked.
