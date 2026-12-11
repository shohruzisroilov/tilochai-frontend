# Qarorlar jurnali

Muhim qarorlar shu yerga yoziladi, shunda keyin "nega bunday qilgan edik?" degan savol tug'ilmaydi.
Yangi qarorni oxiriga qo'shing.

| Sana | Qaror | Sabab | Kim |
|---|---|---|---|
| 2026-11-30 | Premium narxi: 26 000 so'm/oy, 65 000 so'm/3 oy, 199 000 so'm/yil | Uzoq muddatga chegirma o'rtacha to'lovni oshiradi, hozirgi oylik narx o'zgarmaydi | egasi |
| 2026-11-30 | Premium'da AI suhbat kuniga 30 daqiqa (`premium_ai_daily_minutes`), jonli suhbat cheksiz | AI daqiqasi ~$0.02; cheksiz AI ko'p ishlatuvchida zarar qiladi | egasi |
| 2026-11-30 | To'lov faqat kartaga qo'lda o'tkazma, Telegram Stars qo'shilmaydi | Komissiya yo'q; egasi to'lovlarni o'zi tasdiqlaydi | egasi |
| 2026-11-30 | IELTS/CEFR mock olib tashlandi (kod va matnlar). DB jadvallari hozircha qoldirildi | O'chirish o'tgan test ma'lumotlarini qaytarib bo'lmas darajada yo'q qiladi, alohida tasdiq kerak | egasi |
| 2026-11-30 | Landing va bot o'zbekcha, ilova ichi inglizcha (A2) qoladi | Auditoriya o'zbek; ilova til mashqi uchun inglizcha | jamoa |
| 2026-11-30 | IELTS/CEFR test ma'lumotlari bazadan o'chiriladi (049_drop_mock_tests.sql, keyingi deploy'da) | Funksiya olib tashlandi, eski ma'lumot kerak emas | egasi |
| 2026-11-30 | Taklif bilan kelgan do'st ham +15 daqiqa oladi | Havolani ulashishga ikkala tomonda sabab | egasi |
| 2026-11-30 | Landing'da haqiqiy raqamlar (100 dan oshsa) va tasdiqlangan sharhlar (ism + familiya bosh harfi) | Ijtimoiy dalil; kichik raqam ishonchni pasaytiradi | egasi |
| 2026-11-30 | Ilova tili darajaga qarab: A1–A2 o'zbekcha, B1+ inglizcha; sozlamada Avto/O'zbekcha/English | Auditoriya o'zbek; boshlang'ich o'quvchi interfeysni tushunsin, yuqori darajada interfeys til mashqi bo'lib qoladi | egasi |
| 2026-11-30 | Sinovdan o'tgan har bir bosqich jamoa tomonidan main'ga birlashtirilib, deploy qilinadi (ma'lumot o'chirish, narx va to'lov bundan mustasno) | Egasi har birini o'zi birlashtirmasin, ish tezroq chiqsin | egasi |
| 2026-11-30 | Dizayn namunasi: Speak Pal (boshqa jamoa ilovasi, Google Play `club.speakpal`). Faqat ekran tuzilishi va oqim naqshlari olinadi; matnlar, logotip, ranglar, ikonkalar va rasmlar Tiloch'niki, ularning kodi yoki rasmlari ko'chirilmaydi | Bu tur ilovalarda sinalgan oqim; o'z brendi foydalanuvchini adashtirmaydi va huquqiy xavfni yo'qotadi | egasi |
| 2026-12-01 | Uchala repoda faqat `main` branch. O'zgarishlar sinovdan o'tgach to'g'ridan-to'g'ri `main`ga push qilinadi, muammo bo'lsa commit qaytariladi | Ish soddaroq; eski branchlar chalkashlik qilardi | egasi |
| 2026-12-01 | Bajarilgan 4 ta audit hujjati o'chirildi (git tarixida qoladi) | Hamma topilmalar bajarilgan; har sessiyada keraksiz token sarflardi | egasi |
| 2026-12-01 | AI suhbatdosh butunlay olib tashlandi: kod, ilova, admin, bot, landing. DB jadvallari (ai_conversations, ai_messages, user_vocabulary_bank) hozircha qoldi | OpenAI qimmat, foydalanuvchilarga qiziq emas (ChatGPT bilan bepul gaplashadi). Jadvallarni o'chirish alohida tasdiq talab qiladi | egasi |
| 2026-12-01 | Olib tashlandi: Shorts videolar, Statistika sahifasi, haftalik taklif tanlovi, "Kontaktlar" tabi (Chatlarga qo'shildi), "Ona tili" qatori, ovoz balandligi slayderi, kanal obunasi qoldiqlari, 163 ta ishlatilmagan matn. Sharh yozish Profilga qaytarildi. Video qo'ng'iroq va E'lonlar backend'i hozircha qoladi | Asosiy maqsadga (jonli gapirish) xizmat qilmaydi yoki o'lik kod edi; sharhlarsiz landing'dagi ijtimoiy dalil o'smaydi | egasi |
| 2026-12-01 | AI ma'lumotlari bazadan o'chirildi (050_drop_ai.sql): ai_conversations, ai_messages, user_vocabulary_bank, sessions'dagi AI ustunlari, OpenAI kaliti va AI sozlamalari. sessions.kind='ai' qatorlari tarix uchun qoldi | AI olib tashlangan, ma'lumot keraksiz; OpenAI kalitining bazada turishi xavf | egasi |
| 2026-12-01 | Onboarding'da "O'tkazib yuborish" darajani B1 qiladi (interfeys inglizcha), o'zgartirilmaydi | Egasi tanlovi (PRODUCT_AUDIT #13) | egasi |
| 2026-12-01 | Asosiy brend rangi #360CA8 (logo foni), aksent #00B2FE. Ilova va admin shu rangda: to'ldirilgan yuzalar --brand, matn --primary (to'q temada och tusi #9A77F8) | Brend izchilligi; to'q fonda #360CA8 matn o'qilmaydi (1.7:1) | egasi |
| 2026-12-01 | Ilova interfeysi hamma uchun faqat ingliz tilida (2026-11-30 dagi "A1–A2 o'zbekcha" qarori bekor). Matnlar qisqa, boshlang'ich o'quvchi tushunadigan, funksiya emas odamga qaratilgan | Ilovaning o'zi til mashqi; sodda va iliq matn qo'rquvni kamaytiradi | egasi |
| 2026-12-01 | Bot xabarlari va ochiq landing ham faqat inglizcha (2026-11-30 dagi "landing va bot o'zbekcha" qarori bekor) | Ilova bilan bir xil til; matnlar boshlang'ich o'quvchi tushunadigan darajada sodda | egasi |
| 2026-12-02 | "Same gender" va "Top rated" sherik filtrlari faqat Premium uchun (server `start_matching` da bepul foydalanuvchiga e'tiborsiz qoldiradi; ilovada toj belgisi va Premium sahifasiga yo'naltirish) | Dizayndagi paywall ("Gender & Top-Rated filters"); Premium qiymatini oshiradi | egasi |
| 2026-12-11 | Pozitsiya: "Speaking imtihoniga (IELTS/Multilevel) real odam bilan tayyorlanish". O'sish modeli — o'quv markazlariga borish o'rniga online ambassadorlar: o'qituvchi/faol o'quvchiga shaxsiy havola `src_amb_<ism>`, natijasi admin "O'sish" sahifasida, mukofot bepul VIP (pullik foiz keyin kelishiladi) | Strategiya hisoboti; egasining markazlarga borishga vaqti yo'q, ambassador modeli masofadan ishlaydi | egasi |
| 2026-12-11 | Har kuni Speaking Hour (`prime_time_hour`, default 20:00–21:00): kunning mavzusi, Home kartasi, bot ~15 daqiqa oldin eslatadi (kuniga ko'pi bilan 1 ta engagement xabari, /mute va javobsiz xabarlar chegarasi saqlanadi). Avvalgi 20:00 "evening peak" xabari shunga aylandi | Foydalanuvchilar kam: ularni bitta soatga yig'masa navbat bo'sh qoladi | egasi |
| 2026-12-11 | "Same gender" filtri hamma uchun bepul (2026-12-02 qarori bekor). "Top rated" Premium'da qoladi | Xavfsizlik funksiyasi, ayniqsa qizlar uchun; pullik imtiyoz bo'lmasligi kerak | egasi |
| 2026-12-11 | Suhbat ichida "Mock exam" (odam bilan): Part 1 → 2 → 3 taymer bilan, rollar almashadi, imtihonchi 4 mezonni 1–5 ga baholaydi, natija chatga ketadi (taxminiy band, rasmiy emas). AI yo'q. 2026-11-30 da olib tashlangan AI mock'ni qaytarish emas | Imtihon formati — asosiy farqlovchi qiymat; xarajatsiz | egasi |
| 2026-12-11 | Ochiq landing o'zbekcha (2026-12-01 qaroridan istisno). Ilova va bot inglizcha qoladi | Landing'ni yangi odam va ota-ona ochadi, qarorni ona tilida qiladi | egasi |
| 2026-12-11 | To'lov hozircha kartaga qo'lda o'tkazma bo'lib qoladi (Telegram Stars'ga o'tilmaydi). Xavf: Telegram bot qoidalari 6.2 raqamli mahsulotni Stars orqali sotishni talab qiladi — kuzatib boriladi | Egasi qarori | egasi |
| 2026-12-11 | Kunlik DB backup: 03:00 Toshkent, serverda 14 kun + Telegram guruhiga (backend `scripts/backup.sh`), har deploy'dan oldin ham. Privacy Policy va Terms sahifalari (`/privacy`, `/terms`) | Backup umuman yo'q edi; Telegram ToS maxfiylik siyosatini talab qiladi | egasi |
