# Tiloch — tayyor matnlar

Holat: **qoralama**. Tashqariga chiqadigan har bir matn avval `docs/marketing/navbat.md` orqali egasining
tasdig'idan o'tadi. Narx va limitlar bo'yicha qarorlar: `docs/qarorlar.md`.

## 0. Nimani va'da qilsa bo'ladi (kod bo'yicha tekshirildi, 2026-11-30)

| Bor, va'da qilsa bo'ladi | Manba |
|---|---|
| Darajaga mos (A1–C2) jonli sherik bilan 1-ga-1 ovozli suhbat | `translations.ts` `home.ctaSub`, `ob.chooseLevel` |
| Kuniga 15 daqiqa bepul (jonli suhbat va AI uchun umumiy limit) | backend `aiPartnerRoutes.ts:136-149`, `daily_free_minutes` |
| AI suhbatdosh — darajangizga mos gapiradi; oxirida so'zlar soni va "so'z/daqiqa" | `ai.sub`, `ai.endWpmLabel` |
| IELTS Speaking savol kartalari (Part 1, 2, 3, cue card, tayyorlanish taymeri) suhbat ichida | `SpeakingQuestions.tsx` |
| Qizlar uchun ixtiyoriy "faqat qizlar bilan" filtri | backend `socketService.ts:422` |
| Bir bosishda bloklash va shikoyat | `rep.*` |
| Do'stlar, chat, do'stga to'g'ridan-to'g'ri qo'ng'iroq | `Friends.tsx` |
| Reyting (kun/hafta/oy), haftalik taklif musobaqasi (sovrinsiz) | `lb.*`, `im.contest*` |
| Shorts — ingliz tilidagi qisqa videolar | `Videos.tsx` |
| Sherik va o'qituvchi e'lonlari taxtasi | `home.listingsTitle` |
| Do'st taklif qilsangiz **sizga** +15 daqiqa (do'stga emas!) | backend `referralService.ts:73-79` |
| Premium: cheksiz suhbat, ustuvor juftlashtirish, profilda toj belgisi; 26 000 so'm/oy `[TASDIQLASH KERAK: narx]` | `Premium.tsx:21,191-209` |

| **Va'da qilmang** | Sabab |
|---|---|
| IELTS / CEFR Multilevel **mock imtihon va AI ball** | backend `server.ts:138-141` — o'chirilgan (410). Qayta yoqilsa, 5-bo'limdagi "mock" bloklarini qo'shing |
| "Do'stingiz ham +15 daqiqa oladi" | faqat taklif qiluvchi oladi |
| Telegram Stars bilan to'lov | ilova ichida ko'rinmaydi `[TASDIQLASH KERAK]` |
| Foydalanuvchi soni, sharhlar, "eng mashhur" | raqam yo'q `[TASDIQLASH KERAK]` |
| "Bir necha soniyada sherik topamiz" | navbatda hech kim bo'lmasligi mumkin; "odatda tez" ham o'lchanmagan |

**Atamalar (hamma joyda bir xil):** brend — **Tiloch** ("Tiloch AI" faqat AI suhbatdoshning nomi);
**practice** (amerikancha, "practise" emas); **partner** (jonli), **AI partner**, **friend** ("Speaking Friend" emas);
asosiy tugma — **Start speaking**; o'zbekchada — "sherik", "suhbatdosh" (AI), "gaplashish".

---

## 1. Landing sahifa

Tavsiya: sahifa **o'zbekcha** ochiladi, yuqorida `UZ | EN` almashtirgich. Ikkala versiya bir xil tuzilmada.

### 1.1 O'zbekcha

**Belgi (badge):** Telegram ichida jonli ingliz tili

**Sarlavha (H1):** Ingliz tilini bilasiz. Endi gapiring.

**Kichik sarlavha:** Ko'pchilik ingliz tilini tushunadi, lekin gapirishga qo'rqadi. Tiloch sizni o'z darajangizdagi
(A1–C2) sherik bilan 1-ga-1 ovozli suhbatga ulaydi. Xato qilish mumkin — bu yerda hamma mashq qilyapti.

**Asosiy CTA:** Telegram'da bepul boshlash
**Ikkinchi CTA:** Havolani nusxalash
**CTA ostida:** Kuniga 15 daqiqa bepul · Yuklab olish shart emas · @tilochaibot

**Imkoniyatlar (4 ta):**
1. **Jonli sherik, sizning darajangizda.** A1 dan C2 gacha. Faqat ovoz — kamera shart emas. Mavzu topolmasangiz,
   tayyor savollar yordam beradi.
2. **AI suhbatdosh — sherik bo'lmasa ham.** Darajangizga mos gapiradi. Suhbat oxirida nechta so'z aytganingiz va
   daqiqasiga necha so'z gapirganingizni ko'rasiz.
3. **IELTS Speaking savollari ichida.** Part 1, Part 2 (cue card, tayyorlanish vaqti bilan) va Part 3 savollari
   — sherik bilan imtihon formatida mashq qiling.
4. **Xavfsiz va qulay.** Qizlar "faqat qizlar bilan" filtrini yoqishi mumkin. Har qanday odamni bir bosishda
   bloklash yoki shikoyat qilish mumkin. Yoqqan sheriklarni do'st qilib, keyin to'g'ridan-to'g'ri qo'ng'iroq qiling.

**Qanday ishlaydi (3 qadam):**
1. **@tilochaibot ni oching** va "Start" ni bosing.
2. **Darajangizni tanlang** — A1 dan C2 gacha.
3. **"Find a partner" ni bosing** va gaplashing. Hech kim bo'lmasa — AI bilan mashq qiling.

**Ijtimoiy dalil bloki** (faqat haqiqiy ma'lumot bilan): `[TASDIQLASH KERAK: suhbatlar soni / daqiqalar /
foydalanuvchilar sharhlari ilovadagi "Reviews" bo'limidan, ruxsat bilan]`. Ma'lumot bo'lmasa, blokni qo'ymang.

**FAQ (6 ta):**
- **Tiloch bepulmi?** Ha. Har kuni 15 daqiqa bepul suhbat. Do'stingiz havolangiz orqali qo'shilsa, sizga
  +15 daqiqa. Cheksiz gaplashish uchun — Premium.
- **Ingliz tilim past bo'lsa-chi?** Muammo yo'q. A1 darajasini tanlasangiz, sizni ham boshlang'ich darajadagi
  sherik bilan ulaymiz. AI ham sizning darajangizda gapiradi.
- **Ilova yuklab olish kerakmi?** Yo'q. Tiloch Telegram ichida ishlaydi: @tilochaibot.
- **Kim bilan gaplashaman?** Ingliz tilini mashq qilayotgan boshqa foydalanuvchilar bilan, darajangizga qarab.
  O'qituvchi emas — mashq sherigi.
- **Xavfsizmi?** Suhbat ovoz bilan bo'ladi. Qizlar faqat qizlar bilan gaplashishni tanlashi mumkin. Yoqmagan
  odamni bir bosishda bloklaysiz — u sizga qayta tushmaydi.
- **IELTS'ga tayyorlanishga yordam beradimi?** Ilovada IELTS Speaking Part 1, 2, 3 savollari bor: sherik yoki AI
  bilan shu savollarga javob berib mashq qilasiz.

**Yakuniy CTA bloki:** Bugun birinchi 5 daqiqangizni gapiring. → [Telegram'da boshlash]

### 1.2 English

**Badge:** Live English speaking in Telegram
**H1:** You know English. Now speak it.
**Subtitle:** Many learners understand English but are afraid to speak. Tiloch connects you 1-on-1 with a partner
at your level (A1–C2) for a voice call. Mistakes are OK — everyone here is practicing.
**Primary CTA:** Start free in Telegram · **Secondary:** Copy link
**Under CTA:** 15 free minutes every day · No download · @tilochaibot

**Features:**
1. **A real partner at your level.** A1 to C2. Voice only — no camera needed. Ready questions help when you run out of words.
2. **An AI partner when no one is free.** It speaks at your level. After the talk you see how many words you said and your words per minute.
3. **IELTS Speaking questions inside.** Part 1, Part 2 (cue card with prep time) and Part 3 — practice the exam format with a partner.
4. **Safe and simple.** Girls can choose to talk only with girls. Block or report anyone in one tap. Add partners you like as friends and call them later.

**How it works:** 1. Open @tilochaibot and tap Start. 2. Choose your level (A1–C2). 3. Tap "Find a partner" and talk. No one free? Practice with AI.

**FAQ:**
- **Is Tiloch free?** Yes. 15 free minutes every day. When a friend joins with your link, you get +15 minutes. Premium removes the daily limit.
- **My English is weak. Can I still use it?** Yes. Choose A1 and we match you with other beginners. The AI also speaks at your level.
- **Do I need to install an app?** No. Tiloch works inside Telegram: @tilochaibot.
- **Who will I talk to?** Other English learners at your level. Not a teacher — a practice partner.
- **Is it safe?** Calls are voice. Girls can choose girls only. Block anyone in one tap and you will not meet again.
- **Does it help with IELTS?** The app has IELTS Speaking Part 1, 2 and 3 questions. Answer them with a partner or the AI.

**Final CTA:** Speak your first 5 minutes today. → [Start in Telegram]

---

## 2. SEO

| Maydon | O'zbekcha | English |
|---|---|---|
| `<title>` (≤60) | Tiloch — ingliz tilida gapirishni mashq qiling | Tiloch — English Speaking Partner in Telegram |
| meta description (≤160) | Darajangizdagi (A1–C2) jonli sherik yoki AI bilan ingliz tilida 1-ga-1 gaplashing. IELTS Speaking savollari. Kuniga 15 daqiqa bepul, Telegram ichida. | Practice speaking English 1-on-1 with a real partner at your level (A1–C2) or an AI partner. IELTS Speaking questions. 15 free minutes a day in Telegram. |
| og:title | Ingliz tilini bilasiz, lekin gapirolmaysizmi? | You know English. Now speak it. |
| og:description | Darajangizdagi sherik bilan 1-ga-1 ovozli suhbat. Kuniga 15 daqiqa bepul, Telegram ichida. | 1-on-1 voice practice with a partner at your level. 15 free minutes a day, inside Telegram. |

Texnik: `html lang="uz"` (asosiy versiya), `og:locale` = `uz_UZ`, `og:locale:alternate` = `en_US`,
`og:image` 1200×630 (logo + "Ingliz tilini bilasiz. Endi gapiring." + telefon skrinshoti),
`twitter:card` = `summary_large_image`, favicon. Ikki til alohida URL bo'lsa (`/` va `/en`) — `hreflang`.

**Kalit so'zlar:**
- *Asosiy (uz):* ingliz tilida gapirish; ingliz tilida gaplashish; ingliz tili speaking; speaking partner;
  ingliz tilida suhbatdosh; ingliz tilida erkin gapirish; ingliz tili mashq bepul; ingliz tili telegram bot.
- *IELTS (uz/en):* IELTS speaking tayyorlanish; IELTS speaking savollari; IELTS speaking part 2 cue card;
  IELTS speaking partner; IELTS speaking practice online.
- *Kirill (uz):* инглиз тилида гапириш; инглиз тили спикинг.
- *Rus (Toshkent auditoriyasi):* разговорный английский онлайн бесплатно; партнёр для практики английского.
- *English:* English speaking partner Uzbekistan; practice English speaking Telegram; AI English speaking partner;
  talk to strangers in English by level.
- *Faqat mock qaytganda:* IELTS speaking mock test; multilevel speaking mock; CEFR multilevel speaking.

---

## 3. Telegram bot

### 3.1 /start xabari (HTML)

```
<b>Ingliz tilini bilasiz. Endi gapiring.</b> 🎙

Tiloch sizni o'z darajangizdagi sherik bilan 1-ga-1 ovozli suhbatga ulaydi. Hech kim bo'lmasa — AI bilan gaplashasiz.

✅ <b>Kuniga 15 daqiqa bepul</b>
✅ IELTS Speaking savollari ichida
✅ Xato qilish mumkin — hamma mashq qilyapti

<i>You know English. Now speak it. Tap the button 👇</i>
```
Tugmalar: `[🎙 Start speaking]` (web_app) · `[Qanday ishlaydi?]` `[Do'st taklif qilish]`

**"Qanday ishlaydi?" javobi:**
```
<b>Qanday ishlaydi</b>

1. Darajangizni tanlang (A1–C2).
2. "Find a partner" ni bosing — sizga mos sherik topamiz.
3. Gaplashing. Mavzu kerak bo'lsa, tayyor savollar bor.

Sherik yo'qmi? AI bilan mashq qiling.
Do'stingiz havolangiz orqali qo'shilsa, <b>sizga +15 daqiqa</b>.
```

**Taklif xabari (bot.ts:109 o'rniga):** `Havolangizni yuboring. Do'stingiz qo'shilsa, sizga <b>+15 daqiqa</b> beriladi.`

**Oddiy matn yozilganda:** `Ingliz tilida gaplashamizmi? 👇 <b>Start speaking</b> tugmasini bosing.`

### 3.2 BotFather

- **Name:** `Tiloch — English Speaking` (o'zgarishsiz; qidiruv uchun yaxshi). Muqobil: `Tiloch: ingliz tilida gapirish`.
- **Description (417/512 belgi):**
```
Ingliz tilini bilasiz, lekin gapirishga qo'rqasizmi? 🎙

Tiloch sizni o'z darajangizdagi (A1–C2) jonli sherik bilan 1-ga-1 ovozli suhbatga ulaydi. Sherik bo'lmasa — AI suhbatdosh bilan gaplashing.

✅ Kuniga 15 daqiqa bepul
✅ IELTS Speaking savol kartalari (Part 1, 2, 3)
✅ Qizlar uchun "faqat qizlar bilan" filtri
✅ Hammasi Telegram ichida, yuklab olish shart emas

You know English. Now speak it.

👇 "Start" ni bosing
```
- **About / short description (103/120):** `Ingliz tilida gapirishni mashq qiling: darajangizdagi jonli sherik va AI bilan. Kuniga 15 daqiqa bepul.`
  - EN (99/120): `Practice speaking English 1-on-1 with real people at your level, or with AI. 15 free minutes a day.`
  - Telegram `language_code` bo'yicha ikkalasini ham o'rnatish mumkin (`setMyDescription(..., { language_code: 'en' })`).
- **Menyu tugmasi:** `Start speaking` (hozir "Speak Now" va "Open" aralash).

### 3.3 Buyruqlar

| Buyruq | Tavsif (uz, asosiy) | Tavsif (en, `language_code: 'en'`) |
|---|---|---|
| /start | Gaplashishni boshlash | Start speaking |
| /top | Eng faol suhbatdoshlar | Top speakers |
| /invite | Do'st taklif qilish (+15 daqiqa sizga) | Invite a friend (+15 min for you) |
| /mute | Eslatmalarni o'chirish | Turn off reminders |
| /unmute | Eslatmalarni yoqish | Turn on reminders |
| /help | Yordam va qanday ishlaydi | Help |

Eslatmalar (engagementService) — inglizcha qoladi (A2, qisqa), lekin tugmalar bir xil: `🎙 Start speaking`.

---

## 4. Ilova ichidagi matnlar (A2, qisqa, aniq)

| # | Kalit / joy | Eski | Yangi | Nega |
|---|---|---|---|---|
| 1 | `im.shareText` | Practice English 1-on-1 with real people on Tiloch inside Telegram. Join for +15 bonus minutes: | Let's practice English speaking on Tiloch. Real people at your level, 15 free minutes a day: | Do'stga +15 berilmaydi — noto'g'ri va'da |
| 2 | `im.subtitle` | Get +15 bonus minutes for each friend who joins. | You get +15 free minutes for each friend who joins. | Kim olishi aniq |
| 3 | `match.practiseWithAi` | Practise with AI partner | Practice with AI partner | Imlo bir xil |
| 4 | `pt.soonSub` | Most people practise at {a} and {b}. Come back at that time. | Most people practice at {a} and {b}. Come back then. | Imlo, qisqa |
| 5 | `sub.desc` | Join {channel} to start talking on Tiloch AI. | Join {channel} to start talking on Tiloch. | Brend nomi |
| 6 | `ai.voice.failed` | Could not reach Tiloch AI | The AI partner is not answering. Try again. | Nima qilishni aytadi |
| 7 | `ob.chooseGenderSub`, `settings.genderSub` | Girls can match only with girls. | Girls can choose to talk only with girls. | Filtr ixtiyoriy (socketService.ts:422) |
| 8 | `home.ctaSub` | Voice only. We find someone at your level in seconds. | Voice only. We find someone at your level. | "Soniyalarda" kafolatlanmaydi |
| 9 | `home.noSessionsSub` | Your first talk takes 5 minutes. Start now. | Start with 5 minutes. Mistakes are OK. | Brend ohangi, qo'rquvni kamaytiradi |
| 10 | `match.limitTitle` | Your {min} free minutes are used | You used your {min} free minutes today | Aniq, "today" umid beradi |
| 11 | `match.limitDesc` | Come back tomorrow, or get Premium and talk with no limit. | New minutes come tomorrow. Need more now? Invite a friend (+15 min) or get Premium. | Bepul yo'lni ham ko'rsatadi |
| 12 | `match.noneDesc` | All partners are in a call. Try again soon or practice with AI. | Everyone is in a call. Talk to AI now, or try again in a few minutes. | Birinchi harakat — AI |
| 13 | `ai.sub` | Talk any time - it replies at your level | Talk any time. It speaks at your level. | Tire o'rniga nuqta, A2 |
| 14 | `Home.tsx:402` | Find a perfect partner | Find a partner | `home.start` bilan bir xil |
| 15 | `Matching.tsx:323` | Looking for the perfect partner | Looking for a partner at your level… | `match.lookingFor` bilan bir xil |
| 16 | `Matching.tsx:348` | Don't lock the screen or exit the app during the search | Keep the app open. Don't lock your phone. | Qisqa |
| 17 | `Premium.tsx:181` | Most Popular | Unlimited | Bitta pullik tarif — "eng mashhur" asossiz |
| 18 | `Premium.tsx:212` | Clean, uninterrupted speaking practice | No limit in the middle of a talk | Mavhum → aniq |
| 19 | `useSocket.ts:185,195`, `Matching.tsx:100` | Speaking Friend | friend | Bir atama |
| 20 | `notificationService.ts:98`, `bot.ts:36,183,227,321`, `broadcastService.ts:139` | Practice Now / Speak Now / Open / Open App | 🎙 Start speaking | Bitta tugma nomi |

---

## 5. Reklama materiallari

### 5.1 Telegram kanal postlari (5 ta)

**Post 1 — Muammo (asosiy)**
```
Ingliz tilini 5 yil o'qidingiz. Grammatikani bilasiz. So'zlar ham yetarli.
Lekin kimdir inglizcha savol bersa — miya bo'm-bo'sh. 😶

Bu bilim yetishmasligi emas. Bu — gapirish mashqi yetishmasligi.

🎙 Tiloch sizni o'z darajangizdagi sherik bilan 1-ga-1 ovozli suhbatga ulaydi.
✅ A1 dan C2 gacha
✅ Kuniga 15 daqiqa bepul
✅ Telegram ichida, hech narsa yuklamaysiz

Birinchi 5 daqiqangizni bugun gapiring 👉 @tilochaibot
```

**Post 2 — IELTS**
```
IELTS Speaking'dan qo'rqasizmi? 📝

Eng katta xato — faqat o'qib tayyorlanish. Speaking'ni faqat gapirib o'rganasiz.

Tiloch ichida:
• Part 1 — o'zingiz haqingizda savollar
• Part 2 — cue card, tayyorlanish taymeri bilan
• Part 3 — muhokama savollari

Sherik bilan yoki AI bilan mashq qiling. Kuniga 15 daqiqa bepul.
👉 @tilochaibot
```

**Post 3 — AI suhbatdosh**
```
Odam bilan gaplashishga hali tayyor emasmisiz? Bu normal. 🙂

Avval AI bilan isinib oling:
🤖 Sizning darajangizda gapiradi
⏱ Istalgan vaqtda
📊 Oxirida: nechta so'z aytdingiz, daqiqasiga necha so'z

Keyin — jonli sherik bilan. Hammasi bitta joyda: @tilochaibot
```

**Post 4 — Xavfsizlik (qizlar uchun)**
```
"Notanish odam bilan gaplashish xavfsizmi?" — eng ko'p beriladigan savol. 🛡

Tiloch'da:
👩 Qizlar "faqat qizlar bilan" filtrini yoqishi mumkin
🎙 Suhbat ovoz bilan — kamera shart emas
🚫 Yoqmagan odamni bir bosishda bloklaysiz — u sizga qayta tushmaydi

Xotirjam mashq qiling 👉 @tilochaibot
```

**Post 5 — Referal**
```
Do'stingiz ham ingliz tilida gapirishni o'rganmoqchimi? 🤝

Unga havolangizni yuboring. U qo'shilsa — sizga +15 daqiqa bepul suhbat.
Qancha ko'p do'st — shuncha ko'p daqiqa.

Bundan tashqari: suhbat yoqqan sheriklarni do'st qilib, keyin istalgan vaqt qo'ng'iroq qilasiz.

@tilochaibot → /invite
```

### 5.2 Instagram post / Reels g'oyalari (5 ta)

1. **"Miyya muzlaydi" (Reels, 15 s).** Kadr 1: yigit IELTS kitobini yopadi, "I know grammar". Kadr 2: chet ellik
   so'raydi "Where are you from?" — u qotib qoladi (matn: "Bilasiz. Lekin gapira olmaysiz."). Kadr 3: telefonda
   Tiloch, suhbat ketmoqda. Yakun: "Kuniga 15 daqiqa bepul. @tilochaibot". Musiqa: trenddagi "awkward" audio.
2. **Ekran yozuvi "3 qadam" (Reels, 20 s).** Haqiqiy ekran: botni ochish → A2 tanlash → "Find a partner" →
   suhbat. Ustida o'zbekcha subtitr. Caption: "Darajangizni tanlang va gaplashing. Yuklab olish shart emas."
3. **Karusel "IELTS Part 2 cue card" (5 slayd).** Ilovadagi bitta cue card → 1 daqiqa tayyorlanish → javob
   rejasi → foydali iboralar → "Sherik bilan mashq qiling: @tilochaibot". Saqlash (save) uchun foydali kontent.
4. **"AI bilan 2 daqiqa" (Reels, 30 s).** Kimdir AI bilan gaplashadi, oxirida natija ekrani: so'zlar soni va
   "words per minute". Matn: "Har kuni o'lchang — o'sganingizni ko'rasiz." Haqiqiy natijani ko'rsating, to'qimang.
5. **"Xato qilish mumkin" (Story seriya / Reels).** O'quvchi o'z birinchi suhbatidagi xatosi haqida gapiradi
   (masalan "I am agree"). Xabar: "Hamma xato qiladi — muhimi gapirish." `[TASDIQLASH KERAK: haqiqiy foydalanuvchi
   roziligi bilan]`; bo'lmasa — jamoa a'zosi o'z xatosi haqida.

### 5.3 Telegram Ads (≤160 belgi)

1. (133) `Ingliz tilini bilasiz, lekin gapirolmaysizmi? Darajangizdagi sherik bilan 1-ga-1 gaplashing. Kuniga 15 daqiqa bepul, Telegram ichida.`
2. (122) `IELTS Speaking'ga tayyorlanyapsizmi? Part 1, 2, 3 savollari bilan jonli sherik yoki AI bilan mashq qiling. Bepul boshlang.`
3. (117) `Xato qilishdan qo'rqmang — bu yerda hamma mashq qilyapti. Ingliz tilida 1-ga-1 ovozli suhbat, A1 dan C2 gacha. Bepul.`

Har bir reklama havolasiga UTM o'rniga start-parametr qo'shing (`t.me/tilochaibot?start=ad_tg1`), shunda qaysi
reklama ishlaganini ko'rasiz `[TASDIQLASH KERAK: start-parametr referal kodi bilan to'qnashmasligini tekshirish —
bot.ts:216 uni referal sifatida saqlaydi]`.

### 5.4 Mock qaytganda qo'shiladigan blok (hozir ishlatmang)

> **IELTS va Multilevel mock — AI baholaydi.** To'liq Speaking imtihonini topshiring va taxminiy ball oling.
> 3 ta bepul urinish. `[TASDIQLASH KERAK: mock qayta yoqilgani, limitlar]`
