# Tiloch dizayn tizimi

Ilova, landing va admin panel uchun yagona dizayn tili. Yangi ekran yoki komponent shu qoidalarga
mos bo'lishi shart. Tokenlar manbasi: `src/styles/global.css` (ilova), `admin/src/index.css` (admin).

## Yo'nalish: "Calm, confident, human"

Auditoriya gapirishdan qo'rqadi. Interfeys tinch va ishonchli bo'lishi kerak: e'tibor odamga va
bitta keyingi harakatga qaratiladi, bezakka emas.

- **Bitta harakat rangi.** Brend `--brand` (`#4F46E5`) faqat asosiy harakat va tanlangan holat uchun.
  Ekranda odatda bitta brend tugma bo'ladi.
- **Tekis yuzalar.** Karta = `--surface` (`#111114`) + 1px `--border`. Shisha (blur), radial nur, rangli soya
  va dekorativ gradient ishlatilmaydi.
- **Soya faqat suzuvchi qatlamda:** bottom sheet, modal, toast, yopishqoq CTA.
- **Ma'noli rang:** yashil (`--success-strong` `#047857`, `--success` `#34D399`) — muvaffaqiyat/onlayn, qizil — xato/xavfli harakat, sariq — VIP va
  streak, ko'k (`--accent-cyan` `#38BDF8`) — faqat logo, daqiqa va daraja belgisi.

## Ranglar (semantik tokenlar)

| Token | Vazifa |
|---|---|
| `--bg` | sahifa foni (`#09090B` / `#F8FAFC`) |
| `--surface`, `--surface-2`, `--surface-3` | karta (`#111114`); ichki panel/chip (`#18181C`); bosilgan/hover (`#222227`) |
| `--border`, `--border-strong` | oddiy chegara; ajratilgan/tanlangan chegara |
| `--text-primary`, `--text-secondary`, `--text-tertiary` | asosiy matn; izoh; eng past (sana, placeholder) |
| `--brand`, `--brand-hover`, `--brand-active` | to'ldirilgan asosiy harakat (`#4F46E5`, oq matn bilan) |
| `--primary`, `--primary-subtle` | brend rangidagi matn/ikonka/chegara (`#818CF8` to'q / `#4F46E5` yorug'); yengil fon |
| `--success`, `--success-strong`, `--success-bg` | onlayn (`#34D399`), "Talk now" (`#047857`), muvaffaqiyat |
| `--danger`, `--danger-bg` | xato, tugatish, bloklash |
| `--vip-text`, `--vip-bg`, `--vip-border` | Tiloch VIP, streak, reyting |
| `--accent-cyan` | logo, daqiqa va CEFR daraja belgisi (`#38BDF8` to'q / `#0284C7` yorug') |
| `--overlay` | modal orqa foni |

Qoida: komponentda hex yoki Tailwind palitra rangi (`emerald-500`, `#F59E0B`) yozilmaydi — faqat token.
Fon uchun `--primary` ishlatilmaydi (to'q temada oq matn o'qilmaydi), fon uchun `--brand`.

## Tipografiya

Shrift: Plus Jakarta Sans. Shkala (`--text-*`, Tailwind `text-*`):

| Token | px | Qayerda |
|---|---|---|
| `2xs` | 11 | faqat belgi/badge, o'qiladigan matn emas |
| `xs` | 12 | izoh, sana, kichik yorliq |
| `sm` | 13 | ikkilamchi matn, chip, kichik tugma |
| `base` | 15 | asosiy matn, tugma, input |
| `md` | 17 | bo'lim sarlavhasi |
| `lg` | 20 | ekran sarlavhasi |
| `xl` / `2xl` / `3xl` | 24 / 30 / 42 | katta raqam, hero |

Qalinlik: 500 matn, 600 yorliq, 700 sarlavha va tugma, 800 faqat ekran sarlavhasi va katta raqamlar.
Tasodifiy `text-[13px]` yoki `font-size: 13.5px` yozilmaydi.

## Masofa

4 px asosli shkala (`--space-*`): 4, 8, 12, 16, 24, 32, 40. Sahifa chetidan 16, karta ichida 16,
bo'limlar orasida 24, ro'yxat elementlari orasida 8–12.

## Radius

| Token | px | Tailwind | Qayerda |
|---|---|---|---|
| `--radius-xs` | 6 | `rounded-sm` | badge, daraja tegi |
| `--radius-sm` | 8 | `rounded`, `rounded-md` | chip ichidagi element, kichik ikonka foni |
| `--radius-md` | 12 | `rounded-lg`, `rounded-xl` | tugma, input, kichik karta |
| `--radius-lg` | 16 | `rounded-2xl` | karta, ro'yxat bloki |
| `--radius-xl` | 20 | `rounded-3xl` | bottom sheet, modal |
| `--radius-full` | — | `rounded-full` | avatar, pill/chip, dumaloq ikonka tugma |

## O'lchamlar

- Tugma: `lg` 48 px (asosiy CTA), `md` 44 px (standart), `sm` 36 px (faqat qator ichida). Bosish maydoni kamida 44 px.
- Ikonka: lucide-react, stroke 2. O'lcham 16 (matn ichida), 20 (tugma, navigatsiya), 24 (sarlavha),
  40 (bo'sh holat illyustratsiyasi). Ikonka va matn orasida 8 px.
- Yuqori panel: 56 px + safe area. Pastki navigatsiya: suzuvchi panel, `BottomNav`.

## Komponentlar (qayta ishlatiladi, takrorlanmaydi)

- **Tugmalar:** `components/ui/button.tsx` (`primary`, `secondary`, `ghost`, `danger`, `outline`)
  yoki global `.btn-primary` / `.btn-secondary` / `.btn-ghost` / `.btn-destructive` — bir xil o'lcham va radius.
  "Talk now" (sherik kutyapti) uchun `.btn--success`.
- **Chip (filtr, kichik harakat):** `.chip`; tanlangani `.chip--active`; yashil harakat `.chip--success`;
  to'liq kenglikdagi variant `.chip--block`.
- **Segmented control (bir ekrandagi ko'rinishlar):** `.segmented` + `.segmented__item`(`--active`) —
  Friends tablari, reytingdagi toifa. Filtr uchun chip, ko'rinish almashtirish uchun segmented.
- **Tanlov kartasi (bitta variant):** `.select-card`(`--active`), `__code`, `__check` — onboarding va
  sozlamalardagi daraja/jins.
- **Yuqori panel:** `.app-bar` (orqaga `.btn-icon` + `.app-bar__title` + `.app-bar__spacer`); fonsiz
  variant `.app-bar--plain` (qidiruv ekrani).
- **Karta:** `.card` yoki `components/ui/card.tsx`; ro'yxat qatori `.row`; tanlov qatori `.option`.
- **Modal va bottom sheet:** `components/Modal.tsx` — `variant="dialog"` (standart) yoki `"sheet"`;
  ichida `.sheet-handle`, `.sheet-title`, `.sheet-desc`. Panel uslubini qayta yozmang.
- **Input:** `.input-base` (48 px, fokusda brend chegara + yengil halqa). **O'chirgich:** `.switch`(`--on`).
- **Toast:** `components/Toast.tsx`; **bo'sh holat:** `.empty-state` + `__icon`, `__title`, `__text`;
  **yuklanish:** `Skeleton`, `SkeletonRow`.
- **Holatlar:** hover `--surface-3`, bosilganda `scale(0.98)`, fokus `--primary` outline 2 px,
  o'chirilgan `opacity: .45`.

## Ataylab qilingan istisnolar

- **Avatar gradientlari** (`Avatar.tsx`): rasmsiz foydalanuvchini ajratish uchun bezak palitrasi.
- **Video ustidagi qatlamlar** (`Chat.tsx`): kamera tasviri ustida o'qilishi uchun yarim shaffof qora fon
  va blur — media ustida bu funksional.
- **Logo** ko'k tomchisi `--accent-cyan` (`#38BDF8`, brend belgisi).

## Admin panel

Xuddi shu tokenlar HSL ko'rinishida (`admin/src/index.css`): shu fon va yuza tuslari, shu shrift,
shu radius (14 px), to'ldirilgan tugma `bg-brand`, matn/chegara aksenti `--primary` (och tus).
