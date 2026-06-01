# Discord Multi-Account Voice Bot

Bir neçə Discord hesabını eyni anda 7/24 səs kanalında saxlayan layihə.

---

## ⚠️ Xəbərdarlıq
Bu layihə Discord-un Xidmət Şərtlərini (ToS) pozur.  
Hesablarınız ban oluna bilər. Öz məsuliyyətinizlə istifadə edin.

---

## 📋 Tələblər
- [Node.js](https://nodejs.org/) v18 və ya yuxarı
- Discord hesab tokenləri

---

## 🚀 Quraşdırma

### 1. Asılılıqları yükləyin
```bash
npm install
```

### 2. Konfiqurasiya faylını yaradın
```bash
cp .env.example .env
```

### 3. `.env` faylını redaktə edin

`.env` faylını mətn redaktorunda açın və doldurun:

```env
GUILD_ID=serverinizin_id_si
CHANNEL_ID=ses_kanalinin_id_si

TOKEN_1=birinci_hesabinizin_tokeni
TOKEN_2=ikinci_hesabinizin_tokeni
TOKEN_3=ucuncu_hesabinizin_tokeni
```

**ID-ləri necə tapmaq olar:**  
Discord > Parametrlər > Ətraflı > Developer Mode (Açın)  
Sonra server adına sağ klik → "Server ID-ni kopyala"  
Kanal adına sağ klik → "Kanal ID-ni kopyala"

**Token-i necə tapmaq olar:**  
Discord veb versiyasında (discord.com) F12 basın → Console tabına keçin → aşağıdakı kodu yapışdırın:
```js
copy(webpackChunkdiscord_app.push([[],{},e=>{m=[];for(let c in e.c)m.push(e.c[c])}]),m).find(m=>m?.exports?.default?.getToken!==void 0).exports.default.getToken()
```
Clipboard-a kopyalanacaq — `.env`-ə yapışdırın.

---

## ▶️ Başlatma

```bash
npm start
```

### 7/24 işlətmək üçün (PM2 ilə):
```bash
npm install -g pm2
pm2 start index.js --name discord-voice
pm2 save
pm2 startup
```

---

## 📁 Fayl Strukturu

```
discord-voice-bot/
├── index.js          ← Əsas kod
├── .env              ← Tokenləriniz (bu faylı heç kimə verməyin!)
├── .env.example      ← Nümunə konfiqurasiya
├── package.json      ← Layihə məlumatları
└── README.md         ← Bu fayl
```

---

## 🔧 Xüsusiyyətlər

- ✅ Sonsuz sayda hesab dəstəkləyir
- ✅ Avtomatik yenidən qoşulma (bağlantı kəsildikdə)
- ✅ Hər hesab üçün ayrı log
- ✅ Mute + Deaf rejimində qoşulur (zövqsüz görünmür)
- ✅ PM2 ilə 7/24 işləyir

---

## ❓ Problemlər

| Problem | Həll |
|---------|------|
| "Token xətası" | Tokeni yenidən kopyalayın, köhnəlmiş ola bilər |
| "Server tapılmadı" | GUILD_ID-nin düzgünlüyünü yoxlayın |
| "Kanal tapılmadı" | CHANNEL_ID-nin düzgünlüyünü yoxlayın |
| Bağlantı kəsilir | PM2 istifadə edin, avtomatik restart edir |
