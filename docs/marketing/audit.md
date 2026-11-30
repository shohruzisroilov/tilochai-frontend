# Marketing, matn va SEO auditi — Tiloch

Sana: 2026-11-30. Ko'rib chiqildi: landing (`PublicLanding.tsx`, iPhone 13 skrinshoti), `index.html`,
`robots.txt`, `sitemap.xml`, `translations.ts` va sahifalardagi qattiq matnlar, bot (`bot.ts`) va
xabarnomalar (`notificationService.ts`, `engagementService.ts`, `broadcastService.ts`).
Tayyor matnlar: `docs/marketing/matnlar.md`. ICE = Ta'sir × Ishonch × Osonlik (har biri 1–10).

## Asosiy xulosa

1. **Qiymat taklifi aniq, lekin to'liq emas.** "Bilasiz, lekin gapira olmaysiz" — kuchli va auditoriyaga to'g'ri
   og'riq. Ammo landing'da AI suhbatdosh faqat bir jumla ichida, IELTS savol kartalari (Part 1–3) umuman yo'q,
   "Shorts" esa alohida karta oladi. IELTS'ga tayyorlanuvchilar — asosiy segment, ularga gap yo'q.
2. **Hamma tashqi matn faqat inglizcha** (landing, meta, bot /start, BotFather tavsifi). O'zbekcha qidiruv va
   A1–A2 darajadagi foydalanuvchi uchun bu "bu men uchun emas" signali.
3. **Ikkita jiddiy nomuvofiqlik:** (a) IELTS/CEFR mock backend'da o'chirilgan, lekin loyiha tavsifi va
   tarjima kalitlari uni asosiy imkoniyat deb aytadi; (b) bot "ikkalangiz ham +15 daqiqa olasiz" deydi, aslida
   faqat taklif qiluvchi oladi.
4. **Ishonch va ijtimoiy dalil yo'q:** raqam, sharh, skrinshot, OG rasm, favicon — hech biri yo'q.

## Topilmalar

| # | Muammo | Dalil (fayl:qator) | Yechim | I | C | E | ICE |
|---|---|---|---|---|---|---|---|
| 1 | Bot va ulashish matni do'stga ham +15 daqiqa va'da qiladi, aslida faqat taklif qiluvchiga beriladi. Aldanish hissi, ishonch yo'qoladi | `tilochai-backend/src/bot.ts:31`, `bot.ts:109`; `translations.ts:325` ("Join for +15 bonus minutes"); haqiqat: `referralService.ts:73-84` | Matnni to'g'rilash (matnlar.md §3.1, §4 #1–2) yoki biznes qarori bilan yangi kelganga ham bonus berish | 8 | 10 | 10 | 800 |
| 2 | IELTS/CEFR mock o'chirilgan (410), lekin CLAUDE.md, tarjima izohi va `pm.rowIelts/rowCefr` uni va'da qiladi. Reklamada aytilsa — yolg'on va'da | `tilochai-backend/src/server.ts:138-141`; `translations.ts:13,407-410` | Hozircha reklamada mock va'da qilinmaydi; o'rniga mavjud IELTS savol kartalari. Egasidan: mock qachon qaytadi? `[TASDIQLASH KERAK]` | 9 | 10 | 9 | 810 |
| 3 | Landing faqat inglizcha; `lang="en"`, `og:locale=en_US` | `PublicLanding.tsx:58-153`; `index.html:2,20` | O'zbekcha asosiy versiya + EN almashtirgich (matnlar.md §1) | 9 | 8 | 6 | 432 |
| 4 | Landing'da IELTS savollari va AI suhbatdosh imkoniyat sifatida yo'q; "Shorts" ikkinchi darajali, lekin karta oladi | `PublicLanding.tsx:92-128` (AI faqat :112 da yarim jumla) | 4 karta: jonli sherik, AI, IELTS savollari, xavfsizlik (matnlar.md §1.1) | 8 | 8 | 8 | 512 |
| 5 | "Qanday ishlaydi" bloki va yakuniy CTA yo'q; CTA faqat birinchi ekranda | `PublicLanding.tsx:70-88`, sahifa :158 da tugaydi | 3 qadam + pastda takroriy CTA + CTA ostida "15 daqiqa bepul · yuklab olish shart emas" | 6 | 7 | 9 | 378 |
| 6 | Ijtimoiy dalil yo'q (raqam, sharh, skrinshot) | `PublicLanding.tsx` butun fayl; ilovada sharhlar bor: `translations.ts:189-190` | Haqiqiy sharhlarni ruxsat bilan qo'yish, telefon skrinshoti. Raqam to'qilmasin `[TASDIQLASH KERAK]` | 8 | 6 | 6 | 288 |
| 7 | OG rasm, favicon yo'q; `twitter:card=summary`. Telegramda ulashilganda havola rasmsiz chiqadi | `index.html:18-33`; `public/` da faqat robots.txt va sitemap.xml | 1200×630 `og:image`, `summary_large_image`, favicon/apple-touch-icon | 7 | 9 | 8 | 504 |
| 8 | Title va meta o'zbek kalit so'zlarisiz ("ingliz tilida gapirish", "IELTS speaking") | `index.html:10-14,23-32` | matnlar.md §2 | 6 | 7 | 10 | 420 |
| 9 | Schema: FAQPage'da 2 savol, sahifada 3 ta (mos emas); `inLanguage: uz`, lekin o'zbekcha kontent yo'q; tavsifda AI va IELTS yo'q | `index.html:35-76` | FAQ schema'ni yangi 6 savolga moslash, tavsifni yangilash, `Organization` qo'shish | 4 | 7 | 9 | 252 |
| 10 | Landing JS bilan chiziladi (SPA). Google o'qiydi, Yandex (O'zbekistonda ulushi katta) ko'pincha faqat `noscript`ni ko'radi | `index.html:167-186` | Landingni statik HTML'ga prerender qilish yoki `noscript` matnini to'liq o'zbekcha qilish | 5 | 6 | 6 | 180 |
| 11 | Bot /start faqat inglizcha; AI va IELTS savollari aytilmaydi | `bot.ts:21-24` | O'zbekcha + 1 qator inglizcha (matnlar.md §3.1) | 8 | 8 | 10 | 640 |
| 12 | BotFather Description/About faqat inglizcha; IELTS, xavfsizlik, bepul limit yo'q | `bot.ts:171-177` | matnlar.md §3.2 (417/512 va 103/120 belgi), `language_code: 'en'` bilan inglizchasi | 7 | 8 | 10 | 560 |
| 13 | Buyruq tavsiflari inglizcha; /help da AI eslatilmaydi | `bot.ts:160-167,453-463` | matnlar.md §3.3 | 4 | 8 | 10 | 320 |
| 14 | Bot tugma nomlari 5 xil: Start Speaking / Speak Now / Open / Practice Now / Open App | `bot.ts:36,183,227,245,321`; `notificationService.ts:98`; `broadcastService.ts:139`; `engagementService.ts:76,159,214,273` | Bitta: "🎙 Start speaking" | 4 | 7 | 10 | 280 |
| 15 | "practice" va "practise" aralash | `translations.ts:341,395` (qolgan 30+ joyda "practice") | "practice" ga keltirish | 2 | 10 | 10 | 200 |
| 16 | Brend nomi "Tiloch" va "Tiloch AI" aralash (to'lov xabari, kanal ekranida) | `translations.ts:422`; `Premium.tsx:72`; AI nomi: `translations.ts:364,374`, `SessionEnd.tsx:64` | Brend — "Tiloch"; "Tiloch AI" faqat AI suhbatdosh nomi | 4 | 8 | 10 | 320 |
| 17 | "Speaking Friend" va "Friend" aralash | `useSocket.ts:185,195`; `Matching.tsx:100`; `bot.ts:437,441`; `Friends.tsx:203` | Hamma joyda "friend" | 2 | 8 | 10 | 160 |
| 18 | "Find a perfect partner" / "Find a partner"; "Looking for the perfect partner" / `match.lookingFor` | `Home.tsx:402`; `Matching.tsx:311,323`; `translations.ts:118,147` | Bitta: "Find a partner", "Looking for a partner at your level…" | 3 | 8 | 10 | 240 |
| 19 | "Girls can match only with girls" — majburiy qoidadek o'qiladi; aslida qizlar uchun ixtiyoriy filtr. Yigitlar "menga qiz tushmaydi" deb tushunadi | `translations.ts:57,97`; haqiqat: `socketService.ts:422` | "Girls can choose to talk only with girls." Landing'da ishonch omili sifatida ishlatish | 6 | 8 | 10 | 480 |
| 20 | Premium sahifasida "Most Popular" — bitta pullik tarif bor, asossiz ijtimoiy dalil; "Clean, uninterrupted…" mavhum | `Premium.tsx:181,212` | "Unlimited"; "No limit in the middle of a talk" | 4 | 7 | 10 | 280 |
| 21 | Premium sahifa matnlari qattiq yozilgan; `pm.*` (Stars, jadval, IELTS qatorlari) kalitlari ishlatilmaydi. Stars to'lovi ilovada ko'rinmaydi, CLAUDE.md esa bor deydi | `Premium.tsx:110-292` vs `translations.ts:289-418` | Egasi bilan aniqlash: Stars bormi? `[TASDIQLASH KERAK]`. Matnlarni bitta manbaga yig'ish (kod vazifasi) | 5 | 6 | 5 | 150 |
| 22 | "Practice with AI anytime" — AI ham kunlik 15 daqiqa limitidan sarflaydi | `PublicLanding.tsx:112`; `translations.ts:362`; `aiPartnerRoutes.ts:136-149` | "Istalgan vaqtda" = soat bo'yicha; FAQ'da "15 daqiqa jonli va AI uchun umumiy" deb aniq yozish | 4 | 8 | 9 | 288 |
| 23 | "in seconds" va'dasi — navbatda odam bo'lmasa bajarilmaydi | `PublicLanding.tsx:100`; `translations.ts:117`; `bot.ts:29` | Vaqt va'dasini olib tashlash yoki o'lchab, haqiqiy medianani yozish | 5 | 7 | 10 | 350 |
| 24 | Ko'p tarjima kalitlari ishlatilmaydi (`pm.*`, `home.*`, `match.limit*`, `ob.feature*` va b.) — matn ikki joyda yashaydi, tahrir yo'qoladi | `translations.ts` vs grep natijasi (dinamik kalitlar `level.{n}` bundan mustasno) | Kod vazifasi: o'lik kalitlarni tozalash yoki ulash | 3 | 6 | 5 | 90 |
| 25 | Sitemap'da `lastmod` yo'q; bitta URL. robots.txt to'g'ri | `public/sitemap.xml:4-7` | `lastmod`; o'zbek/ingliz URL bo'lsa ikkalasi + `hreflang` | 2 | 6 | 10 | 120 |

**Yaxshi tomonlar (o'zgartirmang):** og'riqqa asoslangan sarlavha; A2 qoidalari (`translations.ts:1-13`) va
ko'p matnlar qisqa va aniq; eslatmalar ohangi samimiy, "Mute" tugmasi bor (`notificationService.ts:113`);
match ping spami ataylab o'chirilgan (`notificationService.ts:159-165`); sahifada pinch-zoom yoqilgan;
`noscript` zaxira matni bor; bot nomi "Tiloch - English Speaking" Telegram qidiruvi uchun yaxshi.

## Til bo'yicha tavsiya

| Joy | Til | Asos |
|---|---|---|
| Landing sahifa | **O'zbekcha asosiy**, EN almashtirgich | Qidiruv so'rovlari o'zbekcha; A1–A2 o'quvchi ingliz matnni o'qib qiymatni tushunmaydi; ota-ona va o'qituvchi ham o'qiydi; ishonch ona tilida quriladi |
| Meta / OG | O'zbekcha (asosiy URL), inglizcha (EN versiya) | Telegram'da ulashilgan havola ko'rinishi — birinchi taassurot |
| Bot /start, Description, About, buyruqlar | **O'zbekcha + 1 qator inglizcha** | Foydalanuvchi "Start"dan oldin qaror qiladi — bu reklama matni. Inglizcha qator "endi ingliz muhitiga kiryapsiz" ko'prigi. Telegram `language_code` bo'yicha EN variantini ham beradi |
| Ilova ichi | **Inglizcha (A2) qoladi** | Mahsulotning o'zi — ingliz muhiti; har bir tugma kichik mashq. Qoidalar allaqachon yaxshi |
| Istisno: to'lov, xavfsizlik, ban, xato | Inglizcha + qisqa o'zbekcha izoh | Pul va xavfsizlik bo'yicha tushunmovchilik qimmat (karta raqami, skrinshot, 24 soat) |
| Eslatmalar (engagement) | Inglizcha A2, juda qisqa | Ilova tajribasining davomi; hozirgi matnlar yaxshi. Tugma nomini birlashtirish yetarli |
| Reklama (Telegram, Instagram) | O'zbekcha, ingliz iboralar bilan aralash | Auditoriya shu tilda yozadi; ingliz iboralar (IELTS, speaking, Part 2) — tanish atamalar |

## Ustuvor 5 qadam

1. Referal va'dasini to'g'rilash (#1) va mock'ni reklamadan chiqarish (#2) — reklama boshlanishidan **oldin**.
2. Bot /start, Description, About'ni o'zbekchaga (#11, #12) — 15 daqiqalik ish, eng katta konversiya ta'siri.
3. OG rasm + favicon + yangi meta (#7, #8).
4. Landing'ni o'zbekcha qilib qayta yozish, IELTS va AI kartalari, 3 qadam, FAQ (#3–#5, #9).
5. Atamalarni birlashtirish (#14–#20) — bitta kichik PR.

Egasidan tasdiq kerak: mock qachon qaytadi; Premium narxi (26 000 so'm/oy) va Stars bormi; haqiqiy sharhlar va
raqamlarni ishlatishga ruxsat; yangi kelgan do'stga ham bonus berish (biznes qarori).
