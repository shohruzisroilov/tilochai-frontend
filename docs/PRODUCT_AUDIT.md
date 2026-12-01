# Tiloch — mahsulot auditi (2026-12-01)

Qamrov: `frontend/`, `backend/`, `admin/`. Kod o'qib tekshirildi; ilova brauzerda yoki Telegram ichida
**ko'z bilan tekshirilmagan** (UI xulosalari koddan). Darajalar: P0 — xavfsizlik teshigi yoki ma'lumot
yo'qolishi, P1 — asosiy oqim buziladi yoki suiiste'mol qilish mumkin, P2 — sezilarli kamchilik, P3 — kichik / egasi qarori.

**P0 topilmadi.** initData HMAC (timingSafeEqual, muddat), JWT (admin tokeni `aud` bilan ajratilgan, user
token `userId` talab qiladi), admin secret (doimiy vaqtli taqqoslash, 15 daqiqada 10 urinish), ban
(har so'rovda + socket handshake), CORS allowlist, broadcast preview (DOMPurify), daqiqa hisobi
(`minutes_counted` idempotent) — sog'lom.

## Topilmalar

| # | Daraja | Soha | Fayl | Muammo va sabab | Yechim | Holat |
|---|---|---|---|---|---|---|
| 1 | P1 | UX / frontend | `pages/Matching.tsx` | Qidiruv paytida "Qo'llash" (filtr) hech narsa qilmasdi: server `start_matching`ni `socket.isWaiting` bo'lsa e'tiborsiz qoldiradi. Bosh sahifadagi "Filtr" ham shu oqimga olib boradi — tanlangan daraja/jins qo'llanmasdi | Qo'llashda qidiruv to'xtatilib, yangi filtr bilan qayta boshlanadi | ✅ frontend afa37df |
| 2 | P1 | Xavfsizlik / backend | `services/socketService.ts` | `send_message`da cheklov yo'q (socket rate-limiter'dan o'tmaydi): bitta mijoz soniyasiga yuzlab 4000 belgili xabar bilan bazani to'ldirishi mumkin. Satr bo'lmagan `content` unhandled rejection berardi. Socket paket limiti 1 MB | 10 s da 15 xabar (`chatThrottle.ts`), tur tekshiruvi, `maxHttpBufferSize` 64 KB | ✅ backend 730953b |
| 3 | P1 | Xavfsizlik / matching | `services/socketService.ts`, `matchingService.ts` | Juftlash muvaffaqiyatsiz bo'lsa (sherik uzildi, LiveKit xatosi) odam navbatga qaytariladi, lekin filtrlar allaqachon `null` qilingan `matchingUser`dan o'qilardi: "faqat ayollar" va daraja oralig'i jimgina yo'qolardi | `lastMatchingUser` saqlanadi va tiklanadi; test qo'shildi | ✅ backend 730953b |
| 4 | P2 | Frontend | `hooks/useSocket.ts` | Server `error` (bloklangan odam xonasi, qo'ng'iroq xatosi) va `banned` hodisalari tinglanmasdi: foydalanuvchi izohsiz "kutilmoqda" ekranida qolardi | Tinglovchilar va o'zbekcha matnlar qo'shildi | ✅ frontend afa37df |
| 5 | P2 | UI / i18n | `components/Toast.tsx` | Muvaffaqiyat aniqlash faqat inglizcha so'zlarga qarardi: o'zbekcha uzatilgan "Do'st qo'shildi!" va "X is now your friend!" qizil (xato) nuqta bilan chiqardi | Asl va tarjima matn birga tekshiriladi, kalit so'zlar kengaytirildi | ✅ frontend 9b89463 |
| 6 | P2 | i18n | `i18n/messages.ts`, `Matching.tsx` | "X sent you a friend request", "X is now your friend!", "Search settings" tarjimasiz | Pattern va `tr()` qo'shildi, test | ✅ frontend afa37df |
| 7 | P2 | A11y | `App.tsx` | Kirgandan keyin `<html lang>` har doim `en`, A1–A2 da interfeys o'zbekcha | Interfeys tiliga mos (`useLang`) | ✅ frontend 9b89463 |
| 8 | P2 | Frontend | `pages/Chat.tsx` | `try { endSession() } catch {}` await'siz — rad etish ushlanmaydi; sherik ketganda (404 normal) Sentry'ga shovqin | `.catch(() => {})` | ✅ frontend 9b89463 |
| 9 | P2 | Xavfsizlik | `routes/*.ts` (11 joy) | 500 javoblarida `message: err.message` — prod'da Prisma/SQL ichki matni mijozga chiqardi | Faqat logda qoladi | ✅ backend fdbf641 |
| 10 | P2 | Backend race | `routes/sessionRoutes.ts` | `/session/:id/end`: tekshiruv va yozish alohida — ikki tomon bir vaqtda tugatsa `ended_at` qayta yozilardi (hisob idempotent, pulga ta'sir yo'q) | `updateMany where status='active'` | ✅ backend fdbf641 |
| 11 | P2 | Admin / backend | `routes/admin/adminContentRoutes.ts` | Broadcast tugma havolasi tekshirilmasdi: noto'g'ri URL bilan Telegram har xabarni rad etadi | `https://` yoki `tg://` talab qilinadi | ✅ backend 75e1256 + 675c370 |
| 12 | P3 | Dizayn tizimi | `SpeakingQuestions.tsx`, `Avatar.tsx`, `Settings.tsx`, `CallControls.tsx` va b. | ~200 ta qattiq yozilgan hex rang `global.css` tokenlaridan tashqarida; tema o'zgarishida nomuvofiqlik xavfi | Bosqichma-bosqich tokenlarga o'tkazish (ko'z bilan tekshiruv bilan) | ⏳ |
| 13 | P3 | UX | `pages/Onboarding.tsx` | "O'tkazib yuborish" darajani B1 qiladi → interfeys darhol inglizchaga o'tadi | Egasi qarori: o'tkazishda A2 yoki savol | ❌ qaror: B1 qoladi (qarorlar.md) |
| 14 | P3 | UX | `pages/Matching.tsx` | Do'stga qo'ng'iroqda mijoz taymauti yo'q: do'st javob bermasa qo'ng'iroq qiluvchi o'zi bekor qilguncha kutadi (server 10 daqiqada tozalaydi) | 60 s dan keyin "javob bermadi" holati | ⏳ |
| 15 | P3 | Backend | `routes/authRoutes.ts` | Yangi foydalanuvchining bir vaqtdagi ikki kirishi `telegram_id` unique xatosi → 500 (ilk ochilishda takrorlandi: "Could not sign in" ekrani) | P2002 da mavjud qator o'qiladi | ✅ backend 64f8ec3 |
| 16 | P3 | Performance | `App.tsx` | `@tanstack/react-query` faqat bitta `useMutation` uchun boshlang'ich bundle'da | Olib tashlash (alohida tasdiq bilan) | ⏳ |
| 17 | P3 | A11y | `Avatar.tsx`, `LoadingScreen.tsx`, `MicPermissionModal.tsx` | Bir nechta `aria-label`/`title` faqat inglizcha | `trNow()` | ⏳ |
| 18 | P3 | Backend | `server.ts` | `GET /reviews` ochiq deb yozilgan, lekin `userRoutes`dagi `router.use(authenticate)` tufayli token talab qiladi (landing `/public/landing` ishlatadi, ta'sir yo'q) | Hujjatlashtirish yoki `publicRoutes`ga ko'chirish | ⏳ |

## Ijobiy tomonlar (tekshirildi)
- Telegram: `expand`, `disableVerticalSwipes`, tema (`themeChanged`, header/bg rangi), BackButton har ekranda, suhbatda yopishni tasdiqlash, safe-area `env()` bilan.
- Juftlash: premium birinchi, 4 bosqichli moslik, bloklar, yaqindagi sheriklarni kechiktirish; kunlik limit sweeper restart'ga chidamli.
- Prisma: asosiy so'rovlar uchun indekslar sxemada ham, boot SQL'da ham bor; N+1 topilmadi.
- Bundle: LiveKit (147 KB gzip) faqat Chat ochilganda yuklanadi; boshlang'ich JS ~117 KB gzip.

## Tekshirilmagan
- Real qurilmada/Telegram ichida UI, klaviatura, safe area, LiveKit ovozi.
- Production deploy natijasi (GitHub Actions'ni bu muhitdan ko'rib bo'lmadi).
