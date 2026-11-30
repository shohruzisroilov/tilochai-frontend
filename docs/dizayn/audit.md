# Tiloch: mahsulot va UX/dizayn auditi

**Sana:** 2026-11-30 · **Rollar:** mahsulot-menejeri + dizayner · **Muhit:** lokal (backend :3001, frontend :5173),
iPhone 13 o'lchami (390×664), light va dark (`?theme=dark`). AI va LiveKit kalitlari lokal yo'q, shu sababli
AI suhbat va haqiqiy qo'ng'iroq koddan baholandi. Skrinshotlar: `scratchpad/shots/ux/v2/` va `.../v3/`
(fayl nomlari jadvalda ko'rsatilgan; ular vaqtinchalik papkada, repoga qo'shilmagan).

## Qisqa xulosa
1. **"Aha" lahzasi yo'q:** hech kim onlayn bo'lmaganda yangi foydalanuvchi bosh sahifada bitta bo'sh karta ko'radi, qidiruv 35 soniyadan keyin "Everyone is busy" bilan tugaydi; AI o'chiq bo'lsa boshqa yo'l qolmaydi.
2. **Pul va qaytish oqimi uzilgan:** Premium faqat karta orqali qo'lda (skrinshot + 24 soatgacha kutish), Stars yo'q; eslatmalar faqat kamida 1 ta suhbatni tugatganlarga boradi, ya'ni reklamadan kelib, suhbat qilmay ketganlar hech qachon qaytarilmaydi.
3. **Ishonch va topiluvchanlik:** "My Progress" grafigi bo'sh kunlarni 60 daqiqa deb ko'rsatadi (yangi foydalanuvchida "7h"); Shorts, e'lonlar, IELTS/CEFR yashirin yoki o'chiq; Chats va Contacts tablari bir xil narsani ko'rsatadi.

## Yangi foydalanuvchi yo'li (qisqa)
| Qadam | Nima ko'rinadi | Baho |
|---|---|---|
| Landing (`01-landing.png`) | Kuchli sarlavha, "Start Speaking in Telegram" CTA, FAQ'da "15 daqiqa bepul" | Yaxshi. IELTS/Multilevel haqida bir og'iz ham yo'q, vaholanki SEO va auditoriya shunga qaratilgan |
| Onboarding (`02-onboarding.png`) | Faqat daraja tanlash (B1 standart), "Skip" | Tez, lekin maqsad (IELTS/Multilevel/kundalik), jins va mikrofon tayyorlovi so'ralmaydi |
| Bosh sahifa (`03-home.png`, `home-dark.png`) | Filter, "Invite online partners" + bo'sh karta, pastda "Find a perfect partner" | Qiymat va keyingi qadam tushuntirilmaydi; ekranning 60% bo'sh |
| Mikrofon (`matching.png`) | Qizil "Microphone access required" oynasi birinchi qidiruvda | Birinchi tajriba xato bilan boshlanadi (oldindan tushuntirish yo'q) |
| Qidiruv (`match-c-3.png`) | Taymer, "Search settings · A1–C2", 15 soniyadan keyin AI taklifi (faqat AI yoqilgan bo'lsa) | 35 s dan keyin timeout (`useMatch.ts:8`) |
| Suhbat tugashi (`session-end.png`) | Davomiylik, Good/Bad, "Find another partner", "Add Friend" | Progress, streak, qolgan daqiqalar yo'q |
| Limit (`limit-modal.png`, `session-end-limit.png`) | "Today's 15 mins used", Premium / Invite / Maybe tomorrow | Qachon tiklanishi aytilmaydi; suhbat oxirida Premium tugmasi ekrandan pastga tushib ketadi |
| Premium (`premium.png`, `premium-s1.png`) | 26 000 UZS, karta raqami, "Send Receipt to Admin" | Eng katta konversiya to'sig'i: qo'lda to'lov |

## Topilmalar jadvali (ICE = Ta'sir × Ishonch × Osonlik, kamayish tartibida)
| # | Muammo | Dalil | Ta'siri | Aniq yechim | T | I | O | ICE |
|---|---|---|---|---|---|---|---|---|
| 1 | Faollik grafigi suhbat bo'lmagan har kunni 60 daqiqa deb hisoblaydi. Yangi foydalanuvchi "7h · 0 practice sessions" ko'radi, barcha ustunlar to'la | `tilochai-backend/src/routes/userRoutes.ts:183` (`LEAST(NULL, 60)` Postgres'da 60 qaytaradi, LEFT JOIN bo'sh qatorlarida). API javobi: har kun `minutes:60, sessions:0`. `stats.png` | Ishonch yo'qoladi, progress ma'nosiz | `minutesExpr` ni `CASE WHEN s.id IS NULL THEN 0 ELSE LEAST(EXTRACT(EPOCH FROM (s.ended_at - s.started_at))/60, 60) END` ga almashtirish; test qo'shish | 7 | 10 | 9 | 630 |
| 2 | Birorta ham suhbatni tugatmaganlarga hech qanday eslatma bormaydi | `tilochai-backend/src/services/engagementService.ts:45-60, 109-135, 189-212, 234-255`: hamma so'rov `sessions ... status='ended'` ni talab qiladi | Reklamadan kelgan, birinchi urinishda sherik topmagan foydalanuvchi butunlay yo'qoladi (eng katta segment) | Yangi `sendFirstTalkNudge()`: `created_at` 20 soat–3 kun oldin, ended sessiya yo'q, `reminders_enabled`, kuniga 1 marta, 2 shablon ("Kechqurun 20:00–22:00 da ko'p odam onlayn"); `tick()` ga 19:00 da qo'shish | 9 | 8 | 7 | 504 |
| 3 | Voronkani o'lchab bo'lmaydi: qidiruv timeout, bekor qilish, mikrofon rad etilishi, Premium sotib olish hodisalari yuborilmaydi | `src/api/endpoints.ts:121-135` (`premium_paid` hech qayerda chaqirilmaydi); `src/hooks/useMatch.ts:62-67` timeout'da event yo'q | Reklama samarasini va qayerda tushib ketishini bilmaysiz | `match_timeout`, `match_cancel` (`elapsed` bilan), `mic_denied`, `limit_modal_premium_tap`, `limit_modal_invite_tap` qo'shish; backend `/events` ruxsat ro'yxatini (`lobbyRoutes.ts:~231`) kengaytirish | 7 | 8 | 8 | 448 |
| 4 | Jonli suhbat oxirida hech qanday progress yo'q (streak, bugungi daqiqalar, qolgan vaqt); limit holatida Premium tugmasi baho blokidan keyin ekrandan pastda | `src/pages/SessionEnd.tsx:136-225`; `session-end.png`, `session-end-limit.png` | Birinchi suhbatdan keyin "nima yutdim?" hissi yo'q; limit paytida Premium ko'rinmaydi | Birinchi suhbatda "Birinchi suhbatingiz! 🔥 1 kunlik streak" kartasi; "Bugun: 5 m · Qoldi: 10 m"; `reason==='daily_limit'` bo'lsa baho blokini `DailyLimitPrompt` dan keyinga o'tkazish va sarlavhadagi takroriy matnni qisqartirish | 7 | 8 | 7 | 392 |
| 5 | Bo'sh bosh sahifa: hech kim onlayn bo'lmasa faqat "No partners idle right now". Qiymat, ijtimoiy isbot, mavzular, maqsad yo'q | `src/pages/Home.tsx:298-332`; `03-home.png`, `home-dark.png` | Birinchi 10 soniyada foydalanuvchi nima qilishini va nega kerakligini tushunmaydi | Bo'sh holatni "Birinchi suhbatingiz" kartasiga almashtirish: 3 qadam (tugma → 5 daqiqa → mavzu kartalari yordam beradi), "Bugun N kishi mashq qildi", eng faol soatlar; AI yoqilgan bo'lsa ikkinchi CTA sifatida | 9 | 7 | 6 | 378 |
| 6 | Streak 0 bo'lganda butunlay yashirin, kunlik maqsad yo'q | `src/components/HomeHeader.tsx:25, 91` (`shown > 0`) | Odat shakllantiruvchi mexanika yangi foydalanuvchiga ko'rinmaydi | 0 da ham kulrang "🔥 0d" pill + bosilganda "Bugun 1 ta suhbat = streak boshlanadi"; Home'da "Kunlik maqsad: 5 daqiqa" progress chizig'i | 6 | 7 | 8 | 336 |
| 7 | Qidiruv 35 s dan keyin to'xtaydi; AI o'chiq bo'lsa yagona chiqish "Try again" | `src/hooks/useMatch.ts:8`; `src/pages/Matching.tsx:250-290, 372-385` | Kam onlayn bo'lgan paytda (reklama boshi) har bir urinish muvaffaqiyatsiz tugaydi | Timeout ekranida: "Sherik onlayn bo'lganda xabar bering" (bot orqali push), eng faol soatlar, AI (prod'da yoqilganini tekshirish); timeout'ni 60–90 s ga oshirish | 9 | 7 | 5 | 315 |
| 8 | Muhim funksiyalar topilmaydi: Shorts faqat Profile ichida; e'lonlar (`/listings`) backend'da bor, UI yo'q; IELTS/CEFR mock backend'da o'chiq (410), lekin CLAUDE.md va SEO kalit so'zlari ularga tayangan | `src/pages/Profile.tsx:413-420`; `tilochai-backend/src/server.ts:133, 139-141`; `src/i18n/translations.ts:121-122, 407-410` (ishlatilmaydi) | IELTS/Multilevel'ga tayyorlanayotgan auditoriya o'zi izlagan narsani topmaydi; marketing va mahsulot mos emas | Qaror: IELTS/CEFR qaytarilmaguncha reklama/landing matnlarida va'da qilinmasin. Navigatsiyada "Practice" tab (AI, Shorts, keyinchalik Mock, e'lonlar) | 7 | 9 | 5 | 315 |
| 9 | Premium faqat qo'lda karta orqali: o'tkazma → skrinshot → adminga yozish → 24 soatgacha kutish. Telegram Stars UI yo'q; karta raqami va ism klient kodida | `src/pages/Premium.tsx:19-22, 72`; `pm.starsTitle`, `pm.orCard` tarjimalari bor, lekin ishlatilmaydi; backend'da `019_payments.sql` bor, invoice route yo'q | To'lov niyatining katta qismi yo'qoladi; faollashish kechikadi | Stars invoice (`createInvoiceLink` + `WebApp.openInvoice`) ni asosiy yo'l qilish, karta ikkinchi darajali "Or pay by card"; karta ma'lumotlarini backend sozlamasidan olish | 10 | 8 | 4 | 320 |
| 10 | Chats va Contacts tablari takrorlanadi (ikkalasida "Friends"); Chats bo'sh holati mavjud bo'lmagan "Calls tab" ga yo'naltiradi | `src/components/BottomNav.tsx:14-40`; `src/pages/Friends.tsx:77-88, 484`; `04-chats.png`, `06-contacts.png` | 5 ta tabdan 2 tasi bitta funksiya; asosiy funksiyalarga joy qolmaydi | "Chats" va "Contacts" ni bitta "Friends" tabiga birlashtirish (segmentlar: Chats, Calls, Requests, Blocked); bo'shagan joyga "Practice" | 6 | 8 | 6 | 288 |
| 11 | Limit oynasida limit qachon tiklanishi va AI muqobili yo'q | `src/components/DailyLimitPrompt.tsx:20-60`; `limit-modal.png` | "Maybe tomorrow" noaniq; foydalanuvchi qachon qaytishini bilmaydi | "Yangi 15 daqiqa 00:00 da (Toshkent), 5 s 12 d qoldi" qatori; ertalabki eslatmaga obuna tugmasi | 5 | 7 | 8 | 280 |
| 12 | Profilda ona tili "en" ko'rinadi | `tilochai-backend/src/routes/authRoutes.ts:168` (`nativeLang: 'en'`); `src/pages/Profile.tsx:331`; `profile-dark.png` | Mayda, lekin "bu ilova men uchun emas" taassuroti | Yangi foydalanuvchiga `nativeLang: 'uz'`; profil yorlig'ini kod emas, nom bilan ko'rsatish (`uz` → "Uzbek") | 3 | 10 | 9 | 270 |
| 13 | Kontrast va o'lcham: oq matn `emerald-500` ustida ("Talk now", "NEW" ≈2.5:1); light rejimda `text-amber-300` oq/och fonda (Premium nomi); 39 joyda 9.5–11px matn | `src/pages/Home.tsx:260, 274`; `src/pages/Premium.tsx:187, 192`; `grep text-[9..11px]` | WCAG AA dan past, ayniqsa quyoshda telefonda | `emerald-600/700` ga o'tish; Premium'da `var(--vip-text)` token; minimal matn 12px, pill matnlari 11px dan kichik bo'lmasin | 4 | 8 | 8 | 256 |
| 14 | Bosh sahifada ikkita to'liq binafsha tugma raqobatlashadi (Refresh va asosiy CTA); "Invite online partners" sarlavhasi referal "Invite" bilan chalkashadi | `src/pages/Home.tsx:283-295`; `03-home.png` | Asosiy harakat aniq emas | Refresh'ni ikonka (ghost) tugmaga; sarlavhani "Online now" ga o'zgartirish | 4 | 7 | 9 | 252 |
| 15 | Onboarding faqat darajani so'raydi; mikrofon ruxsati birinchi qidiruvda qizil xato oynasi bilan chiqadi | `src/pages/Onboarding.tsx:41-142`; `src/components/MicPermissionModal.tsx`; `matching.png` | Shaxsiylashtirish (maqsad, jins filtri) va birinchi qo'ng'iroqqa tayyorgarlik yo'q | 2-qadam: maqsad (IELTS / Multilevel / kundalik) va ixtiyoriy jins; 3-qadam: "Ovoz bilan gaplashamiz" do'stona mikrofon so'rovi | 6 | 6 | 6 | 216 |

**Ijobiy tomonlar:** dark rejim izchil (token tizimi `src/styles/global.css:9-160`), tugmalar ko'pincha ≥44px,
bo'sh holatlarda matn bor, landing aniq va qisqa, haptic va ovozli fikr-mulohaza bor, eslatmalarda anti-spam cheklovlari yaxshi o'ylangan.

## Reklamadan oldin albatta qilish kerak
1. **Progress grafigini tuzatish (#1).**
   `tilochai-backend/src/routes/userRoutes.ts:183`: `minutesExpr` ni
   `CASE WHEN s.id IS NULL THEN 0 ELSE LEAST(EXTRACT(EPOCH FROM (s.ended_at - s.started_at)) / 60, 60) END` ga almashtiring
   (week/month va `all` tarmoqlari ikkalasi ham shu ifodani ishlatadi). Backend testiga: sessiyasiz foydalanuvchida
   `/stats/activity?range=week` hamma `minutes` 0 ekanini tekshiruvchi holat qo'shing.

2. **"Birinchi suhbat" eslatmasi (#2).**
   `tilochai-backend/src/services/engagementService.ts`: `sendFirstTalkNudge()` qo'shing. Tanlov: `u.created_at` 20 soatdan
   3 kungacha oldin, `NOT EXISTS (ended sessiya)`, `bot_blocked=false`, `reminders_enabled=true`,
   `unanswered_pings < MAX_UNANSWERED_PINGS`, yangi `last_first_nudge_at IS NULL` ustuni (Prisma sxemasiga qo'shing, `db push`
   haqidagi izohni o'qing). `tick()` ga `HOUR_FIRST_TALK = 19` da chaqiruv qo'shing. Matn (A2 ingliz): "Your first talk is
   waiting 🎙 Most people are online 20:00–22:00. 5 minutes is enough." Tugma: "🎙 Start my first talk".

3. **Bo'sh bosh sahifani "birinchi suhbat" ekraniga aylantirish (#5, #6, #14).**
   `src/pages/Home.tsx:298-332`: `stats.total_sessions === 0` bo'lsa bo'sh karta o'rniga "Your first talk" kartasi: 3 ta
   raqamli qadam, "Topics help you if you get stuck" va (AI yoqilgan bo'lsa) "Warm up with AI" ikkinchi tugmasi.
   `Home.tsx:283-295`: Refresh'ni 36px ikonka tugma (`bg-[var(--surface)]`) qiling, sarlavhani "Online now" ga o'zgartiring.
   `src/components/HomeHeader.tsx:91`: `shown > 0` shartini olib tashlang, 0 holatda kulrang pill ko'rsating.
   Matnlarni `src/i18n/translations.ts` ga kalit sifatida qo'shing (fayl boshidagi A2 qoidasiga rioya qiling).

4. **Qidiruv muvaffaqiyatsiz tugaganda chiqish yo'li (#7).**
   `src/hooks/useMatch.ts:8`: `MATCH_TIMEOUT_MS` ni 75 000 ga oshiring. `src/pages/Matching.tsx:250-290` (timeout ekrani):
   "Notify me when someone is online" tugmasi qo'shing (backend'da foydalanuvchini 2 soatlik "kutish" ro'yxatiga yozuvchi
   endpoint va bot xabari kerak); eng faol soatlarni ko'rsating. Reklamadan oldin prod'da AI yoqilganini (`/ai-partner/status`
   `enabled:true`) tekshiring, aks holda yagona fallback yo'q.

5. **Telegram Stars to'lovi (#9).**
   Backend: `createInvoiceLink` (XTR valyutasi) qaytaruvchi `POST /payments/stars/invoice` va bot'da `pre_checkout_query`
   + `successful_payment` ishlovchilari (`019_payments.sql` jadvaliga `charge_id` bilan idempotent yozish, `isPremium` va
   muddatni yoqish). Frontend `src/pages/Premium.tsx`: tepada Stars kartasi (`pm.starsTitle`, `pm.starsSub`) va
   `window.Telegram.WebApp.openInvoice(url, cb)`; `status==='paid'` da `trackEvent('premium_paid')` va `getMe()` qayta chaqirish.
   Karta blokini (`Premium.tsx:19-22`) `pm.orCard` sarlavhasi ostida yig'iladigan bo'limga o'tkazing, karta ma'lumotlarini
   backend sozlamasidan oling. Narx belgilash egasining ruxsati bilan.

6. **Voronka analitikasi (#3).**
   `src/api/endpoints.ts:121-135` turiga `match_timeout`, `match_cancel`, `mic_denied`, `limit_premium_tap`,
   `limit_invite_tap`, `first_talk_card_tap` qo'shing; `useMatch.ts` timeout/cancel, `MicPermissionModal.tsx` rad etish,
   `DailyLimitPrompt.tsx` tugmalarida chaqiring. Backend `/events` ruxsat etilgan ro'yxatiga (`tilochai-backend/src/routes/lobbyRoutes.ts`
   ~231-qator atrofida) xuddi shu nomlarni qo'shing.

7. **Suhbat oxiri va limit ekranlari (#4, #11).**
   `src/pages/SessionEnd.tsx`: `reason==='daily_limit'` bo'lsa baho blokini (`:186-210`) `DailyLimitPrompt` dan keyin
   ko'rsating va `:144-146` dagi uzun matnni "You used today's free minutes." ga qisqartiring. Oddiy tugashda statistik karta:
   "Today: X min · Left: Y min" va `stats.streakCount` (birinchi suhbatda "Day 1 🔥"). `src/components/DailyLimitPrompt.tsx`:
   Toshkent bo'yicha yarim tungacha qolgan vaqtni ko'rsatuvchi qator qo'shing.

8. **Marketing va'dasini mahsulotga moslash (#8, #10, #12).**
   IELTS/CEFR (`tilochai-backend/src/server.ts:139`) o'chiq ekan, reklama va landing (`src/components/PublicLanding.tsx`)
   matnlarida mock imtihon va'da qilinmasin (yoki egasi uni qayta yoqish haqida qaror qabul qilsin, `docs/qarorlar.md`).
   `src/pages/Friends.tsx:484` dagi "from the Calls tab" ni "from the Contacts tab" ga tuzating (yoki #10 birlashtirilgandan
   keyin yangilang). `tilochai-backend/src/routes/authRoutes.ts:168`: `nativeLang: 'uz'`, `src/pages/Profile.tsx:331` da kodni
   nomga aylantiring.
