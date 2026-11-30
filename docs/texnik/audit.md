# Texnik tayyorlik auditi: reklamadan oldin

**Sana:** 2026-11-30 · **Kim:** QA / backend / devops auditi (kod o'zgartirilmadi)
**Ko'rib chiqilgan kod:** `tilochai-backend` @753d099, `tilochai-frontend` @ffd79ef, `tilochai-admin` @4b59e71.
Audit paytida `tiloch-tayyorlash` branchiga parallel commitlar tushdi: backend 4d6ce0a (M-2, M-3 tuzatildi)
va 2a59322, frontend 967ee9b (referal matni). Ular hali merge/deploy qilinmagan. Holati jadvalda ko'rsatilgan.

## 1. Qisqa xulosa

**Reklamaga tayyormi: SHARTLI.** Asosiy yo'l (kirish, onboarding, juftlashtirish, qo'ng'iroq,
daqiqa hisoblash) ishlaydi va yaxshi o'ylangan: daqiqani ikki marta hisoblashdan himoya bor,
ban, CORS, initData tekshiruvi, admin token to'g'ri qilingan. Lokal yuklama sinovida 200 ta
bir vaqtdagi yangi kirish (`/auth/telegram` + `/me`) xatosiz o'tdi (p50 0,56 s, p95 0,89 s).
Bundle kichik: birinchi ochilishda ~120 kB gzip, LiveKit (147 kB gzip) faqat qo'ng'iroqda yuklanadi.

Lekin reklama pulini **o'lchab bo'lmaydi** va **deploy jarayoni buzilgan**:
1. Qaysi reklama kanali foydalanuvchi olib kelganini saqlaydigan joy kodda yo'q (K-3).
2. Deploy'dagi `prisma db push` analitika jadvalini o'chirmoqchi bo'ladi: deploy yo yiqiladi,
   yo analitika har deployda o'chadi (K-1).
3. Kirishdagi rate limit IP bo'yicha 5 daqiqada 30 ta. Mobil operatorlarning umumiy IP'si (CGNAT)
   ortida reklama oqimi birinchi ekranda 429 olishi mumkin (K-2).
4. Xatolarni kuzatish tizimi (Sentry va shu kabi) yo'q: reklama paytida nima sinayotganini
   faqat serverdagi PM2 loglaridan bilib olish mumkin (M-1).

Quyidagi "albatta tuzatish kerak" ro'yxati (5-bo'lim) bajarilsa va egasi 6-bo'limdagi
tekshiruvlarni qilsa, reklama boshlash mumkin.

## 2. Qanday tekshirildi
- Uchala repo kodi qo'lda o'qildi: auth, socketService, matchingService, sessionAccounting,
  referral, AI marshrutlari, admin auth, rate limit, CORS, deploy, frontend auth/socket.
- Lokal backend'ga so'rovlar (`?user=N` test login): bir xil yangi foydalanuvchi uchun 4–6 ta
  parallel `/auth/telegram` -> 2–3 tasi **500** (K-bo'limdagi Kc-1); himoyalanmagan
  `GET /reviews` -> 401 (Kc-3).
- `prisma migrate diff` (DB -> schema.prisma, faqat o'qish): natija `DROP TABLE "analytics_events"`.
- `npm run build` (`VITE_API_URL=https://ci.invalid`), keyin `dist/` o'chirildi.
- 200 parallel kirish yuklama skripti (lokal, dev rejimda, rate limit o'chiq).
- Production serverga, uning loglari, PM2 va Postgres sozlamalariga kirish yo'q: ular bilan
  bog'liq gaplar **taxmin** deb belgilangan.

## 3. Topilmalar jadvali

Jiddiylik: **K** = kritik, **M** = muhim, **Kc** = kichik.

| # | Jiddiylik | Muammo | Dalil (fayl:qator) | Qanday takrorlanadi | Aniq yechim |
|---|---|---|---|---|---|
| K-1 | kritik | Deploy `prisma db push` `analytics_events` jadvalini o'chirmoqchi bo'ladi: jadval faqat `ensureDbSchema()` da yaratiladi, `schema.prisma` da yo'q. Jadvalda yozuv bo'lsa `db push` `--accept-data-loss` so'rab xato bilan chiqadi va `set -e` deploy'ni to'xtatadi (yangi kod ishga tushmaydi). Jadval bo'sh bo'lsa, u har deployda o'chiriladi | `backend/.github/workflows/deploy.yml:65`, `backend/src/db/prisma.ts:392-399`, `backend/prisma/schema.prisma` (model yo'q) | `npx prisma migrate diff --from-url $DATABASE_URL --to-schema-datamodel prisma/schema.prisma --script` -> `DROP TABLE "analytics_events"` | `schema.prisma` ga `AnalyticsEvent` modelini qo'shing (id, user_id uuid FK, event, meta Json?, created_at, `@@index([createdAt, event])`, `@@map("analytics_events")`). Ustun turlari DB'dagidek bo'lsin. So'ng `migrate diff` bo'sh chiqishini tekshiring |
| K-2 | kritik (CGNAT darajasi: taxmin) | `/auth/telegram` limiti IP bo'yicha **5 daqiqada 30 ta**. Har ochilish = 1 kirish. Kodning o'z izohi aytganidek, O'zbekiston mobil tarmoqlarida bitta IP ortida minglab abonent bo'ladi. Reklama oqimida ular birinchi ekranda "Too many requests" ko'radi. Umumiy limit ham IP bo'yicha (1000/daq) | `backend/src/middleware/rateLimit.ts:31-34`, `:62-73` (CGNAT izohi va global limit), `server.ts:126` | Production'da bitta IP'dan 5 daqiqada 31 marta ilovani ochish -> 429 | Kirish limitini IP bo'yicha emas, **initData ichidagi Telegram `user.id`** bo'yicha hisoblang (keyGenerator'da body'dan `user` ni o'qish; imzo tekshiruvi baribir keyin bo'ladi). IP uchun faqat keng zaxira limit qoldiring (masalan 600/5 daq). `globalLimiter` ni 3000+/daq ga ko'taring |
| K-3 | kritik (reklama maqsadi uchun) | Reklama kanalini o'lchab bo'lmaydi. Start parametr faqat referal kodi sifatida ishlatiladi: kod topilmasa jimgina tashlanadi, `pending_referrals` dan ham o'chiriladi. `users` da `source`/`utm` ustuni yo'q. `auth_ok`, `premium_paid`, `referral_completed` hodisalari e'lon qilingan, lekin hech qayerda yuborilmaydi | `backend/src/services/referralService.ts:38-58`, `routes/authRoutes.ts:115-118,177-182`, `bot.ts:214-218`, `prisma/schema.prisma:10-82`, `frontend/src/api/endpoints.ts:122-137` | `t.me/tilochaibot?start=ig_nov` orqali kiring: DB'da "ig_nov" hech qayerda qolmaydi | `users.acquisition_source VARCHAR(64)` (+ `acquired_at`) qo'shing. Yangi foydalanuvchi yaratilganda (`authRoutes.ts:158`) start parametr (yoki `pending_referrals`) `src_` bilan boshlansa, uni yozing; referal kodlari esa avvalgidek ishlasin. Bot `/start` payload'ini ham yangi user uchun saqlang. Frontend'da kirishdan keyin `trackEvent('auth_ok', {isNew, source})` yuboring. Admin panelga "manba bo'yicha: ro'yxatdan o'tdi / 1-qo'ng'iroq / premium" jadvali |
| M-1 | muhim | Xatolarni kuzatish yo'q: uchala `package.json` da Sentry yoki boshqasi yo'q. Frontend `ErrorBoundary` xatoni faqat `console.error` qiladi. Backend'da qisman `pino`, qisman `console.*` | `backend/package.json`, `frontend/src/components/ErrorBoundary.tsx:24-25`, `backend/src/server.ts:34-45` | Telefonda JS xatosi bo'lsa, siz bu haqda hech qachon bilmaysiz | `@sentry/node` (Express error handler, `unhandledRejection`) va `@sentry/react` (ErrorBoundary `componentDidCatch`) qo'shing. DSN env orqali bersin. Bepul tarif yetadi |
| M-2 | muhim (**branchda tuzatilgan**, 4d6ce0a: `premiumExpiry.ts` har 10 daqiqada `is_premium` ni o'chiradi) | Premium muddati tugagani backend'da tekshirilmaydi. `is_premium` ni `false` qiladigan job yo'q. Juftlashtirish, kunlik limit sweeper'i, lobby va AI faqat `isPremium` flag'iga qaraydi. Natijada muddati tugagan foydalanuvchi cheksiz gaplashaveradi, UI esa (u `premiumUntil` ga qaraydi) uni bepul deb ko'rsatadi | `backend/src/services/socketService.ts:380,488,691`, `routes/lobbyRoutes.ts:27`, `routes/aiPartnerRoutes.ts:137`, `routes/userRoutes.ts:275,289` va farqi: `routes/authRoutes.ts:23-26` | Userga 1 oy premium bering, DB'da `premium_until` ni kechagi sanaga qo'ying va 15+ daqiqa gaplashing: kesilmaydi | `isPremiumActive(u) = u.isPremium && (!u.premiumUntil \|\| u.premiumUntil > now)` yordamchi funksiyasini yozib, hamma joyda ishlating. Sweeper `select` iga `premiumUntil` ni qo'shing. Qo'shimcha: soatlik `UPDATE users SET is_premium=false WHERE premium_until < now()` |
| M-3 | muhim (**branchda tuzatilgan**, 4d6ce0a) | Premium uzaytirilganda qolgan kunlar yo'qoladi: `premium_until = now() + N oy` | `backend/src/routes/admin/adminUserRoutes.ts:83-96` (753d099 holati) | 20 kuni qolgan userga yana 1 oy bering: 30 kun qoladi, 50 emas | `premium_until = GREATEST(COALESCE(premium_until, now()), now()) + N oy` |
| M-4 | muhim | Telegram Stars to'lovi kodda **yo'q**: `pre_checkout_query` va `successful_payment` handler'lari yo'q, `payments` jadvaliga hech kim yozmaydi. Swagger'da `/payments/stars/invoice` bor, marshrut esa yo'q. Premium faqat kartaga o'tkazma va skrinshotni DM qilish bilan sotiladi, admin uni qo'lda yoqadi. Shuning uchun "ikki marta hisoblash" va "refund" xavfi hozir yo'q, lekin reklama oqimida qo'lda tasdiqlash tor joy bo'ladi | `backend/src/bot.ts` (handler yo'q), `src/docs/swagger.ts:322`, `src/db/migrations/019_payments.sql`, `frontend/src/pages/Premium.tsx:19-81` | `grep -rn successful_payment src` bo'sh | Qisqa muddatda: hujjatdagi "Stars" va'dasini olib tashlang, admin panelda tez "premium berish" tugmasini tayyorlang. To'liq yechim: `createInvoiceLink` (XTR), `bot.on('pre_checkout_query')` (ok), `bot.on(message('successful_payment'))` ichida `payments.charge_id UNIQUE` ga `INSERT ... ON CONFLICT DO NOTHING RETURNING` va faqat yangi qator bo'lsa premium bering (M-3 formulasi bilan). Refund: admin'da `refundStarPayment` + premium'ni qaytarib olish |
| M-5 | muhim | Server qayta ishga tushganda (har deploy `pm2 reload`, bitta instans) disconnect taymerlari xotirada yo'qoladi va sessiyalar `active` bo'lib qoladi (3 soatlik sweeper'gacha). Shunday user "Find partner" bossa, server `already_in_call` yuboradi, frontend esa bu hodisani tinglamaydi: user timeout'gacha "searching" ko'radi va bu qayta-qayta takrorlanadi | `backend/src/services/socketService.ts:365-376,584-610,782-788`, `frontend/src/hooks/useSocket.ts` (`already_in_call` yo'q), `server.ts:170-177` | Qo'ng'iroq paytida backend'ni restart qiling va bir user ilovani yopsin. Qayta ochganda u juftlasha olmaydi | (a) Ishga tushishda `UPDATE sessions SET status='ended', ended_at=now() WHERE status='active' AND kind<>'ai' AND started_at < now()-interval '2 minutes'` + `bankSessionMinutes`. (b) Frontend'da `already_in_call` ni tinglang: `POST /session/:id/end` ni chaqirib, `start_matching` ni qayta yuboring (yoki chatga qaytaring) |
| M-6 | muhim | AI suhbat daqiqalarini klient o'zi xabar qiladi (`/ai-partner/session-end`). Ilova yopilsa yoki so'rov yuborilmasa, daqiqa yozilmaydi, ya'ni bepul user OpenAI'dan cheksiz foydalanadi (faqat 45 so'rov/daq limiti bor) | `backend/src/routes/aiPartnerRoutes.ts:565-580`, `frontend/src/pages/AiTalk.tsx:148-172` (`pagehide`/`sendBeacon` yo'q) | AI suhbatni boshlab, Telegram'ni "end" bosmasdan yoping: `daily_minutes` o'zgarmaydi | Daqiqani server hisoblasin: suhbat boshida `ai_sessions` yozuvi yarating, har `/chat`/`/stream` da `last_turn_at` ni yangilang, sweeper `last_turn_at - started_at` ni hisoblasin. Yoki har turn uchun kamida 1 daqiqa yozilsin. Vaqtinchalik: `pagehide` da `navigator.sendBeacon` |
| M-7 | muhim | Referal suiiste'moli: (1) bonus darhol beriladi, taklif qilingan odam hech narsa qilmagan bo'lsa ham; (2) **eski** user ham (agar `referredBy` bo'sh bo'lsa) istalgan keyingi kirishda referal sifatida yozilishi mumkin; (3) A->B va B->A o'zaro taklif ham ishlaydi. Soxta Telegram akkauntlari bilan cheksiz bepul daqiqa olish mumkin | `backend/src/routes/authRoutes.ts:177-182`, `services/referralService.ts:51-88` | Ikkita akkaunt bir-birining havolasini ochsa, ikkalasi ham +15 oladi | Faqat `isInserted` bo'lganda attribution qiling. Bonusni taklif qilingan user birinchi hisoblangan sessiyani (≥2 daq) tugatganda bering (`referrals.rewarded_at`). Referrer uchun kunlik/haftalik limit qo'ying (masalan 10). O'zaro referalni taqiqlang |
| M-8 | muhim | Deploy = bitta instansni qayta ishga tushirish: navbatdagi hamma, xususiy xonalar va socket'lar uziladi (M-5 ga qarang). Bundan tashqari `ecosystem.config.cjs` dagi nom `suhbatdosh-backend`, deploy esa `tilochai-backend` ni qayta yuklaydi. Ikkita fayl bir-biriga mos emas | `backend/ecosystem.config.cjs:4`, `.github/workflows/deploy.yml:65-69` | Reklama paytida `main` ga push qiling: barcha jonli suhbatlarda socket uziladi | Reklama paytida deploy'ni faqat kam yuklamali soatlarda qiling. Ecosystem nomini `tilochai-backend` ga to'g'rilang. Deploy'dan oldin `pg_dump` qadamini qo'shing (6-bo'lim) |
| M-9 | muhim (taxmin) | LiveKit token 4 soat yashaydi. Kunlik limit tugaganda server faqat xonani o'chiradi (`deleteRoom`). LiveKit odatda xonani birinchi qo'shilishda avtomatik yaratadi, shuning uchun o'zgartirilgan klient o'sha token bilan qayta ulanib, bepul gaplashishi mumkin | `backend/src/services/livekitService.ts:52-69`, `socketService.ts:719-722` | Limitga yetgach, eski token bilan `room.connect` qiling | Xona yaratishni serverga o'tkazing (`createRoom`, LiveKit sozlamasida `auto_create: false`) yoki token TTL'ni qolgan daqiqalarga teng qiling (+1 daq). Limitda `removeParticipant` ham chaqiring |
| M-10 | muhim (taxmin) | Postgres ulanish puli Prisma standartida (`num_cpus*2+1`, 2 vCPU'da 5 ta). `DATABASE_URL` da `connection_limit` yo'qligi kodda ko'rinadi, prod qiymati noma'lum | `backend/src/db/prisma.ts:4` | Yuzlab parallel so'rovda P2024 (pool timeout) | `DATABASE_URL` ga `?connection_limit=20&pool_timeout=20` qo'shing (Postgres `max_connections` dan kam bo'lsin) |
| Kc-1 | kichik | Yangi user bir vaqtda 2 marta kirsa, `findUnique` dan keyin `create` -> unique xato -> **500**. Javobga Prisma xabari va server fayl yo'li ham chiqadi | `backend/src/routes/authRoutes.ts:136-170,199-204` | 4 ta parallel `POST /auth/telegram {"initData":"test:98762"}` -> 2 tasi 500 | `prisma.user.upsert` ishlating (yoki P2002 bo'lsa qayta o'qing). Prod'da `message` maydonini qaytarmang |
| Kc-2 | kichik | 401 olganda frontend token va user'ni o'chiradi. Izohda "qayta kiradi" deyilgan, lekin `useAuth` effekti `[]` bilan faqat bir marta ishlaydi. Natijada user'siz bo'sh ekran qoladi | `frontend/src/api/client.ts:48-53`, `hooks/useAuth.ts:44,218` | 7 kundan keyin token muddati tugaganda yoki `JWT_SECRET` almashtirilganda | 401 da `setAppError(..., 'reload')` qiling yoki `useAuth` effektini `token` ga bog'lab qayta ishga tushiring |
| Kc-3 | kichik | `userRoutes` va `sessionRoutes` ildizga ulangan va `router.use(authenticate)` qiladi. Shuning uchun ulardan keyin keladigan **hamma** yo'l auth talab qiladi (ochiq `GET /reviews`, 404 sahifa -> 401), `authenticate` esa bir so'rovda 2–3 marta ishlaydi | `backend/src/routes/userRoutes.ts:87`, `sessionRoutes.ts:47`, `server.ts:129-136` | `curl localhost:3001/reviews` -> 401 | Ularni yo'l prefiksi bilan ulang yoki `authenticate` ni har bir route'ga alohida bering |
| Kc-4 | kichik | Socket'dagi `send_message`/`typing` uchun tezlik limiti yo'q: sherikni spam bilan to'ldirish va DB'ga ko'p yozish mumkin | `backend/src/services/socketService.ts:266-307` | Siklda `send_message` yuboring | Socket bo'yicha token-bucket qo'ying (masalan 5 xabar / 5 s) |
| Kc-5 | kichik | "Faqat ayollar" filtri jinsni user o'zi tanlashiga tayanadi: erkak `gender='female'` qo'yib, filtrdan o'tishi mumkin | `backend/src/routes/userRoutes.ts:309`, `socketService.ts:422` | `PUT /me {"gender":"female"}` | Jinsni bir marta o'zgartirishga ruxsat bering, shikoyatda admin'ga ko'rsating. UI'da filtrni "kafolat" deb va'da qilmang |
| Kc-6 | kichik | LiveKit kalitlari noto'g'ri bo'lsa, `pairUsers` xatoda ikkalasini navbatga qaytaradi, ticker har 1,5 s da ularni yana juftlaydi. Natijada cheksiz sikl, loglar to'ladi, user abadiy "searching" ko'radi | `backend/src/services/socketService.ts:877-898,947-955,622-631` | `LIVEKIT_API_KEY` siz juftlashtirish | Xatoda klientga `match_error` yuboring va navbatdan chiqaring, takrorni sekinlashtiring |
| Kc-7 | kichik | `/health` DB'ni tekshirmaydi: Postgres o'chiq bo'lsa ham "ok" qaytaradi, deploy tekshiruvi ham o'tib ketadi | `backend/src/server.ts:96-98` | Postgres'ni to'xtatib `/health` ni chaqiring | `/health` da `SELECT 1` (timeout 2 s), xatoda 503 |
| Kc-8 | kichik | CORS regex'i istalgan `tilochai-*.vercel.app` loyihasiga ruxsat beradi (begona Vercel akkaunti ham shunday nom ola oladi). Auth Bearer token bilan ishlagani uchun xavf past | `backend/src/config/cors.ts:38-40` | `tilochai-x.vercel.app` dan so'rov | Preview'larni `ALLOWED_ORIGINS` orqali aniq ro'yxat bilan bering yoki regex'ga team slug'ini qo'shing |
| Kc-9 | kichik | Telegram WebView: `disableVerticalSwipes()` va `enableClosingConfirmation()` chaqirilmaydi. Yangi Telegram versiyalarida pastga surish qo'ng'iroq paytida ilovani yopib yuboradi | `frontend/src/main.tsx:6-13` (chaqiruv yo'q) | Android/iOS'da chat ekranida pastga suring | `main.tsx` da `WebApp.isVersionAtLeast('7.7') && WebApp.disableVerticalSwipes()`. Chat/AI ekranida `enableClosingConfirmation()`, chiqishda `disable...` |
| Kc-10 | kichik | Kunlik eslatma sweeplari har turda 50–60 user bilan cheklangan. Reklamadan keyin yangi userlarning ko'pchiligiga eslatma yetib bormaydi | `backend/src/services/engagementService.ts:66,139,206,257` | Bir kunda 500 yangi user | Partiyalab yuborishga o'tkazing (broadcastService'dagi tezlik bilan) |
| Kc-11 | kichik | Deploy faylida server IP'si va `root` SSH ochiq yozilgan | `backend/.github/workflows/deploy.yml:48-49` | Repo'ni o'qish | IP'ni faqat secret'da saqlang, alohida `deploy` user'iga o'ting |

Yaxshi holatdagi joylar (o'zgartirish shart emas): initData HMAC + `timingSafeEqual` + yosh
tekshiruvi (`middleware/telegram.ts`); prod'da test login va Swagger yopiq; JWT/ADMIN secret
prod'da majburiy (`config/env.ts:62-91`); admin login brute-force limiti va 8 soatlik token;
daqiqalar `minutes_counted` bilan bir SQL'da idempotent hisoblanadi (`sessionAccounting.ts`);
banned user socket handshake'da to'xtatiladi; bot xabarlarida HTML escape qilinadi; e'lonlar
moderatsiyadan o'tadi; React'da foydalanuvchi matni uchun `dangerouslySetInnerHTML` yo'q;
OpenAI so'rovlarida timeout bor (30–90 s); body limiti 256 kB.

## 4. Yuklama va ishonchlilik bo'yicha qisqacha
- **Bitta instans** (`instances: 1`, Redis adapter ixtiyoriy va o'rnatilmagan). Navbat, socket
  xaritasi va taymerlar xotirada. Yuzlab user uchun bu yetadi: matching O(n²), lokal 200 kirish
  muammosiz o'tdi. Asosiy xavf restart (M-5, M-8), quvvat emas.
- **OpenAI:** timeout va 429 tavsifi bor. Xarajatni kunlik daqiqa limiti cheklashi kerak edi,
  lekin M-6 tufayli AI uchun bu limit ishlamaydi.
- **LiveKit:** token lokal imzolanadi. Tarif limiti (bir vaqtdagi ishtirokchilar) egasi tomonidan
  tekshirilishi kerak.
- **Loglar:** PM2 stdout. Log rotatsiyasi repo'da sozlanmagan (taxmin: `pm2-logrotate` yo'q).
- **Backup:** repo'da backup skripti yoki deploy oldidan dump yo'q.

## 5. Reklamadan oldin albatta tuzatish kerak (dasturchi uchun)
1. **K-1:** `schema.prisma` ga `AnalyticsEvent` modelini qo'shing.
   `npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --script`
   bo'sh chiqsin (lokal va prod DB'da). CI'ga shu diff'ni "bo'sh bo'lishi shart" qadami sifatida qo'shing.
2. **K-2:** `authLimiter` keyGenerator'ini `tg:<initData.user.id>` ga o'tkazing (initData'ni parse
   qiling, imzosiz bo'lsa IP'ga qayting). Limit: user uchun 20/5 daq, IP zaxirasi 600/5 daq.
   `globalLimiter` ni 3000/daq ga ko'taring. Testda: bitta IP'dan 50 xil user -> hammasi 200.
3. **K-3:** `users.acquisition_source` + `acquired_at` ustunlari (schema.prisma'da). `src_<kanal>`
   start parametrini yangi user yaratishda yozing (Mini App `startapp` va bot `/start` ikkalasi
   uchun). Referal kodlari ishlashda davom etsin. `trackEvent('auth_ok', {isNew, source})` qo'shing.
   `premium_paid` hodisasini admin premium berganda server tomonida yozing. Admin'da manba
   bo'yicha voronka: yangi user -> onboarding -> birinchi qo'ng'iroq -> premium.
4. **M-1:** Sentry (backend + frontend + admin), `release` = git SHA. `unhandledRejection` va
   Express error handler'ga ulang.
5. **M-2 + M-3:** `tiloch-tayyorlash` dagi 4d6ce0a ni PR orqali merge qilib deploy qiling. Test qiling:
   muddati o'tgan premium ≤10 daqiqada oddiy userga aylanadi va 15 daqiqada kesiladi.
6. **M-5:** startup'da yetim `active` sessiyalarni yopish + frontend'da `already_in_call` handler'i.
7. **M-6:** AI daqiqalarini server tomonida hisoblash (yoki kamida `pagehide` + `sendBeacon`
   va har turn uchun minimal yozuv).
8. **M-7:** referalni faqat yangi userga, bonusni birinchi haqiqiy sessiyadan keyin berish,
   referrer'ga kunlik limit.
9. **Kc-1, Kc-2, Kc-7, Kc-9:** upsert, 401 da qayta kirish, `/health` da DB tekshiruvi,
   `disableVerticalSwipes`. Hammasi kichik, lekin birinchi taassurotga ta'sir qiladi.

## 6. Egasi o'zi qilishi kerak bo'lgan ishlar
1. **NODE_ENV tekshiruvi:** serverda `pm2 env <id> | grep NODE_ENV` -> `production` chiqishi
   kerak. Aks holda barcha rate limit'lar o'chiq va `/docs` ochiq bo'ladi (`rateLimit.ts:22`,
   `server.ts:108`). Tekshirish: `curl https://<api>/docs` -> 404 bo'lishi kerak.
   `ALLOW_TEST_LOGIN` prod `.env` da bo'lmasin.
2. **PM2 nomi:** `pm2 ls` da qaysi nom ishlayotganini ko'ring (`tilochai-backend`). Ikkinchi
   eski jarayon (`suhbatdosh-backend`) bo'lmasin, aks holda bot 409 Conflict beradi.
3. **Backup:** Postgres uchun kunlik avtomatik `pg_dump` (7–14 kun saqlash, serverdan tashqariga:
   masalan Hetzner Storage Box/S3). Deploy'dan oldin qo'lda dump oling. Bitta tiklash sinovini
   qiling.
4. **Postgres:** `DATABASE_URL` ga `connection_limit=20&pool_timeout=20` qo'shing va
   `max_connections` ni tekshiring (M-10).
5. **nginx:** `X-Forwarded-For` to'g'ri uzatilsin (`trust proxy 1`). Cloudflare ham bo'lsa, hop
   soni 2 bo'ladi, ayting. WebSocket `Upgrade` headerlari va `proxy_read_timeout ≥ 75s` bo'lsin.
6. **Kalitlar:** `JWT_SECRET`, `ADMIN_SECRET` kamida 32 belgili tasodifiy qiymat bo'lsin. OpenAI
   kalitini admin paneldan emas, `.env` dagi `OPENAI_API_KEY` orqali bering (DB backup'iga
   tushmasin). OpenAI'da oylik **xarajat limiti** (hard limit) qo'ying.
7. **LiveKit:** tarifdagi bir vaqtdagi ishtirokchilar va daqiqa limitini reklama hajmiga
   solishtiring. Xonani avtomatik yaratishni o'chirish mumkinmi, tekshiring (M-9).
8. **Monitoring:** UptimeRobot (yoki shunga o'xshash) bilan `/health` ni har 1 daqiqada
   tekshiring, xabar Telegram'ga kelsin. Sentry DSN yarating (M-1).
9. **Loglar:** `pm2 install pm2-logrotate` (disk to'lib qolmasligi uchun).
10. **Server xavfsizligi:** root SSH o'rniga deploy user'i, `ufw` (faqat 22/80/443), `fail2ban`.
11. **Reklama havolalari:** har kanal uchun alohida start parametr, masalan
    `t.me/tilochaibot?start=src_ig_nov` yoki `t.me/tilochaibot/app?startapp=src_tg_kanal1`
    (K-3 tuzatilgandan keyin). Reklama paytida deploy qilmang yoki kechasi qiling.
12. **Premium so'rovlari:** reklama paytida karta orqali to'lovlarni tez tasdiqlash uchun
    navbatchilik rejasi. Stars kerak bo'lsa, M-4 ni rejalashtiring.
