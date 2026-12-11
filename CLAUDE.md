# Tiloch

Bu loyiha faqat **Tiloch** haqida. Boshqa loyihalar ma'lumotini bu yerda ishlatma.

Jamoa `/jamoa` va `/osish` buyruqlari orqali ishlaydi. Vazifalar `docs/ROADMAP.md` da, qarorlar
`docs/qarorlar.md` da, har bir sohaning ishi `docs/<soha>/` papkasida. Bu repo (`tilochai-frontend`)
loyihaning markaziy reposi: hujjatlar faqat shu yerda saqlanadi.

## Umumiy
- **Loyiha nima:** Telegram Mini App. O'zbekistonlik o'quvchilar ingliz tilida **gapirishni** mashq qiladi:
  darajasiga (A1–C2) mos jonli sherik bilan 1-ga-1 ovozli suhbat, suhbat ichida
  IELTS Speaking savol kartalari, do'stlar va chat, reyting, referal.
- **Hozirgi holati:** ishlayapti (production).
- **Ilova:** https://t.me/tilochaibot (Mini App), sayt: https://tilochai.vercel.app
- **Til:** ilova interfeysi hamma uchun faqat ingliz tilida (2026-12-01 dan; o'zbekcha interfeys va til sozlamasi
  olib tashlangan). Matnlar qisqa, A1–A2 so'zlarda, odamga qaratilgan (qo'rquvni kamaytiradi, yutuqni nishonlaydi):
  `src/i18n/translations.ts` boshidagi qoidalarga qara. Bot xabarlari va ochiq landing ham shu qoidalar bilan
  inglizcha, faqat ochiq landing o'zbekcha (2026-12-11). Auditoriya o'zbek tilida so'zlashadi (admin panel va hujjatlar o'zbekcha qoladi).
- **Asosiy maqsad:** reklama boshlashdan oldin ilovani to'liq tayyor holatga keltirish: yangi
  foydalanuvchi birinchi daqiqada qiymatni ko'rsin, qaytib kelsin va Premium sotib olsin.

## Biznes
- **Bepul:** kuniga 15 daqiqa jonli suhbat (`daily_free_minutes`), har taklif qilingan do'st uchun +15 daqiqa.
- **Premium:** 26 000 so'm/oy, 65 000 so'm/3 oy, 199 000 so'm/yil. Cheksiz jonli suhbat,
  ustuvor juftlashtirish. To'lov faqat kartaga qo'lda o'tkazma (skrinshot @Shohruz_Isroilov ga,
  admin panelda yoqiladi). Telegram Stars yo'q.
- **AI suhbatdosh** (2026-12-01) va **AI bilan IELTS/CEFR mock** butunlay olib tashlangan: qimmat va foydalanuvchiga
  qiziq emas. Qaytarmang va matnlarda va'da qilmang. OpenAI kaliti endi ishlatilmaydi.
  **Odam bilan Mock exam** (2026-12-11, `components/ExamMode.tsx`) boshqa narsa: AI yo'q, ruxsat etilgan.
- **Pozitsiya va o'sish (2026-12-11):** imtihon speaking'iga real odam bilan tayyorlanish; har kuni Speaking Hour
  (`prime_time_hour`, default 20:00); online ambassadorlar (`src_amb_<ism>`, admin "O'sish"). "Same gender" filtri bepul,
  "Top rated" Premium. Ochiq landing o'zbekcha, ilova va bot inglizcha. Tafsilot: `docs/qarorlar.md`.
- Narx, limit va to'lov qarorlari: `docs/qarorlar.md`.
- **Xarajatlar:** LiveKit (ovoz), server, Postgres.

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
  - `tilochai-backend`: Express + Prisma (Postgres) + Socket.io + Telegraf bot + LiveKit, PM2.
  - `tilochai-admin`: React + Vite admin panel, Vercel'da.
- **Har birida:** `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`.
- **Lokal sinov:** backend `.env` da `ALLOW_TEST_LOGIN=1`, so'ng frontend'ni `http://localhost:5173/?user=5`
  bilan ochib istalgan test hisobiga kiriladi. Telegram'dan tashqari host (masalan IP) orqali ochilsa
  ochiq landing sahifa ko'rinadi.
- **Qoidalar:** kod izohlari batafsil va "nima uchun"ni tushuntiradi (mavjud uslubga qara).
  Har repoda faqat `main` branch bor, o'zgarishlar to'g'ridan-to'g'ri `main`ga. Ma'lumotlar bazasi
  sxemasi backend `prisma/schema.prisma` da (`db push` unda yo'q indeksni o'chiradi, izohlarni o'qi).
- **Har reponing o'z CLAUDE.md'si bor:** backend va admin kod xaritasi o'sha repolarda. Boshqa repoga
  tegishdan oldin o'shani o'qi, butun kodni qidirib chiqma.
- **Token tejash:** `.claude/settings.json` `node_modules`, `dist`, `package-lock.json` va katta skill
  ma'lumotlarini o'qishni bloklaydi. Tekshiruv uchun `/tekshir` skill'i faqat xatolarni chiqaradi.
- `tsconfig`'da `noUnusedLocals` yoqilgan: ishlatilmagan import yoki o'zgaruvchi typecheck'ni yiqitadi.

## Papka strukturasi (frontend)
- `src/pages/` — ekranlar (router yo'q: `App.tsx` `screen` holatiga qarab chizadi, `lazyWithRetry` bilan).
- `src/components/` — umumiy komponentlar; `components/ui/` — asosiy UI bo'laklari (button, card).
- `src/hooks/` — `useAuth` (Telegram initData → JWT, tema), `useMatch`, `useSocket`, `useTelegramBackButton`,
  `useVoiceConversation`.
- `src/api/` — axios klient, endpointlar. API chaqiruvlari faqat shu yerdan.
- `src/store/useAppStore.ts` — Zustand global holat.
- `src/i18n/` — interfeys matnlari. `src/styles/global.css` — dizayn tokenlari (yagona manba).
- `src/utils/` — audio, haptics, lazy yuklash. `tests/` — `tsx --test` testlari.
- `docs/` — loyiha hujjatlari: `ROADMAP.md`, `qarorlar.md`, `imkoniyatlar.md`, `vositalar.md`,
  `marketing/` (tayyor matnlar va tasdiqlash navbati).
- `.claude/skills/` — loyiha skilllari: `telegram-miniapp`, `ui-ux-review`, `accessibility`,
  `performance`, `code-quality` (yaxshilashda shu tartibda), `frontend-design`, `ui-ux-pro-max`, `tekshir`,
  `vercel-react-best-practices`, `caveman` (`/caveman` — qisqa javob rejimi). Plugin'lar
  `.claude/settings.json` da: superpowers, typescript-lsp, security-guidance, context7. Ro'yxat: `docs/vositalar.md`.
  `ui-ux-pro-max` qidiruvi Python 3 talab qiladi.

## Ish qoidalari
- **Har o'zgarishdan oldin NIMA va NEGA ekanini tushuntir:** qaysi fayl, nima o'zgaradi, qanday
  muammoni hal qiladi va nimaga ta'sir qilishi mumkin.
- **Ishlayotgan funksiyani buzma:** avval kodni va undagi izohlarni o'qib tushun, keyin tegin. Izohlarda
  ko'pincha avvalgi xatoning sababi yozilgan. Har o'zgarishdan keyin `npm run typecheck`, `npm test`,
  `npm run build` o'tishi shart.
- Kichik qadamlarda ishla: bitta mantiqiy o'zgarish — bitta commit.
- Ikki teng yo'l bo'lsa — egasiga tanlov va tavsiya ber.

## Avtonomiya
- Tahlil, audit, reja, qoralama, hisobot: **so'ramasdan**
- Kod o'zgarishi: **so'ramasdan**, to'g'ridan-to'g'ri `main`da. Testlar, typecheck va build o'tgach **o'zi push qiladi** (push = deploy). Muammo bo'lsa commit qaytariladi (egasi qarori, 2026-12-01). Istisno: ma'lumot o'chiradigan migratsiya, narx yoki to'lovga oid o'zgarish — avval so'raladi
- Post va xabarlar: **faqat egasi tasdiqlaganlari** (`docs/marketing/navbat.md`)
- Reklama, pul sarflash, narx va aksiyalar: **har safar so'ra**

## Vositalar
- **Avto-o'rnatish:** rasmiy
- O'rnatilganlar ro'yxati: `docs/vositalar.md`
