# Yo'l xaritasi: Tiloch

**Joriy etap:** 6. Ishlayapti, reklamaga tayyorlanish
**Yangilangan:** 2026-12-01
**Branch:** uchala repoda faqat `main`; o'zgarishlar to'g'ridan-to'g'ri `main`ga push qilinadi (push = deploy).

Tayyor matnlar: `docs/marketing/matnlar.md`. 2026-11-30 auditlari bajarildi va o'chirildi (git tarixida bor).

## Egasiga savollar
- Hozircha yo'q.

Hal qilingan qarorlar: `docs/qarorlar.md` (narx, to'lov, mock va AI olib tashlangani).

## Vazifalar
| # | Vazifa | Etap | Mas'ul | Holat | Natija |
|---|---|---|---|---|---|
| 1 | 4 yo'nalish bo'yicha audit | 4 | jamoa | ✅ bajarildi | git tarixi (docs/*/audit.md) |
| 2 | Muddati tugagan Premium o'chadi, uzaytirishda kunlar saqlanadi | 4 | backend-dasturchi | ✅ bajarildi | backend 4d6ce0a |
| 3 | Referal matni haqiqatga mos | 4 | kontent-yozuvchi | ✅ bajarildi | backend 2a59322, frontend 967ee9b |
| 4 | analytics_events deploy'da o'chmaydi (K-1) | 4 | backend-dasturchi | ✅ bajarildi | backend 520da24 |
| 5 | Reklama manbasini o'lchash `src_<kanal>` (K-3) + admin voronka | 4 | backend + frontend | ✅ bajarildi | backend 520da24, admin 7915b44 |
| 6 | Kirish limiti Telegram hisobi bo'yicha, CGNAT (K-2) | 4 | backend-dasturchi | ✅ bajarildi | backend cd8a3aa |
| 7 | Progress grafigi bo'sh kunlarni 60 daqiqa ko'rsatmaydi | 4 | backend-dasturchi | ✅ bajarildi | backend 039f6a9 |
| 8 | O'zbekcha landing + SEO meta + FAQ schema | 5 | frontend + seo | ✅ bajarildi | frontend 3b0e983 |
| 9 | Bot /start, buyruqlar va tavsif o'zbekcha | 5 | backend-dasturchi | ✅ bajarildi | backend (bot.ts) |
| 10 | Bosh sahifa: hech kim onlayn bo'lmasa qiymat va AI'ga yo'l ko'rsatish | 5 | dizayner + frontend | ✅ bajarildi | frontend Home.tsx |
| 11 | Birinchi suhbatni qilmaganlarga bot eslatmasi (19:00, bir marta) | 5 | backend-dasturchi | ✅ bajarildi | backend (engagementService) |
| 12 | AI daqiqalarini server hisoblasin (M-6), /tts limiti | 5 | backend-dasturchi | ✅ bajarildi | backend services/aiUsage.ts |
| 13 | Restartdan keyin "active" qolgan sessiyalar (M-5) | 5 | backend-dasturchi | ✅ bajarildi | backend (socketService) |
| 14 | Sentry (xatolarni kuzatish) uchala repoda (M-1) | 5 | devops | ✅ kod tayyor, DSN egasidan kerak | frontend 5f1aab3, backend f2a8c8b, admin 74f5ecb |
| 15 | OG rasm 1200×630 va favicon | 5 | dizayner | ✅ bajarildi | frontend public/og.jpg |
| 16 | Ilova ichidagi 20 ta matn yaxshilanishi (matnlar.md §4) | 5 | kontent-yozuvchi | ✅ bajarildi | frontend + backend |
| 17 | Kontrast: yashil fonda oq matn (amber sarlavha to'q fonda, muammo yo'q) | 5 | dizayner | ✅ bajarildi | frontend |
| 18 | Telegram Stars to'lovi (M-4) | 5 | — | ❌ qaror: kerak emas | qarorlar.md |
| 19 | Premium paketlari 1/3/12 oy | 5 | frontend-dasturchi | ✅ bajarildi | frontend a45a0e4 |
| 20 | Premium AI kuniga 30 daqiqa | 5 | backend-dasturchi | ✅ bajarildi | backend 01c4fec |
| 21 | IELTS/CEFR mock kodi va matnlari olib tashlandi | 5 | backend + frontend | ✅ bajarildi | backend 01c4fec, frontend a45a0e4 |
| 22 | IELTS/CEFR jadvallari va ustunlari o'chiriladi (deploy'da) | 5 | backend-dasturchi | ✅ bajarildi | backend 84eaa32 |
| 23 | Do'st ham +15 daqiqa oladi | 5 | backend + kontent | ✅ bajarildi | backend f61560d, frontend 7cd67db |
| 24 | Landing: haqiqiy raqamlar va sharhlar (GET /public/landing) | 5 | backend + frontend | ✅ bajarildi | backend fd350e0 |
| 25 | O'zbekcha interfeys (darajaga qarab) + til sozlamasi | 6 | frontend-dasturchi + kontent | ✅ bajarildi | frontend b52693a..90001e6 |
| 26 | Server xabarlari (limit, xatolar) va toast'lar o'zbekcha | 6 | frontend-dasturchi | ✅ bajarildi | frontend i18n/messages.ts |
| 27 | O'lik kodni tozalash, `noUnusedLocals`, har repoga CLAUDE.md, skill va plugin sozlamalari | 6 | jamoa | ✅ bajarildi | uchala repo, 2026-12-01 |
| 28 | AI suhbatdosh butunlay olib tashlandi (kod, UI, admin, bot, landing, OG rasm, DB jadvallari) | 6 | jamoa | ✅ bajarildi | uchala repo, 2026-12-01 |
| 29 | To'liq mahsulot auditi (UI/UX, frontend, admin, backend, DB, xavfsizlik) | 6 | jamoa | ✅ bajarildi | docs/PRODUCT_AUDIT.md |
| 30 | Audit P1: filtr qidiruvda qo'llanadi, chat spam cheklovi, qayta navbatda "faqat ayollar" saqlanadi | 6 | backend + frontend | ✅ bajarildi | backend 730953b, frontend afa37df |
| 31 | Audit P2: socket xatolari/ban ko'rsatiladi, toast rangi va tarjimalar, html lang, 500 javoblarida ichki xato yo'q, sessiya tugatish race'i, broadcast URL | 6 | backend + frontend | ✅ bajarildi | backend fdbf641, 675c370; frontend afa37df, 9b89463 |
| 32 | Audit P3: ranglarni tokenlarga o'tkazish, do'stga qo'ng'iroq taymauti, yangi foydalanuvchi kirish race'i, react-query, aria matnlari | 7 | frontend + backend | ⏳ kutyapti | docs/PRODUCT_AUDIT.md #12–18 |
| 33 | Ilova faqat ingliz tilida; matnlar qayta yozildi (sodda, psixologiyaga e'tibor) | 6 | frontend + kontent | ✅ bajarildi | frontend 4339208 |
| 34 | Bot xabarlari va ochiq landing (SEO meta, FAQ schema) ham inglizcha | 6 | backend + frontend | ✅ bajarildi | backend c099cd3, frontend 29a3795 |
| 35 | Yagona dizayn tizimi: audit, docs/DESIGN_SYSTEM.md, tokenlar, umumiy komponentlar, barcha sahifalar va admin panel | 6 | dizayner + frontend | ✅ bajarildi | frontend 36cb93c, faa54af; admin e7e00b3 |

Holatlar: ⏳ kutyapti, 🔄 jarayonda, ✅ bajarildi, ❌ to'xtadi, ⏸ egasi qarorini kutyapti.

## Reklama havolalari (manba o'lchash)
Har bir reklama uchun alohida nom bering, natija admin panel → Dashboard → "Reklama manbalari" da:
- Bot orqali: `https://t.me/tilochaibot?start=src_instagram`
- Mini App to'g'ridan-to'g'ri: `https://t.me/tilochaibot/app?startapp=src_tgads_dec` (Mini App qisqa nomi BotFather'dagidek bo'lsin)
- Nom: faqat lotin harflari, raqam, `_` va `-`, `src_` dan keyin 40 belgigacha.
