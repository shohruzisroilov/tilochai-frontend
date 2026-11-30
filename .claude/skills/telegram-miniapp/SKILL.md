---
name: telegram-miniapp
description: Telegram Mini App integratsiyasini tekshirish va to'g'rilash — WebApp SDK ulanishi, initData'ni backend'da HMAC bilan tekshirish, Telegram temasi (themeParams, dark/light), BackButton/MainButton, haptic feedback, viewport va safe area. Telegram API'ga tegadigan har qanday o'zgarishdan oldin, auth yoki tema bilan bog'liq xatoda, yoki "telegram", "mini app", "initData", "safe area" so'zlari chiqqanda ishlat.
---

# Telegram Mini App tekshiruvi

Tiloch Telegram'ning **rasmiy `telegram-web-app.js` skriptini** (`window.Telegram.WebApp`) to'g'ridan-to'g'ri
ishlatadi, `@telegram-apps/sdk-react` emas. Bu ongli holat: ishlab turgan integratsiyani boshqa SDK'ga
ko'chirish faqat aniq foyda bo'lsa va egasi rozi bo'lsa qilinadi. Tekshiruv — mavjud yondashuv to'g'ri
ishlatilganmi, shunga qaratiladi.

## Asosiy fayllar

| Nima | Qayerda |
|---|---|
| Skript ulanishi | `index.html` (`telegram-web-app.js`, `viewport-fit=cover`) |
| `ready()` / `expand()` | `src/main.tsx` |
| Auth, initData kutish, tema | `src/hooks/useAuth.ts` |
| BackButton | `src/hooks/useTelegramBackButton.ts` |
| Haptic | `src/utils/haptics.ts` |
| Tema tokenlari | `src/styles/global.css`, `tailwind.config.js` |
| initData HMAC (server) | `../backend/src/middleware/telegram.ts` (`parseInitData`) |
| Auth endpoint (server) | `../backend/src/routes/authRoutes.ts` |

## Checklist

### 1. SDK ulanishi
- [ ] `telegram-web-app.js` app bundle'idan **oldin** yuklanadi (initData, tema va insetlar shundan keladi).
- [ ] `WebApp.ready()` imkon qadar erta chaqiriladi; `expand()` ham.
- [ ] Har bir `window.Telegram?.WebApp?.X` optional chaining bilan — Telegram'dan tashqarida (brauzer,
      landing) ilova yiqilmasligi kerak.
- [ ] Yangi API (`requestFullscreen`, `disableVerticalSwipes`, `SecondaryButton`, `safeAreaInset` ...)
      ishlatishdan oldin `WebApp.isVersionAtLeast('x.y')` bilan versiya tekshiriladi — eski klientlarda
      metod yo'q yoki ogohlantirish beradi.
- [ ] `window.Telegram` tiplari `src/vite-env.d.ts` (yoki tip faylida) e'lon qilingan, `any` emas.

### 2. initData xavfsizligi (MAJBURIY)
- [ ] Server initData'ni **o'zi** tekshiradi: `secret = HMAC_SHA256(key="WebAppData", bot_token)`,
      `hash = HMAC_SHA256(secret, data_check_string)`; `hash`dan boshqa barcha maydonlar alifbo tartibida
      `key=value`, `\n` bilan birlashtiriladi.
- [ ] Taqqoslash `crypto.timingSafeEqual` bilan (oddiy `===` emas).
- [ ] `auth_date` eskirganini tekshirish bor (`INIT_DATA_MAX_AGE_SECONDS`), imzo **avval**, yosh **keyin**.
- [ ] Frontend'dagi `initDataUnsafe` hech qachon ishonchli manba sifatida serverga yuborilmaydi — user id
      faqat server tekshirgan initData'dan olinadi.
- [ ] Test login (`test:<id>`) faqat `ALLOW_TEST_LOGIN=1` bo'lganda va production'da o'chiq.
- [ ] initData, JWT, hash hech qayerga log qilinmaydi (console, Sentry — `src/lib/sentry.ts` filtri).
- [ ] Socket.io ulanishi ham shu JWT bilan autentifikatsiya qilinadi.

### 3. Tema
- [ ] Ranglar `global.css` dagi CSS o'zgaruvchilardan olinadi; komponentda qattiq yozilgan hex yo'q.
- [ ] `colorScheme` ga qarab dark/light tanlanadi va `themeChanged` eventiga obuna bor (unmount'da `offEvent`).
- [ ] Telegram `themeParams` (`--tg-theme-*`) bilan brend palitrasi o'rtasidagi tanlov ongli: brend ranglari
      saqlanadi, lekin fon/sarlavha paneli Telegram bilan uyg'un (`setHeaderColor`, `setBackgroundColor`,
      `setBottomBarColor` — versiyaga qarab).
- [ ] Ikkala temada ham matn kontrasti WCAG AA (accessibility skill).

### 4. BackButton / MainButton
- [ ] Tab bo'lmagan har bir ekran `useTelegramBackButton` ni chaqiradi; tab ekranlarida tugma yashirin.
- [ ] Handler `onClick` bilan qo'shilsa, cleanup'da `offClick` + `hide()` — listener to'planib qolmasin.
- [ ] MainButton ishlatilsa: matn, `showProgress()` / `hideProgress()`, `disable()` yuklanish paytida,
      unmount'da `hide()`. Ichki tugma va MainButton bir vaqtda bir xil ishni qilmasin.
- [ ] Muhim jarayonda (jonli qo'ng'iroq) `enableClosingConfirmation()` ko'rib chiqilgan.

### 5. Haptic feedback
- [ ] Faqat `src/utils/haptics.ts` orqali (`tapHaptic`, `notifyHaptic`, `selectionHaptic`) — to'g'ridan-to'g'ri
      `HapticFeedback` chaqiruvi yo'q.
- [ ] Ma'noga mos: bosish → `impact light`, tanlash → `selection`, muvaffaqiyat/xato → `notification`.
- [ ] Ortiqcha emas: scroll yoki har bir render'da haptic yo'q.

### 6. Viewport va safe area
- [ ] `100vh` o'rniga `var(--tg-viewport-stable-height)` yoki `100dvh`; klaviatura ochilganda input ko'rinadi.
- [ ] Yuqori/pastki qotgan elementlar `env(safe-area-inset-*)` bilan; fullscreen rejimida Telegram'ning
      `--tg-safe-area-inset-*` va `--tg-content-safe-area-inset-*` ham hisobga olinadi.
- [ ] Ichki scroll konteynerlari bilan Telegram'ning "pastga tortib yopish" jesti to'qnashmaydi
      (`disableVerticalSwipes`, Bot API 7.7+).
- [ ] 320px kenglikda ham hech narsa sig'may qolmaydi; touch target ≥ 44px (`min-h-tap`).

## Natija formati
Har topilma uchun: **fayl:qator — nima noto'g'ri — nega muhim — taklif**. Xavfsizlik (2-bo'lim) har doim
Critical/High. Tuzatishda backend va frontend o'zgarishlari alohida commit'larda.
