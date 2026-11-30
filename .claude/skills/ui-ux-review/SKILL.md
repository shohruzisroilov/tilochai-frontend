---
name: ui-ux-review
description: Tiloch ekranlari va komponentlarining UI/UX sharhi — vizual ierarxiya, spacing, konsistentlik, ranglar/kontrast (Telegram temasi bilan), tipografika, loading/empty/error holatlari va mikrointeraksiyalar. Yangi ekran yoki komponent qo'shishdan oldin, dizayn o'zgarishida, yoki "UI", "UX", "dizayn", "ko'rinish" so'raganda ishlat.
---

# UI/UX sharhi

Dizayn tizimi allaqachon bor — uni **buzmasdan** kengaytirish kerak. Yagona manba: `src/styles/global.css`
(tokenlar) va `tailwind.config.js` (ularning Tailwind nomlari). Oldingi audit: `docs/dizayn/audit.md` —
takrorlamaslik uchun avval o'qi. Chuqurroq ma'lumot kerak bo'lsa: `frontend-design` va `ui-ux-pro-max`
skilllari shu papkada.

Interfeys matni ingliz tilida, A2 darajadagi oddiy so'zlar bilan (`src/i18n/translations.ts` boshidagi
qoidalar). Auditoriya — gapirishga qo'rqadigan o'quvchi, shuning uchun ohang samimiy va xatoga yo'l qo'yadi.

## Checklist

### 1. Vizual ierarxiya
- [ ] Har ekranda bitta aniq asosiy harakat (primary CTA) bor va u eng ko'zga tashlanadi.
- [ ] Sarlavha → asosiy kontent → ikkinchi darajali harakatlar tartibi o'lcham, og'irlik, rang bilan ko'rinadi.
- [ ] Bir ekranda bir nechta raqobatlashuvchi gradient/glow yo'q.

### 2. Spacing va konsistentlik
- [ ] Bo'shliqlar `--space-*` shkalasidan (yoki Tailwind 4px qadami); tasodifiy `13px`, `pt-[17px]` yo'q.
- [ ] Bir xil element (karta, chip, sheet) hamma joyda bir xil radius, padding, border bilan.
- [ ] Rang uchun Tailwind token nomlari (`bg-surface`, `text-content-secondary`) — `bg-[var(--...)]` yoki
      hex emas. Ikkala yozuv bir xil rang beradi, lekin qisqasi standart.
- [ ] Umumiy komponentlar (`components/ui/button.tsx`, `card.tsx`, `Modal`, `Skeleton`, `Toast`) qayta
      ishlatiladi, har ekranda yangidan yozilmaydi.

### 3. Rang va kontrast
- [ ] Dark va light temada ham tekshirilgan (Telegram ikkalasida ham ochiladi).
- [ ] Matn kontrasti ≥ 4.5:1, katta matn va ikonkalar ≥ 3:1.
- [ ] Holat faqat rang bilan bildirilmaydi (ikonka yoki matn ham bor).
- [ ] Semantik ranglar to'g'ri: `success`, `warning`, `danger`, `rating`, premium uchun `--vip-*`.

### 4. Tipografika
- [ ] O'lchamlar `--text-*` shkalasidan; o'qiladigan matn ≥ 12px (`2xs` faqat bezak).
- [ ] Qator uzunligi va satr oralig'i mobil ekranda qulay (body ~1.4–1.5).
- [ ] Uzun ism, uzun tarjima, katta raqam sig'adi (`truncate`, `line-clamp`, `min-w-0`).

### 5. Holatlar (har bir ma'lumot ko'rsatadigan joyda)
- [ ] **Loading:** skeleton yoki spinner; layout sakramaydi (CLS yo'q).
- [ ] **Empty:** nima uchun bo'sh va keyingi qadam nima — bitta CTA bilan.
- [ ] **Error:** odam tushunadigan matn + "Qayta urinish"; texnik xato matni ko'rsatilmaydi.
- [ ] **Offline / ulanish uzildi:** `ConnectionBanner` holati to'g'ri.
- [ ] Tugma yuborish paytida `disabled` + indikator — ikki marta bosish imkoni yo'q.

### 6. Mikrointeraksiyalar
- [ ] Har bosiladigan element bosilganda vizual javob beradi (`active:scale-[0.97]`, rang o'zgarishi).
- [ ] Mobil uchun `:hover` ga tayanilmaydi; `:focus-visible` holati bor.
- [ ] Animatsiyalar qisqa (150–300ms), `--ease-*` tokenlari bilan, `prefers-reduced-motion` hurmat qilinadi.
- [ ] Muhim harakatlarga haptic (`src/utils/haptics.ts`) — telegram-miniapp skill qoidalariga ko'ra.

### 7. Mobil ergonomika
- [ ] Touch target ≥ 44×44px (`min-h-tap`, `min-w-tap`).
- [ ] Asosiy harakatlar bosh barmoq zonasida (ekran pastki qismi).
- [ ] 320px va 430px kenglikda tekshirilgan.

## Natija formati
Har topilma: **ekran/komponent (fayl:qator) — muammo — foydalanuvchiga ta'siri — taklif (qaysi token yoki
komponent bilan)**. Iloji bo'lsa oldin/keyin tavsifi.
