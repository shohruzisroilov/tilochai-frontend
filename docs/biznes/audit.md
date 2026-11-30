# Tiloch: biznes va monetizatsiya auditi

**Sana:** 2026-11-30 · **Muallif:** biznes-maslahatchi (AI) · **Holat:** qoralama, egasi ko'rib chiqadi
**Manba:** `tilochai-frontend` va `tilochai-backend` kodi (bitta commit `753d099`). Production bazadagi sozlama
qiymatlari va real foydalanuvchi raqamlari ko'rilmadi, shuning uchun ular "tekshirish kerak" deb belgilangan.

## 1. Qisqa xulosa

1. Premium hozir bitta paket: **26 000 so'm/oy (~$2)**, faqat karta orqali qo'lda. Telegram Stars kodda **yo'q** (jadval bor, to'lov oqimi yo'q).
2. Bepul va Premium farqi faqat "daqiqa limiti". IELTS/CEFR mock serverda **o'chirilgan** (410), ya'ni Premium'ning eng kuchli qiymati sotilmayapti.
3. **Pul oqib ketyapti:** muddati tugagan Premium serverda cheksiz ishlashda davom etadi; AI suhbat daqiqalarini klient o'zi xabar qiladi, shuning uchun bepul AI amalda cheksiz.
4. AI suhbat daqiqasi ~$0.02 (taxmin), jonli suhbat ~$0.001. AI'ni ko'p ishlatadigan Premium foydalanuvchi oyiga $3–5 xarajat qiladi, $2 to'laydi: **zarar**.
5. Reklamadan oldin: 3 ta oqishni yopish, to'lov tushumini qayd etish, aktivatsiya va D1/D7 ni o'lchash. Shundan keyin narxni ko'tarish (2-variant: 39 000 so'm va paketlar).

## 2. Hozirgi model (kod dalillari bilan)

| Narsa | Bepul | Premium | Dalil |
|---|---|---|---|
| Kunlik suhbat (jonli + AI umumiy) | 15 daq/kun (kod default; 030-migratsiyada 10 edi, prod qiymatini admin panelda tekshirish kerak) | Cheksiz | backend `src/services/settingsService.ts:12`; `src/services/socketService.ts:380`; `src/routes/aiPartnerRoutes.ts:136-147` |
| Bitta sessiyada hisoblanadigan maks. vaqt | 60 daq (30 soniyadan kami hisoblanmaydi) | — | `src/services/sessionDuration.ts:12,15` |
| Referal bonusi | +15 daq har bir do'st uchun (faqat taklif qiluvchiga, muddatsiz) | — | `src/services/referralService.ts:7,74-80` |
| Ustuvor juftlashtirish | Yo'q | Navbatda birinchi | `src/services/matchingService.ts:84-95` |
| Toj belgisi | Yo'q | Bor | frontend `src/pages/Premium.tsx:208` |
| IELTS / CEFR mock | 3 + 3 umrbod (sozlama) | 3 + 3 kuniga (sozlama) | `settingsService.ts:23-26`, lekin **o'chiq**: `src/server.ts:138-141` (HTTP 410) |
| AI modellari | chat `gpt-4o-mini`, grader `gpt-5.5`, STT `gpt-4o-mini-transcribe`, TTS `gpt-4o-mini-tts` | bir xil | `settingsService.ts:15-18` |
| Narx | 0 | **26 000 so'm / 1 oy**, faqat Uzcard/Humo kartaga o'tkazma | `Premium.tsx:21,192` |
| Ko'p oylik paket | — | Kodda yo'q (admin qo'lda 1–120 oy beradi) | backend `src/routes/admin/adminUserRoutes.ts:69-98` |
| Telegram Stars | — | Yo'q: `payments` jadvali va swagger yozuvi bor, invoice/`successful_payment` handler yo'q | `src/db/migrations/019_payments.sql`, `src/docs/swagger.ts:322`, `src/bot.ts` (handler yo'q) |
| Aktivlashtirish | — | Skrinshot adminga Telegram'da, admin panelda qo'lda | `Premium.tsx:64-82,295` |

**Narx ekvivalenti (taxmin):** 26 000 so'm ≈ $2.0–2.1 (kurs ~12 500–13 000 so'm/$, tekshirish kerak).
Stars'da ekvivalent ≈ 100–150 Star (dasturchiga 1 Star ≈ $0.013 tushadi; tekshirish kerak).

**Paywall qayerda chiqadi:** limit tugaganda (`src/components/DailyLimitPrompt.tsx`, Home/Matching/SessionEnd),
Home sarlavhasi (`src/components/HomeHeader.tsx:63-83`), Home (`src/pages/Home.tsx:441`), Profil (`src/pages/Profile.tsx:268,280,438`).
Ya'ni paywall faqat "daqiqa tugadi" lahzasiga bog'langan; qiymat (natija, progress, imtihon bali) ko'rsatilgan joyda yo'q.

## 3. Unit-ekonomika

Rasmiy narxlar: `gpt-5.5` $5 / 1M kirish, $30 / 1M chiqish (manba: openai.com/api/pricing, agregatorlar orqali tasdiqlandi).
Qolganlari xotiradan, **taxmin, tekshirish kerak**: `gpt-4o-mini` $0.15/$0.60; `gpt-4o` $2.50/$10;
`gpt-4o-mini-transcribe` $0.003/daq; `whisper-1` $0.006/daq; `gpt-4o-mini-tts` ~$0.015/daq audio;
LiveKit Cloud ~$0.0005–0.001 / ishtirokchi-daqiqa (tarif rejasiga bog'liq).

### 3.1. Bitta birlik narxi

| Birlik | Formula | Taxmin | Natija |
|---|---|---|---|
| AI suhbat, 1 navbat | STT + chat + TTS | STT 10 s whisper (pastdagi 6-topilma) $0.001; chat ~1 500 kirish + 220 chiqish token $0.00036; TTS ~20 s $0.005 | **~$0.0065** |
| AI suhbat, 1 daqiqa | navbat × 3 | daqiqada ~3 navbat; sessiya oxiridagi xulosa juda arzon | **~$0.02** (agar chat `gpt-4o` bo'lsa ~$0.04) |
| Jonli suhbat, 1 daqiqa (bitta foydalanuvchi uchun) | LiveKit ishtirokchi-daqiqa | faqat audio | **~$0.0005–0.001** |
| IELTS mock (yoqilsa) | STT ~14 daq + examiner TTS ~2.5 daq + `gpt-5.5` grader | grader: ~6k kirish ($0.03) + 4–6k chiqish, reasoning bilan ($0.12–0.18) | **~$0.25–0.35** (030-migratsiyadagi $0.045 Gemini davri uchun edi, eskirgan) |
| Server + Postgres | doimiy | foydalanuvchi soniga bo'linadi | tekshirish kerak (VPS/PM2 hisobi) |

TTS AI xarajatining ~75% ini tashkil qiladi. Eng qimmat yagona funksiya — `gpt-5.5` bilan mock baholash.

### 3.2. Oylik xarajat (bitta foydalanuvchi)

| Profil | Formula | Natija/oy | Daromad/oy | Marja |
|---|---|---|---|---|
| Faol bepul, odatiy | 12 kun × 10 daq; 30% AI: 36 × $0.02 + 84 × $0.001 | **~$0.80** | $0 | −$0.80 |
| Faol bepul, faqat AI | 20 kun × 15 daq × $0.02 | **~$6.00** | $0 | −$6.00 |
| Bepul, AI "oqish" orqali (4-topilma) | 20 kun × 60 daq × $0.02 | **~$24** | $0 | −$24 |
| Bepul, 6 ta mock yoqilsa (bir martalik) | 6 × $0.30 | **~$1.80** bir marta | $0 | −$1.80 |
| Premium, jonli asosan | 25 kun × 30 daq; 20% AI: 150 × $0.02 + 600 × $0.001 | **~$3.60** | ~$2.05 | **−$1.55** |
| Premium, faqat jonli | 750 × $0.001 | **~$0.75** | ~$2.05 | +$1.30 |
| Premium, mock bilan (3+3/kun, yarmi ishlatsa) | 3 × 30 × $0.30 | **~$27** | ~$2.05 | −$25 |

**Xulosa:** 26 000 so'm faqat jonli suhbat uchun xarajatni qoplaydi. AI suhbat va mock Premium'da cheksiz yoki
kunlik 6 ta bo'lsa, model zarar qiladi. Yechim: AI daqiqalarini alohida hisoblash (fair use) va narxni ko'tarish.

### 3.3. Suiiste'mol qilish mumkin bo'lgan joylar
- **AI daqiqalari klientdan keladi** (`aiPartnerRoutes.ts:565-600`): ilova `session-end` yubormasa (yopib qo'ysa), daqiqa hisoblanmaydi; limit faqat navbat boshida tekshiriladi.
- **`/tts` endpointida limit yo'q** (`aiPartnerRoutes.ts:443-466`): har qanday matn, 4 000 belgigacha (`src/services/openaiClient.ts` `speak`), daqiqasiga 45 so'rov (`src/middleware/rateLimit.ts:57-60`).
- **Muddati tugagan Premium:** `is_premium` hech qachon `false` ga tushmaydi; faqat `authRoutes.ts:23-26` `premium_until` ni tekshiradi, server limitlari esa `socketService.ts:380,488,691`, `lobbyRoutes.ts:27`, `aiPartnerRoutes.ts:137`, `matchingService.ts:84` da faqat bayroqqa qaraydi.
- **Referal fermasi:** bonus ro'yxatdan o'tishning o'zida beriladi (`referralService.ts:66-80`), faollik shart emas; soxta Telegram akkauntlar = cheksiz bonus daqiqa.

## 4. Topilmalar va tavsiyalar (ICE bo'yicha)

ICE = Ta'sir × Ishonch × Osonlik (1–10). Kod o'zgarishlari alohida branch va PR orqali; narx o'zgarishi — egasining qarori.

| # | Topilma | Tavsiya (aniq o'zgartirish) | I | C | E | ICE |
|---|---|---|---|---|---|---|
| 1 | Muddati tugagan Premium serverda cheksiz ishlaydi | `isPremiumActive(user)` yordamchisini yaratish (`premium_until > now()`), `socketService.ts:380,488,691`, `lobbyRoutes.ts:27`, `aiPartnerRoutes.ts:137`, `matchingService.ts:84` da ishlatish; kuniga bir marta `is_premium=false WHERE premium_until < now()` | 8 | 10 | 9 | 720 |
| 2 | Uzaytirishda qolgan kunlar yo'qoladi: `premium_until = now() + oy` | `adminUserRoutes.ts:84-85,93-94`: `GREATEST(COALESCE(premium_until, now()), now()) + oy` | 6 | 10 | 10 | 600 |
| 3 | `/tts` limitsiz va matn uzunligi cheklanmagan | `aiPartnerRoutes.ts:443`: `limitReached` tekshiruvi + matnni 400 belgigacha kesish | 7 | 9 | 9 | 567 |
| 4 | AI daqiqalari klientga ishonadi | Serverda `ai_sessions` start vaqtini yozish, `/stream` har navbatda o'tgan vaqtni hisoblab limitni tekshirish; `session-end` faqat yakunlash | 9 | 8 | 6 | 432 |
| 5 | Qo'lda karta to'lovi: kechikish (24 soatgacha), shaxsiy karta, tushum hech qayerda qayd etilmaydi (`payments` faqat Stars uchun, admin statistikasi doim 0: `adminStatsRoutes.ts:53-57`) | 1-bosqich: admin Premium berganda `payments` ga yozuv (`method='card'`, summa so'mda); 2-bosqich: Telegram Stars invoice (`createInvoiceLink`, `pre_checkout_query`, `successful_payment` `bot.ts` da); 3-bosqich: Click/Payme/Uzum merchant (YaTT/MChJ kerak) | 9 | 8 | 5 | 360 |
| 6 | STT ehtimol doim `whisper-1` ga tushib qoladi (`verbose_json` ni `gpt-4o-mini-transcribe` qo'llamasligi mumkin) — 2× narx va sekinroq | `openaiClient.ts:567-570`: PM2 logida `transcription model ... unavailable` ni tekshirish; tasdiqlansa, yangi modelga `json` yuborib, pauza/aniqlikni boshqacha hisoblash | 5 | 6 | 8 | 240 |
| 7 | Premium sahifasida faqat "daqiqa" sotiladi; qiymat zaif ("Clean, uninterrupted…") | `Premium.tsx:196-214`: natijaga yo'naltirilgan afzalliklar (AI suhbatdosh, haftalik progress hisoboti, mock qaytsa — mock); ko'p oylik paketlar (pastdagi 6-bo'lim) | 7 | 6 | 7 | 294 |
| 8 | Referal: bonus faollikdan oldin beriladi; bot "ikkalangiz ham +15 olasiz" deydi (`bot.ts:109`), lekin taklif qilingan kishi hech narsa olmaydi | Bonusni do'st birinchi ≥3 daqiqalik sessiyani tugatganda berish (`sessionAccounting.ts` dan keyin chaqirish); taklif qilinganga ham +15; kuniga maks. 10 ta bonus | 7 | 8 | 6 | 336 |
| 9 | Haftalik tanlovda sovrin yo'q (`Invite.tsx:159`, `im.contestTitle`) — motivatsiya yo'q | 1-o'ringa 1 oy Premium, 2–3-o'ringa 1 hafta (faqat faol do'stlar hisoblansin, 8-band bilan birga) | 6 | 6 | 8 | 288 |
| 10 | Ro'yxatdan o'tib, hech gaplashmaganlarga eslatma yo'q (barcha eslatmalar sessiyasi borlarga: `engagementService.ts:45-60,189-206`) | D1 eslatmasi: "Birinchi 3 daqiqalik suhbat" + AI suhbatdoshga havola (juft topilmasa ham ishlaydi) | 8 | 7 | 7 | 392 |
| 11 | IELTS/CEFR o'chiq, lekin CLAUDE.md va sozlamalar ularni sotilayotgandek ko'rsatadi | Qaror: qaytarilsa — faqat Premium + 1 ta bepul sinov, grader `gpt-5.5` o'rniga arzonroq model yoki bitta umumiy baholash chaqiruvi; `ielts_premium_daily_limit`/`cefr_premium_daily_limit` = 1. Qaytarilmasa — CLAUDE.md ni tuzatish | 8 | 6 | 4 | 192 |
| 12 | Chat fallback modeli `gpt-4o` (`openaiClient.ts:11`): mini ishlamasa narx ~16× oshadi | `DEFAULT_CHAT_MODEL = 'gpt-4o-mini'` | 5 | 7 | 10 | 350 |
| 13 | Admin "premium_users" muddati tugaganlarni ham sanaydi (`adminStatsRoutes.ts:44`) | `WHERE is_premium AND (premium_until IS NULL OR premium_until > now())` | 4 | 10 | 10 | 400 |
| 14 | Premium uchun AI cheksiz — xarajat narxdan oshadi | Yangi sozlama `ai_premium_daily_minutes` = 30 (fair use, reklama qilinmaydi) | 7 | 7 | 6 | 294 |

Bajarish tartibi (ICE + bog'liqlik): 1 → 2 → 13 → 3 → 4 → 10 → 5 → 12 → 8 → 7 → 9 → 14 → 6 → 11.

## 5. Reklamadan oldin o'lchash rejasi

Hozir kuzatiladigan hodisalar (frontend `trackEvent`): `onboarding_complete`, `match_start`, `match_found`,
`call_connected`, `call_ended`, `ai_talk_start`, `lobby_call_tap`, `limit_hit`, `premium_view`.
Admin panel (`adminStatsRoutes.ts`): jami/onlayn/Premium foydalanuvchilar, onboarded, activated (kamida 1 sessiya),
WAU, referred, bugungi hodisalar. **Yetishmaydi:** kogortalar (D1/D7), to'lov tushumi, to'lov tugmasi bosilishi,
reklama manbasi (UTM / `start` parametri), AI xarajati.

| # | Metrika | Ta'rif | Qayerda / qanday | Maqsad (reklamadan oldin) |
|---|---|---|---|---|
| 1 | Aktivatsiya | Ro'yxatdan o'tgan kuni ≥3 daqiqalik jonli yoki AI sessiya | `sessions` + `users.created_at`, admin `/stats` ga yangi so'rov | ≥40% |
| 2 | D1 / D7 retention | Ro'yxatdan keyingi 1-/7-kunda sessiya | `sessions` kogorta SQL (haftalik) | D1 ≥25%, D7 ≥10% |
| 3 | Juftlashish muvaffaqiyati | `match_found` / `match_start`, kutish vaqti | mavjud hodisalar + kutish soniyasi `meta` da | ≥70%, mediana <60 s |
| 4 | Paywall konversiyasi | `limit_hit` → `premium_view` → `premium_pay_click` (yangi) → to'lov | yangi hodisalar `Premium.tsx` (`handleCopyCard`, `handleSendReceipt`) + `payments` | view→to'lov ≥3% |
| 5 | To'lov tushumi va MRR | Oylik so'm, usul bo'yicha | `payments` (`method`, `amount_uzs` ustunlari qo'shiladi) | har kuni ko'rinsin |
| 6 | AI xarajati / foydalanuvchi | OpenAI chaqiruvlari soni va daqiqalari | `openaiClient.ts` da hisoblagich → kunlik jadval; OpenAI dashboard bilan solishtirish | Premium'da < narxning 50% |
| 7 | Referal K-faktor | Faol do'stlar / taklif qiluvchi | `referrals` + aktivatsiya | ≥0.2 |
| 8 | Manba bo'yicha CAC | Reklama kanali → ro'yxatdan o'tish → to'lov | bot `start` parametri (`ads_<kanal>`) `users.source` ga yoziladi | kanal bo'yicha |

## 6. Raqobatchilar

Narxlar xotiradan yoki taxminiy; **hammasini sotib olishdan oldin tekshirish kerak**.

| Raqobatchi | Format | Narx (taxmin) | Pozitsiya | Tiloch'dan farqi |
|---|---|---|---|---|
| Cambly | Ona tili egasi tyutorlar, video | ~$10–15+/soat ekvivalent obuna (tekshirish kerak) | Premium, qimmat | Tiloch 10–20× arzon, lekin sherik ona tili egasi emas |
| Preply | Tyutor bozori, darsbay | ~$5–30/soat; mahalliy tyutorlar arzonroq (tekshirish kerak) | Shaxsiy o'qituvchi | Tiloch — o'qituvchi emas, mashq |
| Speak | AI ilova, gapirish | ~$10–15/oy yoki ~$80–100/yil (tekshirish kerak) | AI tutor, global | Tiloch'da jonli odam + Telegram, o'zbekcha bozor |
| Praktika | AI avatar tutor | ~$10–15/oy (tekshirish kerak) | AI tutor | Shunga o'xshash AI; jonli sherik yo'q |
| TalkPal | AI suhbat | ~$5–15/oy (tekshirish kerak) | Arzon AI | Shunga o'xshash |
| Mahalliy Telegram speaking klublari/botlar | Guruh suhbatlari, juftlashtiruvchi botlar | Ko'pi bepul; pullik klublar ~100–300 ming so'm/oy (tekshirish kerak) | Jamoa | Tiloch 1-ga-1 va darhol; nomlarini bozor tahlilida yig'ish kerak |
| O'quv markazlari, IELTS speaking mock | Jonli mock, imtihonchi | ~50–150 ming so'm/mock (tekshirish kerak) | Imtihon tayyorgarligi | AI mock arzonroq va istalgan vaqtda — qayta yoqish uchun asosiy dalil |

**Pozitsiya:** "Telegram ichida, 26–40 ming so'mga cheksiz gapirish amaliyoti" — global AI ilovalardan 3–5× arzon va
mahalliy klublardan qulayroq. Asosiy xavf — juftlashish likvidligi (kechqurun bo'lmagan soatlarda sherik yo'q);
AI suhbatdosh shu bo'shliqni yopadi, shuning uchun uni hisoblab va cheklab ishlatish kerak, o'chirib emas.

## 7. Narx bo'yicha tavsiya (egasi qaror qiladi)

Ikkala variant ham 4-bo'limdagi 1–5-bandlar bajarilgandan keyin.

**A variant — "ehtiyotkor" (narx joyida, paketlar qo'shiladi):**
- 1 oy: **26 000 so'm** / ~150 Star
- 3 oy: **65 000 so'm** (−17%) / ~375 Star
- 12 oy: **199 000 so'm** (−36%) / ~1 150 Star
- Premium ichida AI suhbat: kuniga 30 daqiqa (fair use); mock qaytsa — kuniga 1 ta.
- Bepul: 15 daq/kun saqlanadi, AI bepul foydalanuvchiga kuniga 5 daqiqa (alohida sozlama).
- Kutilgan ta'sir: oldindan to'lov ↑ (pul oqimi), har to'lov uchun qo'lda ish 3–12× kamayadi.

**B variant — "qiymatga mos" (narx ko'tariladi, ikki daraja):**
- **Plus — 29 000 so'm/oy:** cheksiz jonli suhbat, ustuvor juftlashtirish, AI 20 daq/kun.
- **Pro — 59 000 so'm/oy:** Plus + AI 60 daq/kun + IELTS/CEFR mock kuniga 1 ta + haftalik progress hisoboti.
- Yillik: Plus 249 000, Pro 449 000 so'm. Hozirgi to'lovchilar eski narxda qoladi (grandfathering).
- Hisob: Pro AI-og'ir foydalanuvchi xarajati ~$4–6 + mock ~$3–5 → ~$9 vs ~$4.6 daromad; shuning uchun mock
  arzon grader bilan (`openai_grader_model`, maqsad ≤$0.10/mock) qaytarilishi shart, aks holda Pro ham zarar.

Tavsiya: avval **A** (xavfsiz, darhol), 4–6 hafta konversiya o'lchanadi, mock arzonlashtirilgach **B** ga o'tiladi.
Narxni A/B test qilish uchun `Premium.tsx:19-22` dagi konstantalarni backend sozlamasiga ko'chirish kerak.

## 8. Egasiga savollar
- Production'da `daily_free_minutes` va `openai_model` qiymati qancha (admin panel)?
- IELTS/CEFR nima uchun o'chirilgan va qaytariladimi?
- Kartaga tushum soliq jihatdan qanday rasmiylashtirilgan (YaTT/MChJ)? Click/Payme merchant olish mumkinmi?
- Telegram qoidalari Mini App ichidagi raqamli xizmatlar uchun Stars talab qiladi (tekshirish kerak) — karta to'lovi bot bloklanishiga olib kelishi mumkinmi, huquqiy tekshiruv.
- LiveKit Cloud'mi yoki o'z serveringizmi, oylik hisob qancha?
