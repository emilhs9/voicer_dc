require("dotenv").config();
const EventEmitter = require("events");
EventEmitter.defaultMaxListeners = 300;

const { Client } = require("discord.js-selfbot-v13");

const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.CHANNEL_ID;

const tokens = [];
let i = 1;
while (process.env[`TOKEN_${i}`]) {
  tokens.push(process.env[`TOKEN_${i}`]);
  i++;
}

if (tokens.length === 0) { console.error("❌  Heç bir token tapılmadı!"); process.exit(1); }
if (!GUILD_ID || !CHANNEL_ID) { console.error("❌  GUILD_ID və ya CHANNEL_ID tapılmadı!"); process.exit(1); }

console.log(`🚀  ${tokens.length} hesab başladılır...`);

function startAccount(token, index) {
  const label = `[Hesab-${index + 1}]`;
  let destroyed = false;
  let intervalId;

  const client = new Client({ checkUpdate: false, readyStatus: false });
  client.setMaxListeners(50);

  async function joinVoice() {
    if (destroyed) return;
    try {
      const guild = client.guilds.cache.get(GUILD_ID)
        || await client.guilds.fetch(GUILD_ID).catch(() => null);

      if (!guild) {
        console.log(`${label} ❌  Server tapılmadı, 15san sonra...`);
        setTimeout(joinVoice, 15000);
        return;
      }

      await guild.channels.fetch(CHANNEL_ID).catch(() => null);
      const channel = guild.channels.cache.get(CHANNEL_ID);

      if (!channel || channel.type !== "GUILD_VOICE") {
        console.log(`${label} ❌  Səs kanalı tapılmadı.`);
        setTimeout(joinVoice, 15000);
        return;
      }

      const voiceState = guild.voiceStates.cache.get(client.user.id);
      if (voiceState && voiceState.channelId === CHANNEL_ID) {
        return; // Zaten səsdədir
      }

      console.log(`${label} 🔊  Qoşulur: #${channel.name}`);
      await client.voice.joinChannel(channel, { selfDeaf: true, selfMute: true });
      console.log(`${label} ✅  Səs kanalındadır!`);
    } catch (err) {
      if (err.message.includes("15 seconds")) {
        console.log(`${label} ⏳  Discord API yükləndi (Timeout), arxa planda dərhal təkrar yoxlanılır...`);
      } else {
        console.error(`${label} ❌  ${err.message}`);
      }
      setTimeout(joinVoice, 5000);
    }
  }

  client.on("voiceStateUpdate", (oldState, newState) => {
    if (destroyed) return;
    if (oldState.member?.id === client.user?.id) {
      if (!newState.channelId || newState.channelId !== CHANNEL_ID) {
        console.log(`${label} ⚠️   Kəsildi və ya atıldı, dərhal yenidən qoşulur...`);
        // 1 saniyə belə kəsinti olmaması üçün çox qısa müddətdə (500ms) yenidən qoşulur
        setTimeout(joinVoice, 500);
      }
    }
  });

  client.once("ready", async () => {
    console.log(`${label} 🟢  Giriş: ${client.user.tag}`);
    setTimeout(joinVoice, 2000);

    // Hər 1 saatdan bir (3600000 ms) yoxlayır
    intervalId = setInterval(() => {
      if (destroyed) return;
      try {
        const guild = client.guilds.cache.get(GUILD_ID);
        if (!guild) return;
        const voiceState = guild.voiceStates.cache.get(client.user.id);
        if (!voiceState || voiceState.channelId !== CHANNEL_ID) {
          console.log(`${label} 🔄 Saatlıq yoxlanış: Səsdə deyil, qoşulur...`);
          joinVoice();
        }
      } catch (err) {}
    }, 3600000);
  });

  client.on("error", (err) => {
    console.error(`${label} Xəta: ${err.message}`);
  });

  client.login(token).catch((err) => {
    console.error(`${label} ❌  Login xətası: ${err.message}`);
  });

  return {
    stop: () => {
      destroyed = true;
      if (intervalId) clearInterval(intervalId);
      try { client.destroy(); } catch (_) {}
    }
  };
}

const accounts = [];
tokens.forEach((token, idx) => {
  setTimeout(() => {
    accounts.push(startAccount(token, idx));
  }, idx * 4000);
});

process.on("SIGINT", () => {
  console.log("\n🛑  Dayandırılır...");
  accounts.forEach(a => a.stop());
  process.exit(0);
});
