# Yo'l xaritasi: Tiloch

**Joriy etap:** 4. Test va sifat → 5. Ishga tushirish (reklamaga tayyorlash)
**Yangilangan:** 2026-11-30
**Branch:** hamma o'zgarishlar uchala repoda `tiloch-tayyorlash` branch'ida (main'ga merge qilinmagan).

Manbalar: `docs/dizayn/audit.md`, `docs/marketing/audit.md`, `docs/biznes/audit.md`, `docs/texnik/audit.md`,
tayyor matnlar `docs/marketing/matnlar.md`.

## Egasiga savollar (qaroringiz kerak)
- [ ] **Premium narxi:** biznes audit 2 variant beradi (A: 26k/oy, 65k/3 oy, 199k/yil; B: Plus 29k + Pro 59k). Qaysi biri?
- [ ] **AI xarajati:** Premium foydalanuvchiga AI suhbat kuniga necha daqiqa? (Cheksiz AI hozirgi narxda zarar qiladi.)
- [ ] **Telegram Stars to'lovi** kerakmi? Hozir faqat karta orqali qo'lda (24 soatgacha kutish) — reklama oqimida tor joy.
- [ ] **IELTS/CEFR mock** qaytariladimi? Serverda o'chirilgan (410). Qaytsa, faqat arzon baholash modeli bilan.
- [ ] **Yangi kelgan do'stga ham bonus** beriladimi? Hozir faqat taklif qiluvchi oladi (matnlar shunga moslandi).
- [ ] **Haqiqiy raqamlar va sharhlar** landing'da ishlatilsinmi (suhbatlar soni, foydalanuvchi sharhlari)?

## Vazifalar
| # | Vazifa | Etap | Mas'ul | Holat | Natija |
|---|---|---|---|---|---|
| 1 | 4 yo'nalish bo'yicha audit | 4 | jamoa | ✅ bajarildi | docs/*/audit.md |
| 2 | Muddati tugagan Premium o'chadi, uzaytirishda kunlar saqlanadi | 4 | backend-dasturchi | ✅ bajarildi | backend 4d6ce0a |
| 3 | Referal matni haqiqatga mos | 4 | kontent-yozuvchi | ✅ bajarildi | backend 2a59322, frontend 967ee9b |
| 4 | analytics_events deploy'da o'chmaydi (K-1) | 4 | backend-dasturchi | ✅ bajarildi | backend 520da24 |
| 5 | Reklama manbasini o'lchash `src_<kanal>` (K-3) + admin voronka | 4 | backend + frontend | ✅ bajarildi | backend 520da24, admin 7915b44 |
| 6 | Kirish limiti Telegram hisobi bo'yicha, CGNAT (K-2) | 4 | backend-dasturchi | ✅ bajarildi | backend cd8a3aa |
| 7 | Progress grafigi bo'sh kunlarni 60 daqiqa ko'rsatmaydi | 4 | backend-dasturchi | ✅ bajarildi | backend 039f6a9 |
| 8 | O'zbekcha landing + SEO meta + FAQ schema | 5 | frontend + seo | ✅ bajarildi | frontend 3b0e983 |
| 9 | Bot /start, BotFather tavsifi o'zbekcha (matn tayyor: matnlar.md §3) | 5 | backend-dasturchi | ⏳ kutyapti | |
| 10 | Bosh sahifa: hech kim onlayn bo'lmasa qiymat va AI'ga yo'l ko'rsatish | 5 | dizayner + frontend | ⏳ kutyapti | dizayn audit |
| 11 | Birinchi suhbatni qilmaganlarga bot eslatmasi | 5 | backend-dasturchi | ⏳ kutyapti | dizayn audit #2 |
| 12 | AI daqiqalarini server hisoblasin (M-6), /tts limiti | 5 | backend-dasturchi | ⏳ kutyapti (#Egasiga: AI limiti) | texnik audit |
| 13 | Restartdan keyin "active" qolgan sessiyalar (M-5) | 5 | backend-dasturchi | ⏳ kutyapti | texnik audit |
| 14 | Sentry (xatolarni kuzatish) uchala repoda (M-1) | 5 | devops | ⏳ kutyapti (DSN kerak) | |
| 15 | OG rasm 1200×630 va favicon | 5 | dizayner | ⏳ kutyapti | marketing audit |
| 16 | Ilova ichidagi 20 ta matn yaxshilanishi (matnlar.md §4) | 5 | kontent-yozuvchi | ⏳ kutyapti | |
| 17 | Kontrast: yashil fonda oq matn, light rejimda amber sarlavha | 5 | dizayner | ⏳ kutyapti | dizayn audit |
| 18 | Telegram Stars to'lovi (M-4) | 5 | backend-dasturchi | ⏸ egasi qarori | |
| 19 | Premium narx paketlari | 5 | biznes-maslahatchi | ⏸ egasi qarori | biznes audit |

Holatlar: ⏳ kutyapti, 🔄 jarayonda, ✅ bajarildi, ❌ to'xtadi, ⏸ egasi qarorini kutyapti.

## Reklama havolalari (manba o'lchash)
Har bir reklama uchun alohida nom bering, natija admin panel → Dashboard → "Reklama manbalari" da:
- Bot orqali: `https://t.me/tilochaibot?start=src_instagram`
- Mini App to'g'ridan-to'g'ri: `https://t.me/tilochaibot/app?startapp=src_tgads_dec` (Mini App qisqa nomi BotFather'dagidek bo'lsin)
- Nom: faqat lotin harflari, raqam, `_` va `-`, `src_` dan keyin 40 belgigacha.
