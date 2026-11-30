---
name: accessibility
description: Tiloch frontend'ining accessibility (a11y) tekshiruvi WCAG 2.2 AA bo'yicha — semantik HTML, alt matnlar, klaviatura navigatsiyasi, focus ko'rinishi, ARIA atributlari, kontrast. Yangi interaktiv komponent (tugma, modal, sheet, forma) yozganda, yoki "accessibility", "a11y", "WCAG", "screen reader" so'zlari chiqqanda ishlat.
---

# Accessibility (WCAG 2.2 AA)

Telegram Mini App asosan sensorli ekranda ishlatiladi, lekin Telegram Desktop va Web'da klaviatura
bilan ham ochiladi, telefonda esa VoiceOver/TalkBack bilan. Shuning uchun quyidagilar ham amal qiladi.

Mavjud qaror: `index.html` da pinch-zoom ataylab yoqiq (`maximum-scale` yo'q, WCAG 1.4.4). Uni qaytarma.

## Checklist

### 1. Semantik HTML
- [ ] Bosiladigan narsa `<button>` (harakat) yoki `<a href>` (o'tish) — `div onClick` emas.
      Agar `div` majbur bo'lsa: `role="button"`, `tabIndex={0}`, Enter/Space ishlovchisi.
- [ ] `<button>` ichida forma bo'lmasa ham `type="button"` (tasodifiy submit oldini olish).
- [ ] Sarlavhalar tartibli (`h1` → `h2` ...), har ekranda bitta asosiy sarlavha.
- [ ] Ro'yxatlar `<ul>/<li>`, navigatsiya `<nav>`, asosiy qism `<main>`.
- [ ] `<html lang>` ilova tiliga mos (interfeys ingliz tilida, landing o'zbekcha).

### 2. Matn alternativlari
- [ ] Ma'noli `<img>` da tavsiflovchi `alt`; bezak rasm/ikonkada `alt=""` yoki `aria-hidden="true"`.
- [ ] Faqat ikonkadan iborat tugmada `aria-label` (masalan mikrofon, yopish, orqaga).
- [ ] Avatar `alt` sifatida odam ismi.

### 3. Klaviatura va focus
- [ ] Hamma interaktiv element Tab bilan yetiladi, tartib mantiqiy.
- [ ] `:focus-visible` uslubi ko'rinadi; `outline: none` faqat o'rniga boshqa focus belgisi bo'lsa.
- [ ] Modal/sheet ochilganda focus ichiga o'tadi, ichida qamaladi, Escape bilan yopiladi va yopilgach
      focus uni ochgan tugmaga qaytadi (`Modal.tsx`, `EndSessionSheet`, `ReportSheet`, `MicPermissionModal`).
- [ ] Modal ochiqligida orqa fon `inert` yoki `aria-hidden`.

### 4. ARIA
- [ ] ARIA faqat semantik HTML yetmaganda; noto'g'ri ARIA umuman yo'qidan yomonroq.
- [ ] Modal: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
- [ ] Toggle/tablar: `aria-pressed`, `aria-selected`, `aria-expanded`, `aria-current="page"` (BottomNav).
- [ ] Dinamik xabarlar (Toast, ulanish banneri, "sherik topildi", taymer) `aria-live="polite"`
      (xatolar uchun `assertive`/`role="alert"`).
- [ ] Yuklanish holati `aria-busy` yoki ekrandan tashqari matn bilan bildiriladi.

### 5. Kontrast va ko'rinish
- [ ] Oddiy matn ≥ 4.5:1, katta matn (≥ 18.66px bold / 24px) va UI elementlar ≥ 3:1 — dark va light temada.
- [ ] Shaffof (`rgba`) fon ustidagi matn eng yomon holatdagi fon bilan tekshiriladi.
- [ ] Ma'lumot faqat rang bilan berilmaydi.
- [ ] Matn 200% kattalashtirilganda kesilmaydi.

### 6. Harakat va vaqt
- [ ] `prefers-reduced-motion: reduce` da katta animatsiyalar o'chadi yoki soddalashadi.
- [ ] Avtomatik yopiladigan xabarlar o'qishga yetarli vaqt beradi (≥ 4–5s) yoki qo'lda yopiladi.
- [ ] Touch target ≥ 24×24px (WCAG 2.5.8), loyiha standarti 44px.

### 7. Formalar
- [ ] Har inputda ko'rinadigan `<label>` yoki `aria-label`; placeholder label o'rnini bosmaydi.
- [ ] Xato matni input bilan `aria-describedby` orqali bog'langan, `aria-invalid` qo'yilgan.

## Natija formati
Har topilma: **fayl:qator — WCAG mezoni (masalan 2.4.7) — kim zarar ko'radi — tuzatish**. Tuzatishda
vizual ko'rinishni o'zgartirmaslikka harakat qil (masalan `sr-only` matn, ARIA).
