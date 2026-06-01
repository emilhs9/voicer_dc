const EventEmitter = require("events");
EventEmitter.defaultMaxListeners = 300;
const { Client } = require("discord.js-selfbot-v13");

class VoiceManager extends EventEmitter {
  constructor(guildId, channelId) {
    super();
    this.guildId = guildId;
    this.channelId = channelId;
    // Map to keep track of accounts: token -> { client, destroyed, intervalId, status, label }
    this.accounts = new Map();
  }

  /**
   * Səsə qoşulma məntiqi
   */
  async _joinVoice(token) {
    const account = this.accounts.get(token);
    if (!account || account.destroyed) return;
    
    const client = account.client;
    const label = account.label;

    try {
      const guild = client.guilds.cache.get(this.guildId) || await client.guilds.fetch(this.guildId).catch(() => null);

      if (!guild) {
        this.emit('log', `${label} ❌ Server tapılmadı, 15san sonra...`);
        setTimeout(() => this._joinVoice(token), 15000);
        return;
      }

      await guild.channels.fetch(this.channelId).catch(() => null);
      const channel = guild.channels.cache.get(this.channelId);

      if (!channel || channel.type !== "GUILD_VOICE") {
        this.emit('log', `${label} ❌ Səs kanalı tapılmadı.`);
        setTimeout(() => this._joinVoice(token), 15000);
        return;
      }

      const voiceState = guild.voiceStates.cache.get(client.user.id);
      if (voiceState && voiceState.channelId === this.channelId) {
        account.status = "connected";
        return; // Zaten səsdədir
      }

      this.emit('log', `${label} 🔊 Qoşulur: #${channel.name}`);
      await client.voice.joinChannel(channel, { selfDeaf: true, selfMute: true });
      this.emit('log', `${label} ✅ Səs kanalındadır!`);
      account.status = "connected";
    } catch (err) {
      if (err.message.includes("15 seconds")) {
        this.emit('log', `${label} ⏳ Discord API yükləndi (Timeout), arxa planda dərhal təkrar yoxlanılır...`);
      } else {
        this.emit('log', `${label} ❌ ${err.message}`);
      }
      setTimeout(() => this._joinVoice(token), 5000);
    }
  }

  /**
   * Tək bir tokeni səsə qoşur
   */
  startSingleVoice(token, index = null) {
    if (this.accounts.has(token)) {
      this.emit('log', `⚠️ Bu token onsuzda işləyir.`);
      return;
    }

    const idx = index !== null ? index : this.accounts.size;
    const label = `[Hesab-${idx + 1}]`;

    const client = new Client({ checkUpdate: false, readyStatus: false });
    client.setMaxListeners(50);

    const accountObj = {
      client,
      destroyed: false,
      intervalId: null,
      status: "starting",
      label
    };
    
    this.accounts.set(token, accountObj);

    client.on("voiceStateUpdate", (oldState, newState) => {
      const acc = this.accounts.get(token);
      if (!acc || acc.destroyed) return;

      if (oldState.member?.id === client.user?.id) {
        if (!newState.channelId || newState.channelId !== this.channelId) {
          acc.status = "disconnected";
          this.emit('log', `${label} ⚠️ Kəsildi və ya atıldı, dərhal yenidən qoşulur...`);
          setTimeout(() => this._joinVoice(token), 500);
        }
      }
    });

    client.once("ready", async () => {
      this.emit('log', `${label} 🟢 Giriş: ${client.user.tag}`);
      accountObj.status = "ready";
      setTimeout(() => this._joinVoice(token), 2000);

      // Hər 1 saatdan bir yoxlayır
      accountObj.intervalId = setInterval(() => {
        const acc = this.accounts.get(token);
        if (!acc || acc.destroyed) return;
        try {
          const guild = client.guilds.cache.get(this.guildId);
          if (!guild) return;
          const voiceState = guild.voiceStates.cache.get(client.user.id);
          if (!voiceState || voiceState.channelId !== this.channelId) {
            this.emit('log', `${label} 🔄 Saatlıq yoxlanış: Səsdə deyil, qoşulur...`);
            this._joinVoice(token);
          }
        } catch (err) {}
      }, 3600000);
    });

    client.on("error", (err) => {
      this.emit('log', `${label} Xəta: ${err.message}`);
    });

    client.login(token).catch((err) => {
      accountObj.status = "error";
      this.emit('log', `${label} ❌ Login xətası: ${err.message}`);
    });
  }

  /**
   * Tək bir tokeni dayandırır
   */
  stopSingleVoice(token) {
    const account = this.accounts.get(token);
    if (!account) return false;

    account.destroyed = true;
    account.status = "stopped";
    if (account.intervalId) clearInterval(account.intervalId);
    
    try { 
      account.client.destroy(); 
      this.emit('log', `${account.label} 🛑 Dayandırıldı.`);
    } catch (_) {}

    this.accounts.delete(token);
    return true;
  }

  /**
   * Birdən çox tokeni səsə qoşur (4 saniyə fasilə ilə)
   */
  startAllVoices(tokensArray) {
    if (!tokensArray || tokensArray.length === 0) {
      this.emit('log', `❌ Qoşulacaq token yoxdur.`);
      return;
    }
    
    this.emit('log', `🚀 ${tokensArray.length} hesab başladılır...`);
    
    tokensArray.forEach((token, idx) => {
      setTimeout(() => {
        this.startSingleVoice(token, idx);
      }, idx * 4000);
    });
  }

  /**
   * Səsdə olan bütün hesabları çıxarır və dayandırır
   */
  stopAllVoices() {
    this.emit('log', `🛑 Bütün hesablar dayandırılır...`);
    for (const [token, account] of this.accounts.entries()) {
      this.stopSingleVoice(token);
    }
  }

  /**
   * Açıq olan hesabların siyahısını qaytarır
   */
  getAccountsStatus() {
    const statusList = [];
    for (const [token, account] of this.accounts.entries()) {
      statusList.push({
        label: account.label,
        status: account.status,
        tag: account.client.user?.tag || "Unknown"
      });
    }
    return statusList;
  }
}

module.exports = VoiceManager;
