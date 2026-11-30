/**
 * Serverdan va koddan keladigan qisqa xabarlarning (toast, xato) o'zbekchasi.
 *
 * Backend xabarlarni inglizcha qaytaradi va foydalanuvchi tilini bilmaydi. Ularni serverda
 * tarjima qilish o'rniga ko'rsatish joyida (Toast, AI xatosi) shu lug'at bilan almashtiramiz.
 * Lug'atda yo'q xabar o'zgarmay chiqadi. Kalit — aniq inglizcha matn.
 */
const EXACT: Record<string, string> = {
  // Do'stlar va qo'ng'iroqlar
  'Friend is offline right now': "Do'stingiz hozir oflayn",
  'Friend is offline right now. Send a message instead!': "Do'stingiz hozir oflayn. Unga xabar yozing!",
  'Partner is offline right now': 'Sherik hozir oflayn',
  'Partner is no longer available': "Sherik endi mavjud emas",
  'Partner not available': 'Sherik mavjud emas',
  'Partner not found': 'Sherik topilmadi',
  'Could not send request': "So'rovni yuborib bo'lmadi",
  'Could not send friend request': "Do'stlik so'rovini yuborib bo'lmadi",
  'Could not add friend': "Do'st qo'shib bo'lmadi",
  'Could not update request': "So'rovni yangilab bo'lmadi",
  'Friend request sent!': "Do'stlik so'rovi yuborildi!",
  'friend added!': "Do'st qo'shildi!",
  'Friend added!': "Do'st qo'shildi!",
  'Added to Friends!': "Do'stlarga qo'shildi!",
  'Removed from Friends': "Do'stlardan o'chirildi",
  'Could not remove friend': "Do'stni o'chirib bo'lmadi",
  'User unblocked': 'Blokdan chiqarildi',
  'Could not unblock user': "Blokdan chiqarib bo'lmadi",
  'Message failed to send': "Xabar yuborilmadi",
  'Message cannot be empty': "Xabar bo'sh bo'lmasligi kerak",
  'Cannot add yourself': "O'zingizni qo'sha olmaysiz",
  'Cannot call yourself': "O'zingizga qo'ng'iroq qila olmaysiz",
  'Cannot connect with this user': "Bu foydalanuvchi bilan bog'lanib bo'lmaydi",
  'Cannot message this user': "Bu foydalanuvchiga yozib bo'lmaydi",
  'Cannot invite this user': "Bu foydalanuvchini taklif qilib bo'lmaydi",
  'Not speaking friends yet': "Hali do'st emassiz",
  'Friend request not found': "Do'stlik so'rovi topilmadi",
  'Session not found': 'Suhbat topilmadi',
  'Could not save topic. Please try again.': "Mavzuni saqlab bo'lmadi. Qayta urinib ko'ring.",
  // AI suhbatdosh va limit
  'Daily free limit reached': 'Bugungi bepul limit tugadi',
  'Daily free practice limit reached. Upgrade to Premium for unlimited talking.': "Bugungi bepul mashq vaqti tugadi. Cheksiz suhbat uchun Premium oling.",
  'Saved to vocabulary bank': "Lug'atga saqlandi",
  'Deleted from vocabulary bank': "Lug'atdan o'chirildi",
  'Failed to save to vocabulary bank': "Lug'atga saqlab bo'lmadi",
  'Something went wrong.': 'Nimadir xato ketdi.',
  'Suhbatdosh AI is currently unavailable. Please try again shortly.': "AI suhbatdosh hozir ishlamayapti. Birozdan so'ng qayta urinib ko'ring.",
};

const PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/^You used your (\d+) AI minutes for today\. Talking with real partners is still unlimited\.$/, (m) => `Bugungi ${m[1]} daqiqalik AI vaqtingiz tugadi. Jonli sheriklar bilan suhbat cheksiz.`],
  [/^(.+) is busy right now$/, (m) => `${m[1] === 'Your friend' ? "Do'stingiz" : m[1]} hozir band`],
];

export function localizeMessage(msg: string, lang: string): string {
  if (lang !== 'uz' || !msg) return msg;
  const exact = EXACT[msg.trim()];
  if (exact) return exact;
  for (const [re, fn] of PATTERNS) {
    const m = msg.trim().match(re);
    if (m) return fn(m);
  }
  return msg;
}
