require("dotenv").config();
const express = require("express");
const cors = require("cors");
const VoiceManager = require("./VoiceManager");

const app = express();
app.use(express.json());
app.use(cors());

const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.CHANNEL_ID;

if (!GUILD_ID || !CHANNEL_ID) {
  console.error("❌ GUILD_ID və ya CHANNEL_ID tapılmadı!");
  process.exit(1);
}

const manager = new VoiceManager(GUILD_ID, CHANNEL_ID);

// Real-time logları göstərmək üçün
manager.on('log', (message) => {
  console.log(message);
});

// Bütün tokenləri .env dən oxuyub Array-ə yığan funksiya
function getEnvTokens() {
  const tokens = [];
  let i = 1;
  while (process.env[`TOKEN_${i}`]) {
    tokens.push(process.env[`TOKEN_${i}`]);
    i++;
  }
  return tokens;
}

// 1. startAllVoices
app.post("/api/start-all", (req, res) => {
  let tokens = req.body.tokens; // API-dən tokenlər göndərilə bilər
  if (!tokens || tokens.length === 0) {
    tokens = getEnvTokens(); // Göndərilməyibsə, .env dən oxu
  }
  manager.startAllVoices(tokens);
  res.json({ success: true, message: `${tokens.length} token başladılır...` });
});

// 2. stopAllVoices
app.post("/api/stop-all", (req, res) => {
  manager.stopAllVoices();
  res.json({ success: true, message: "Bütün hesablar dayandırılır." });
});

// 3. startSingleVoice
app.post("/api/start-single", (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Token göndərilməyib." });
  
  manager.startSingleVoice(token);
  res.json({ success: true, message: "Hesab başladılır." });
});

// 4. stopSingleVoice
app.post("/api/stop-single", (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Token göndərilməyib." });
  
  const stopped = manager.stopSingleVoice(token);
  if (stopped) {
    res.json({ success: true, message: "Hesab dayandırıldı." });
  } else {
    res.json({ success: false, message: "Hesab tapılmadı." });
  }
});

// 5. Hesabların Siyahısı və Statusu
app.get("/api/status", (req, res) => {
  const statusList = manager.getAccountsStatus();
  res.json({ success: true, accounts: statusList, total: statusList.length });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Voice Manager API Server started on port ${PORT}`);
});
