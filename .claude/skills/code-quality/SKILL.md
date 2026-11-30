---
name: code-quality
description: Tiloch kod sifatini tekshirish — DRY, komponentlarga ajratish, aniq nomlash, keraksiz kod va console.log tozalash, TypeScript tiplari, error handling. Refaktoring oldidan, katta fayl yoki takrorlangan kod ko'rilganda, PR'dan oldin, yoki "kod sifati", "refaktor", "tozalash" so'raganda ishlat.
---

# Kod sifati

Bu loyihada kod izohlari batafsil va **"nima uchun"** ni tushuntiradi — bu ataylab qilingan uslub,
ko'p izohlar o'tmishdagi xatolar sababini saqlaydi. "Keraksiz izoh" deb ularni o'chirma.

Har o'zgarishdan keyin: `npm run typecheck`, `npm test`, `npm run build` — uchalasi o'tishi shart.

## Checklist

### 1. Tuzilma va DRY
- [ ] 400+ qatorli komponent (`pages/Chat.tsx`, `AiTalk.tsx`, `Home.tsx` ...) mantiqiy qismlarga
      ajratilishi mumkinmi: UI bo'laklari → `components/`, mantiq → `hooks/`.
- [ ] Bir xil JSX/mantiq 3+ joyda takrorlansa — umumiy komponent yoki hook. 2 marta takror — hali kutish mumkin.
- [ ] API chaqiruvlari faqat `src/api/` orqali; komponentda to'g'ridan-to'g'ri `axios`/`fetch` yo'q.
- [ ] Doimiy qiymatlar (limitlar, narxlar, vaqtlar) bitta joyda nomlangan konstanta sifatida.
- [ ] Inline `<style>` bloklari va Tailwind aralashmasi: yangi kodda Tailwind + tokenlar; eskisini faqat
      shu faylga baribir tegilganda o'zgartir.

### 2. Nomlash
- [ ] Komponentlar `PascalCase`, hook'lar `useX`, boolean'lar `is/has/can` bilan.
- [ ] Nom nima qilishini aytadi (`data`, `temp`, `handle2` emas).
- [ ] Fayl nomi ichidagi asosiy eksportga mos.

### 3. Tozalik
- [ ] `console.log` production kodda yo'q (xato uchun `console.error` / Sentry). Debug loglar `import.meta.env.DEV`
      bilan o'ralgan bo'lishi mumkin.
- [ ] Ishlatilmaydigan import, o'zgaruvchi, fayl, eksport yo'q (`tsc --noUnusedLocals`).
- [ ] Izohga olingan eski kod bloklari yo'q (git tarixida bor).
- [ ] O'chirilgan funksiyalar (IELTS/CEFR mock, group rooms, speaking club) qoldiqlari yo'q.

### 4. TypeScript
- [ ] `any` yo'q; noma'lum ma'lumot `unknown` + tekshiruv bilan.
- [ ] API javoblari `src/types/` da tiplangan; backend bilan mos.
- [ ] `!` (non-null assertion) faqat haqiqatan kafolatlangan joyda.
- [ ] `as` cast tip xatosini yashirish uchun emas.
- [ ] Union holatlar (`'idle' | 'searching' | 'matched'`) boolean'lar to'plami o'rniga.

### 5. Error handling
- [ ] Har `async` chaqiruvda xato ushlanadi va foydalanuvchiga tushunarli holat ko'rsatiladi (ui-ux-review).
- [ ] Bo'sh `catch {}` faqat ataylab bo'lsa va izoh bilan (masalan haptics — eski klientda yo'q).
- [ ] `ErrorBoundary` render xatolarini ushlaydi va Sentry'ga yuboradi.
- [ ] `useEffect` ichidagi async ishda unmount'dan keyin `setState` yo'q (AbortController yoki flag).
- [ ] Event listener, taymer, socket obunalari cleanup'da olib tashlanadi.

### 6. Testlar
- [ ] Sof mantiq (utils, store, i18n, hisob-kitob) `tests/` da test bilan qoplangan.
- [ ] Bug tuzatilganda, iloji bo'lsa, uni qaytmasligi uchun test qo'shiladi.

## Natija formati
Har topilma: **fayl:qator — muammo — nega muhim (xato xavfi / o'qilish / o'zgartirish qiyinligi) — taklif**.
Faqat kosmetik bo'lgan o'zgarishni funksional tuzatish bilan bitta commit'ga aralashtirma.
