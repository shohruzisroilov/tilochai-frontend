# Tiloch

Bu loyiha faqat **Tiloch** haqida. Boshqa loyihalar ma'lumotini bu yerda ishlatma.

Jamoa `/jamoa` va `/osish` buyruqlari orqali ishlaydi. Vazifalar `docs/ROADMAP.md` da, qarorlar
`docs/qarorlar.md` da, har bir sohaning ishi `docs/<soha>/` papkasida. Bu repo (`tilochai-frontend`)
loyihaning markaziy reposi: hujjatlar faqat shu yerda saqlanadi.

## Umumiy
- **Loyiha nima:** Telegram Mini App. O'zbekistonlik o'quvchilar ingliz tilida **gapirishni** mashq qiladi:
  darajasiga (A1–C2) mos jonli sherik bilan 1-ga-1 ovozli suhbat, AI suhbatdosh, IELTS Speaking va
  CEFR (Multilevel) sinov imtihonlari, do'stlar va chat, reyting, referal, Shorts videolar,
  sherik va o'qituvchi e'lonlari.
- **Hozirgi holati:** ishlayapti (production).
- **Ilova:** https://t.me/tilochaibot (Mini App), sayt: https://tilochai.vercel.app
- **Til:** ilova interfeysi ingliz tilida (A2 darajadagi oddiy so'zlar, `src/i18n/translations.ts` boshidagi
  qoidalarga qara). Auditoriya o'zbek tilida so'zlashadi.
- **Asosiy maqsad:** reklama boshlashdan oldin ilovani to'liq tayyor holatga keltirish: yangi
  foydalanuvchi birinchi daqiqada qiymatni ko'rsin, qaytib kelsin va Premium sotib olsin.

## Biznes
- **Bepul:** kuniga 15 daqiqa jonli suhbat (`daily_free_minutes`), har taklif qilingan do'st uchun +15 daqiqa.
- **Premium:** 26 000 so'm/oy, cheksiz jonli suhbat, ustuvor juftlashtirish. To'lov faqat kartaga qo'lda
  o'tkazma (skrinshot @Shohruz_Isroilov ga, admin panelda yoqiladi). Telegram Stars kodi yo'q.
- **IELTS/CEFR mock** hozir serverda o'chirilgan (HTTP 410, backend `src/server.ts`).
- Batafsil: `docs/biznes/audit.md`.
- **Xarajatlar:** OpenAI (AI suhbatdosh, imtihon baholash, TTS/STT), LiveKit (ovoz), server, Postgres.

## Marketing
- **Brend:** Tiloch. Ohang: samimiy, qo'llab-quvvatlovchi, "xato qilish mumkin, hamma mashq qilyapti".
- **Auditoriya:** 16–30 yoshli o'zbek yoshlar. Ingliz tilini biladi, lekin gapirishga qo'rqadi;
  IELTS yoki Multilevel (milliy sertifikat) imtihoniga tayyorlanayotganlar.
- **Kanallar:** Telegram (asosiy), Instagram. Reklamani egasi o'zi boshqaradi.

## SEO
- **Hudud va til:** O'zbekiston, o'zbek va ingliz.
- **Asosiy so'zlar:** ingliz tilida gaplashish, speaking partner, IELTS speaking mock, multilevel speaking.

## Dasturlash
- **Repolar** (bir papkada yonma-yon):
  - `tilochai-frontend`: React 18 + Vite + Tailwind + Zustand, LiveKit, Vercel'da.
  - `tilochai-backend`: Express + Prisma (Postgres) + Socket.io + Telegraf bot + LiveKit + OpenAI, PM2.
  - `tilochai-admin`: React + Vite admin panel, Vercel'da.
- **Har birida:** `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`.
- **Lokal sinov:** backend `.env` da `ALLOW_TEST_LOGIN=1`, so'ng frontend'ni `http://localhost:5173/?user=5`
  bilan ochib istalgan test hisobiga kiriladi. Telegram'dan tashqari host (masalan IP) orqali ochilsa
  ochiq landing sahifa ko'rinadi.
- **Qoidalar:** kod izohlari batafsil va "nima uchun"ni tushuntiradi (mavjud uslubga qara).
  O'zgarishlar alohida branch va PR orqali. Ma'lumotlar bazasi sxemasi `prisma/schema.prisma` da
  (`db push` unda yo'q indeksni o'chiradi, izohlarni o'qi).

## Avtonomiya
- Tahlil, audit, reja, qoralama, hisobot: **so'ramasdan**
- Kod o'zgarishi: **so'ramasdan**, `tiloch-tayyorlash` branch'ida. Testlar, typecheck va build o'tgach **main'ga o'zi birlashtiradi va deploy qiladi** (egasi qarori, 2026-11-30). Istisno: ma'lumot o'chiradigan migratsiya, narx yoki to'lovga oid o'zgarish — avval so'raladi
- Post va xabarlar: **faqat egasi tasdiqlaganlari** (`docs/marketing/navbat.md`)
- Reklama, pul sarflash, narx va aksiyalar: **har safar so'ra**

## Vositalar
- **Avto-o'rnatish:** rasmiy
- O'rnatilganlar ro'yxati: `docs/vositalar.md`
