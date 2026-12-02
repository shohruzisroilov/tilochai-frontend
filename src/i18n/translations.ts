// ─── Interfeys matnlari (faqat ingliz tilida) ───────────────────────────────
//
// Ilova hamma uchun inglizcha (egasi qarori, 2026-12-01). Foydalanuvchilarning ko'pi
// ingliz tilini endi o'rganyapti, shuning uchun har bir matn:
//
//   1. Qisqa. Bir jumla — bir fikr. Ikki qatordan uzun matn o'qilmaydi.
//   2. Oddiy. A1–A2 so'zlar, hozirgi zamon; idioma va murakkab grammatika yo'q.
//      Boshlang'ich o'quvchi hamma so'zni bilmasa ham, nima qilish kerakligini tushunsin.
//   3. Odam haqida, funksiya haqida emas. Auditoriya gapirishdan qo'rqadi: matn qo'rquvni
//      kamaytiradi ("Mistakes are OK"), kichik yutuqni nishonlaydi ("Great job!"), odamlar
//      bilan bog'liqlikni eslatadi ("Real people, not bots") va keyingi qadamni aytadi.
//   4. Haqiqat. Raqamlar (15 daqiqa, +15 daqiqa, narx) aniq; bo'lmagan narsani va'da qilmang.
//
// Ilovaning ishi — ingliz tilida gapirish mashqi: jonli sherik bilan 1-ga-1 suhbat va
// suhbat ichidagi IELTS Speaking savol kartalari. AI suhbatdosh va IELTS/CEFR mock olib
// tashlangan (docs/qarorlar.md): ularni va'da qiluvchi matn yozmang.
//
// Bir joyda ishlatiladigan matn komponentda to'g'ridan-to'g'ri yoziladi; bu yerda faqat
// bir nechta joyda takrorlanadiganlar (useT orqali).

export const TRANSLATIONS: Record<string, string> = {
    'level.1': 'A1',
    'level.2': 'A2',
    'level.3': 'B1',
    'level.4': 'B2',
    'level.5': 'C1',
    'level.6': 'C2',
    'levelName.1': 'Beginner',
    'levelName.2': 'Elementary',
    'levelName.3': 'Intermediate',
    'levelName.4': 'Upper-Intermediate',
    'levelName.5': 'Advanced',
    'levelName.6': 'Proficient',
    'common.anonymous': 'Anonymous',
    'common.yourPartner': 'your partner',
    'common.goBack': 'Back',
    'common.goHome': 'Go home',
    'common.tryAgain': 'Try again',

    // onboarding
    'ob.saving': 'Saving…',
    'ob.error': 'Could not save. Try again.',
    'ob.chooseLevel': 'What is your English level?',
    'ob.level1.sub': 'I know basic words (just starting)',
    'ob.level2.sub': 'I can say short, simple sentences',
    'ob.level3.sub': 'I can talk about my daily life',
    'ob.level4.sub': 'I can share ideas on many topics',
    'ob.level5.sub': 'I speak smoothly and clearly',
    'ob.level6.sub': 'I speak almost like a native',

    // bottom navigation
    'nav.invite': 'Invite',
    'nav.profile': 'Profile',

    // leaderboard
    'lb.mostActive': 'Most active',
    'lb.topRated': 'Top rated',
    'lb.emptyActive': 'No talks yet today. Start one call to take #1!',
    'lb.emptyRated': 'No ratings yet — finish a call to appear here.',
    'lb.you': 'You',

    // settings
    'settings.title': 'Settings',
    'settings.levelTitle': 'English level',
    'settings.levelSub': 'We connect you with partners near your level.',
    'settings.genderTitle': 'Gender',
    'settings.genderSub': 'Shown on your profile. VIP users can filter by gender.',
    'settings.genderNotSet': 'Not set',
    'gender.female': 'Female',
    'gender.male': 'Male',
    'gender.notSay': 'Prefer not to say',
    'settings.notifTitle': 'Notifications',
    'settings.notifSub': 'What can the bot send you?',
    'settings.notifReminders': 'Reminders',
    'settings.notifRemindersSub': 'Daily speaking tips and weekly progress',
    'settings.soundTitle': 'Sound effects',
    'settings.micTitle': 'Microphone test',

    // home
    'home.getPremium': 'Get Premium',
    'home.heroEyebrow': 'Live 1-on-1 voice call',
    'home.heroTitle': 'Speak English with a real person',
    'home.onlineCount': '{count} online',
    'home.dailyQuota': 'Free time today',
    'home.minutesLeft': '{left}m / {total}m left',

    // header
    'hh.tapToChange': 'Tap to change',

    // matching
    'match.noneTitle': 'Everyone is in a call right now',
    'match.noneDesc': 'No free partners right this second. Try again soon — evenings are busiest!',

    // report / block
    'rep.link': 'Report or block',
    'rep.title': 'Report {name}',
    'rep.cancel': 'Cancel',
    'rep.doneReport': 'Thanks for telling us. You will not meet them again.',

    // profile
    'profile.ratingsModalTitle': 'Partner ratings',
    'profile.noRatingsYet': 'No ratings yet — finish a call to see feedback here.',

    // match limits
    'call.waiting': 'Waiting for partner…',
    'call.timeoutTitle': 'Could not connect',
    'call.timeoutDesc': 'Your partner could not join. Let’s find someone else right away.',
    'call.reconnecting': 'Reconnecting audio…',
    'call.err.generic': 'The call did not connect. Please try again.',
    'call.err.webrtc': 'This browser cannot make voice calls. Please open Tiloch inside Telegram.',
    'call.err.permission': 'Tiloch needs your microphone to talk. Turn it on in settings.',

    'mic.modalTitle': 'Turn on your microphone',
    'mic.grantedTitle': 'Microphone ready!',
    'mic.grantedDesc': 'You are ready to start speaking.',
    'mic.modalDesc': 'Your speaking partner needs to hear you. Allow microphone access in settings.',
    'mic.denied': 'Your speaking partner needs to hear you. Allow microphone access in settings.',
    'mic.notFound': 'No microphone found. Connect one and try again.',
    'mic.busy': 'Another app is using your microphone. Close it and try again.',
    'mic.unsupported': 'Voice calls work best on your phone inside the Telegram app.',
    'mic.checking': 'Checking…',
    'call.err.network': 'Connection problem. Check your internet and try again.',

    'cc.mute': 'Mute',
    'cc.unmute': 'Unmute',
    'cc.camera': 'Camera',
    'cc.stop': 'Stop',
    'cc.end': 'End',
    'cc.chat': 'Chat',

    'sq.youShouldSay': 'Ideas to talk about:',
    'sq.prepTime': 'Prep time',
    'sq.start': '▶ Start',
    'sq.resume': '▶ Resume',
    'sq.pause': '⏸ Pause',
    'sq.noResults': 'No topics found',
    'sq.partnerPicked': 'Your partner picked a question! Tap to see it.',
    'sq.savedEmpty': 'No saved questions yet. Tap the bookmark icon on any question to save it.',

    'co.title': 'Chat',
    'co.empty': 'No messages yet. Say "Hi!" to break the ice!',

    'es.title': 'End this call?',
    'es.desc': 'Every minute of speaking builds your confidence.',
    'es.end': 'End call',
    'es.ending': 'Ending…',
    'es.keep': 'Keep talking',

    'se.partnerLeft': 'Partner left',
    'se.partnerLeftDesc': '{name} left the call.',
    'se.partner': 'Partner',
    'se.duration': 'Duration',
    'se.submitting': 'Submitting…',
    'se.thanks': 'Thanks!',

    // invite
    'im.subtitle': 'Learning with a friend is way more fun. You both get +15 free minutes!',
    'im.copy': 'Copy',
    'im.copied': 'Copied',
    'im.shareText': 'Hey! I practice speaking English live 1-on-1 with real people right in Telegram. Join with my link and we both get +15 free minutes: ',
    'im.error': 'Could not load link. Try again.',

    'conn.disconnected': 'No connection. Reconnecting…',
    'auth.error': 'Could not sign in. Check your internet and try again.',
    // A suspension is a dead end by design, so the message has to end somewhere:
    // it says what happened and gives one place to go. Without it a banned user
    // sees a generic sign-in failure and retries forever.
    'auth.expired': 'This session is too old. Close the app and open it again.',
    'auth.banned': 'This account is suspended. If you think this is a mistake, write to @Shohruz_Isroilov.',
    'auth.notInTelegram': 'Tiloch works inside Telegram. Open @tilochaibot to start.',
};
