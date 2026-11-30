---
name: performance
description: Tiloch frontend'ining tezligini tekshirish va yaxshilash — rasmlar va lazy load, keraksiz re-render va memoization, bundle o'lchami va code splitting, API kesh (React Query) va so'rovlar. Ilova sekin ochilsa, bundle kattalashsa, ekran qotsa, yoki "performance", "tezlik", "bundle", "re-render" so'zlari chiqqanda ishlat.
---

# Performance

Kontekst: foydalanuvchilar O'zbekistonda, ko'pincha o'rta darajadagi Android va mobil internet bilan,
Telegram WebView ichida. Birinchi ochilish tezligi konversiyaga to'g'ridan-to'g'ri ta'sir qiladi.

**Qoida: avval o'lcha, keyin tuzat.** Taxmin bilan `useMemo` qo'shma. Har bir taklifga raqam
(KB, ms, render soni) yoki aniq sabab ilova qilinadi.

## O'lchash vositalari
- `npm run build` — chiqishdagi chunk o'lchamlari (gzip). Oldin/keyin solishtir.
- `npx vite-bundle-visualizer` yoki `rollup-plugin-visualizer` — bir martalik, dependency sifatida qo'shmay.
- React DevTools Profiler ("Highlight updates") — re-renderlar uchun.
- Chrome DevTools → Performance, 4× CPU slowdown + "Fast 4G".

## Checklist

### 1. Bundle va code splitting
- [ ] Ekranlar `lazyWithRetry` (`src/utils/lazyWithRetry.ts`) bilan yuklanadi; birinchi ekran (Home/Onboarding)
      uchun kerak bo'lmagan narsa boshlang'ich chunk'da yo'q.
- [ ] Og'ir kutubxonalar faqat kerakli ekranda: LiveKit — faqat Chat, `speakingTopics` — faqat
      SpeakingQuestions (`vite.config.ts` `manualChunks`).
- [ ] `lucide-react` ikonkalari nomli import bilan (`import { Mic } from 'lucide-react'`), `import *` emas.
- [ ] Yangi dependency qo'shishdan oldin o'lchami tekshiriladi; brauzerda bor narsa uchun kutubxona yo'q.
- [ ] Google Fonts: faqat ishlatiladigan og'irliklar, `display=swap`.

### 2. Rasmlar va media
- [ ] Ekrandan tashqaridagi rasmlarda `loading="lazy"` va `decoding="async"`.
- [ ] `width`/`height` yoki `aspect-ratio` berilgan — layout sakramaydi.
- [ ] Telegram avatarlari kerakli o'lchamda; xato bo'lsa fallback (`Avatar.tsx`).
- [ ] Videolar (`Videos.tsx`) faqat ko'rinayotganda yuklanadi/o'ynaydi, `preload="metadata"`.
- [ ] `public/` dagi statik rasmlar siqilgan (WebP/AVIF imkon bo'lsa).

### 3. Re-render va memoization
- [ ] Zustand'dan selector bilan o'qiladi: `useAppStore(s => s.user)` — butun store emas. Bir nechta
      maydon kerak bo'lsa `shallow`.
- [ ] Katta ro'yxat elementlari `React.memo`, ularga beriladigan callback'lar `useCallback` — faqat
      Profiler muammo ko'rsatsa.
- [ ] Context qiymati har render'da yangi obyekt emas.
- [ ] Taymer (qo'ng'iroq vaqti, qidiruv) faqat o'zi ko'rinadigan kichik komponentni qayta chizadi.
- [ ] Uzun ro'yxatlar (leaderboard, do'stlar) 100+ elementda virtualizatsiya yoki pagination.

### 4. Tarmoq va kesh
- [ ] Server ma'lumotlari React Query orqali, mos `staleTime` bilan — har ekranga o'tishda qayta so'rov yo'q.
- [ ] Bir xil so'rov bir nechta komponentda — bitta `queryKey`, takrorlanmaydi.
- [ ] Bog'liq bo'lmagan so'rovlar parallel (`Promise.all` / bir nechta `useQuery`), ketma-ket waterfall emas.
- [ ] Socket.io: bitta ulanish, listener'lar cleanup'da olib tashlanadi, reconnect boshqariladi.
- [ ] Polling bo'lsa — sahifa yashirin bo'lganda (`visibilitychange`) to'xtaydi.

### 5. Ishga tushish
- [ ] Boot loader (`index.html`) app yuklangunча ko'rinadi, keyin silliq almashadi.
- [ ] Auth (`useAuth`) boshqa so'rovlarni keraksiz bloklamaydi; initData kutish muddati asosli.

### 6. Backend tomoni (kerak bo'lsa)
- [ ] Ko'p ishlatiladigan so'rovlarda indeks bor (`../backend/prisma/schema.prisma`, migratsiyalar 009, 044).
- [ ] N+1 so'rov yo'q; javoblar siqiladi (`middleware/compress.ts`).

## Natija formati
Har topilma: **fayl:qator — o'lchangan ta'sir (KB / ms / render soni) — taklif — kutilgan natija**.
Tuzatgandan keyin `npm run build` chiqishini oldin/keyin ko'rsat.
