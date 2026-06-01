require("dotenv").config();
const { Client } = require("discord.js-selfbot-v13");

const accounts = new Map(); // token => { client, status, tag, currentChannelId, label }
const GUILD_ID = process.env.GUILD_ID;

// İrəli ötürülən formatlaşdırılmış loqlar və ya datalar
function sendToPython(type, data) {
    console.log(JSON.stringify({ type, data }));
}

function log(message) {
    sendToPython("log", message);
}

if (!GUILD_ID) {
    log("❌ GUILD_ID tapılmadı! .env faylını yoxlayın.");
    process.exit(1);
}

// Bütün səs kanallarını bir hesabdan (ilk hazır olandan) çəkib Python-a göndərmək üçün
async function fetchAndSendChannels(client) {
    try {
        const guild = client.guilds.cache.get(GUILD_ID) || await client.guilds.fetch(GUILD_ID).catch(() => null);
        if (!guild) return;

        const channels = [];
        guild.channels.cache.forEach(c => {
            if (c.type === "GUILD_VOICE") {
                channels.push({ id: c.id, name: c.name });
            }
        });
        sendToPython("channels", channels);
    } catch (e) {}
}

function sendSelfbotsStatus() {
    const list = [];
    accounts.forEach((acc, token) => {
        list.push({
            token: token,
            label: acc.label,
            tag: acc.tag,
            status: acc.status,
            channelId: acc.currentChannelId
        });
    });
    sendToPython("selfbots", list);
}

// Qoşulma məntiqi
async function joinVoice(token, channelId) {
    const account = accounts.get(token);
    if (!account) return;

    const client = account.client;
    account.currentChannelId = channelId;

    try {
        const guild = client.guilds.cache.get(GUILD_ID) || await client.guilds.fetch(GUILD_ID).catch(() => null);
        if (!guild) {
            log(`${account.label} ❌ Server tapılmadı.`);
            return;
        }

        const channel = guild.channels.cache.get(channelId) || await guild.channels.fetch(channelId).catch(() => null);
        if (!channel || channel.type !== "GUILD_VOICE") {
            log(`${account.label} ❌ Səs kanalı tapılmadı.`);
            return;
        }

        log(`${account.label} 🔊 Qoşulur: #${channel.name}`);
        await client.voice.joinChannel(channel, { selfDeaf: true, selfMute: true });
        log(`${account.label} ✅ Səs kanalındadır! (#${channel.name})`);
        
        account.status = "connected";
        sendSelfbotsStatus();
    } catch (err) {
        log(`${account.label} ❌ Xəta: ${err.message}`);
    }
}

// STDIN-dən gələn əmrləri oxuyur
process.stdin.on("data", (data) => {
    try {
        const lines = data.toString().trim().split('\n');
        for (const line of lines) {
            if (!line) continue;
            const msg = JSON.parse(line);
            
            if (msg.action === "start_all") {
                const tokens = [];
                let i = 1;
                while (process.env[`TOKEN_${i}`]) {
                    tokens.push(process.env[`TOKEN_${i}`]);
                    i++;
                }
                
                if (tokens.length === 0) {
                    log("❌ .env faylında heç bir token tapılmadı!");
                    return;
                }
                
                log(`🚀 ${tokens.length} hesab başladılır...`);
                tokens.forEach((token, idx) => {
                    setTimeout(() => startAccount(token, idx), idx * 4000);
                });
            }
            
            if (msg.action === "move") {
                const { token, channelId } = msg;
                joinVoice(token, channelId);
            }

            if (msg.action === "refresh") {
                const firstAcc = Array.from(accounts.values())[0];
                if (firstAcc && firstAcc.client.isReady()) {
                    fetchAndSendChannels(firstAcc.client);
                }
                sendSelfbotsStatus();
            }
        }
    } catch (err) {
        log(`API Parsing Error: ${err.message}`);
    }
});

function startAccount(token, index) {
    if (accounts.has(token)) return;

    const label = `[Hesab-${index + 1}]`;
    const client = new Client({ checkUpdate: false, readyStatus: false });
    client.setMaxListeners(50);

    const accountObj = {
        client,
        status: "starting",
        tag: "Unknown",
        currentChannelId: null,
        label
    };
    accounts.set(token, accountObj);

    client.once("ready", () => {
        accountObj.tag = client.user.tag;
        accountObj.status = "ready";
        log(`${label} 🟢 Giriş: ${client.user.tag}`);
        
        fetchAndSendChannels(client);
        sendSelfbotsStatus();

        // Check if there's a pending channel join
        if (accountObj.currentChannelId) {
            joinVoice(token, accountObj.currentChannelId);
        }
    });

    client.on("voiceStateUpdate", (oldState, newState) => {
        if (oldState.member?.id === client.user?.id) {
            if (!newState.channelId) {
                accountObj.status = "ready";
                sendSelfbotsStatus();
                // Auto reconnect
                if (accountObj.currentChannelId) {
                    log(`${label} ⚠️ Kəsildi, yenidən qoşulur...`);
                    setTimeout(() => joinVoice(token, accountObj.currentChannelId), 500);
                }
            } else {
                accountObj.status = "connected";
                accountObj.currentChannelId = newState.channelId;
                sendSelfbotsStatus();
            }
        }
    });

    client.login(token).catch(err => {
        log(`${label} ❌ Login xətası: ${err.message}`);
    });
}

// İlkin olaraq proqram işə düşəndə log verək ki, Python bilsin
log("⚡ NodeJS Selfbot Engine is running.");
