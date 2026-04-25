export async function assignDiscordRole(discordUserId: string) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;
  const roleId = process.env.DISCORD_ROLE_ID;

  if (!botToken || !guildId || !roleId) {
    throw new Error("Discord role assignment is not configured.");
  }

  const response = await fetch(
    `https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}/roles/${roleId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json"
      },
      cache: "no-store"
    }
  );

  if (response.status === 204) {
    return;
  }

  const text = await response.text();
  throw new Error(`Discord rejected role assignment (${response.status}). ${text}`);
}

export async function assertDiscordGuildMember(discordUserId: string) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!botToken || !guildId) {
    return;
  }

  const response = await fetch(
    `https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}`,
    {
      headers: {
        Authorization: `Bot ${botToken}`
      },
      cache: "no-store"
    }
  );

  if (response.status === 200) {
    return;
  }

  if (response.status === 404) {
    throw new Error("Join the Discord server before submitting payment.");
  }

  throw new Error(`Could not verify Discord server membership (${response.status}).`);
}
