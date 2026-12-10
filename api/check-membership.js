
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const {
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    DISCORD_BOT_TOKEN,
    DISCORD_GUILD_ID
  } = process.env;

  const authorization = req.headers.authorization || "";
  const accessToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!accessToken) {
    return res.status(401).json({ error: "Not logged in" });
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY ||
      !DISCORD_BOT_TOKEN || !DISCORD_GUILD_ID) {
    return res.status(500).json({ error: "Server configuration missing" });
  }

  try {
    const authResponse = await fetch(
      `${SUPABASE_URL}/auth/v1/user`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (!authResponse.ok) {
      return res.status(401).json({ error: "Invalid session" });
    }

    const user = await authResponse.json();

    const discordIdentity = (user.identities || []).find(
      identity => identity.provider === "discord"
    );

    const discordId =
      discordIdentity?.identity_data?.sub ||
      discordIdentity?.provider_id ||
      discordIdentity?.id;

    if (!discordId) {
      return res.status(200).json({
        isMember: false,
        reason: "discord_not_linked"
      });
    }

    const discordResponse = await fetch(
      `https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${discordId}`,
      {
        headers: {
          Authorization: `Bot ${DISCORD_BOT_TOKEN}`
        }
      }
    );

    if (discordResponse.status === 404) {
      return res.status(200).json({ isMember: false });
    }

    if (!discordResponse.ok) {
      return res.status(502).json({
        error: "Discord membership check failed"
      });
    }

    return res.status(200).json({ isMember: true });

  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
};
