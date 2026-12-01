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
    'common.goHome': 'Go Home',
    'common.tryAgain': 'Try again',
    'common.skip': 'Skip',

    // onboarding (welcome)
    'ob.welcome.sub': 'You know more English than you think. Now let’s speak it.',
    'ob.start': 'Let’s go',
    'ob.saving': 'Saving…',
    'ob.error': 'Could not save. Try again.',
    'ob.chooseLevel': 'What is your English level?',
    'ob.level1.sub': 'I know some words',
    'ob.level2.sub': 'I can say simple things',
    'ob.level3.sub': 'I can talk about my day',
    'ob.level4.sub': 'I can talk about most things',
    'ob.level5.sub': 'I speak easily',
    'ob.level6.sub': 'I speak like a native',

    // bottom navigation
    'nav.invite': 'Invite',
    'nav.profile': 'Profile',

    // leaderboard
    'lb.title': 'Ranking',
    'lb.scopeToday': 'Today',
    'lb.scopeWeekly': 'Week',
    'lb.scopeMonthly': 'Month',
    'lb.mostActive': 'Most Active',
    'lb.topRated': 'Top Rated',
    'lb.emptyActive': 'No one here yet. Be the first!',
    'lb.emptyRated': 'Not enough ratings yet.',
    'lb.you': 'You',

    // settings
    'settings.title': 'Settings',
    'settings.levelTitle': 'English Level',
    'settings.levelSub': 'We find partners close to your level.',
    'settings.genderTitle': 'Gender',
    'settings.genderSub': 'Girls can choose to talk only with girls.',
    'settings.genderNotSet': 'Not set',
    'settings.notifNone': 'All off',
    'gender.female': 'Female',
    'gender.male': 'Male',
    'gender.notSay': 'Prefer not to say',
    'settings.notifTitle': 'Notifications',
    'settings.notifSub': 'What can the bot send you?',
    'settings.notifReminders': 'Reminders',
    'settings.notifRemindersSub': 'Your weekly progress and small reminders',
    'settings.notifAllOn': 'On',
    'settings.soundTitle': 'Sound Effects',
    'settings.soundEnabled': 'On',
    'settings.micTitle': 'Microphone test',
    'settings.soundDisabled': 'Off',

    // home
    'home.getPremium': 'Get Premium',
    'home.heroEyebrow': 'Instant voice match',
    'home.heroTitle': 'Speak English 1-on-1',
    'home.onlineCount': '{count} online',
    'home.dailyQuota': 'Free minutes today',
    'home.minutesLeft': '{left}m / {total}m left',

    // header
    'hh.tapToChange': 'Tap to change',

    // matching
    'match.noneTitle': 'Everyone is talking right now',
    'match.noneDesc': 'Try again in a few minutes. Evenings are the busiest time.',
    'match.pref.womenOnly': 'Girls only',

    // report / block
    'rep.link': 'Report or block',
    'rep.title': 'Report {name}',
    'rep.desc': 'You will not meet them again.',
    'rep.reason.inappropriate': 'Bad behavior',
    'rep.reason.harassment': 'Abuse or harassment',
    'rep.reason.spam': 'Spam or ads',
    'rep.reason.fake': 'Fake user',
    'rep.reason.other': 'Something else',
    'rep.blockOnly': 'Just block',
    'rep.cancel': 'Cancel',
    'rep.doneReport': 'Thanks for telling us. You will not meet them again.',
    'rep.doneBlock': 'Blocked. You will not meet them again.',

    // profile
    'profile.partners': 'Partners',
    'profile.timeTalked': 'Practice time',
    'profile.ratingsModalTitle': 'Partner Ratings',
    'profile.noRatingsYet': 'No ratings yet. They come after your talks.',
    'profile.support': 'Support',
    'profile.supportSub': 'Need help? Write to us.',

    // match limits
    'call.waiting': 'Waiting…',
    'call.timeoutTitle': 'Could not connect',
    'call.timeoutDesc': 'Your partner could not join. Let’s find someone else.',
    'call.reconnecting': 'Reconnecting audio…',
    'call.err.generic': 'The call did not connect. Please try again.',
    'call.err.webrtc': 'This browser cannot make voice calls. Please use the Telegram app.',
    'call.err.permission': 'Tiloch needs your microphone. Allow it in settings.',

    'mic.modalTitle': 'Turn on your microphone',
    'mic.grantedTitle': 'Microphone connected!',
    'mic.grantedDesc': 'You are ready to speak.',
    'mic.modalDesc': 'Your partner needs to hear you. Turn on the microphone in settings.',
    'mic.denied': 'Your partner needs to hear you. Turn on the microphone in settings.',
    'mic.notFound': 'No microphone found. Connect one and try again.',
    'mic.busy': 'Another app is using your microphone. Close it and try again.',
    'mic.unsupported': 'Voice calls work on mobile. Open Tiloch on your phone.',
    'mic.instructionsTitle': 'How to turn it on:',
    'mic.step1': 'Open Telegram Settings ⚙️ → Privacy and Security.',
    'mic.step2': 'Tap Microphone and allow access.',
    'mic.tryAgain': 'Try again',
    'mic.close': 'Close',
    'mic.checking': 'Checking…',
    'call.err.network': 'Connection problem. Check your network and try again.',

    'cc.mute': 'Mute',
    'cc.unmute': 'Unmute',
    'cc.camera': 'Camera',
    'cc.stop': 'Stop',
    'cc.end': 'End',
    'cc.chat': 'Chat',

    'sq.part': 'Part {n}',
    'sq.youShouldSay': 'You should say:',
    'sq.prepTime': 'Prep time',
    'sq.start': '▶ Start',
    'sq.resume': '▶ Resume',
    'sq.pause': '⏸ Pause',
    'sq.parts': 'Parts',
    'sq.topics': 'Topics',
    'sq.questionCount': '{n} questions',
    'sq.cueCardLabel': 'Cue card',
    'sq.search': 'Search topics…',
    'sq.noResults': 'No topics found',
    'sq.saved': 'Saved',
    'sq.partnerPicked': 'Your partner picked a new question. Tap to see it.',
    'sq.savedEmpty': 'No saved questions yet. Tap ☆ to save one.',

'co.title': 'Chat',
    'co.empty': 'No messages yet. Say hi!',
    'co.placeholder': 'Message…',

    'es.title': 'End call?',
    'es.desc': 'Every minute of speaking counts.',
    'es.end': 'End call',
    'es.ending': 'Ending…',
    'es.keep': 'Keep talking',

    'se.partnerLeft': 'Partner left',
    'se.complete': 'Well done!',
    'se.partnerLeftDesc': '{name} left the call.',
    'se.greatConv': 'You just spoke English with {name}. Great job!',
    'se.partner': 'Partner',
    'se.duration': 'Duration',
    'se.rate': 'How was your partner?',
    'se.submit': 'Send',
    'se.submitting': 'Submitting…',
    'se.skip': 'Skip',
    'se.thanks': 'Thanks!',
    'se.findAnother': 'Talk to someone new',

// invite modal
    'im.title': 'Practice with friends',
    'im.subtitle': 'It is easier with a friend. You both get +15 minutes.',
    'im.invited': 'Invited',
    'im.daysEarned': 'Bonus minutes',
    'im.share': 'Invite a friend (+15 min)',
    'im.copy': 'Copy',
    'im.copied': 'Copied',
    'im.shareText': 'I practice speaking English with real people on Tiloch, right in Telegram. Join with my link and we both get +15 free minutes: ',
    'im.error': 'Could not load link. Try again.',

    'conn.disconnected': 'No connection. Reconnecting…',
    'auth.error': 'Could not sign in. Check your internet and try again.',
    // A suspension is a dead end by design, so the message has to end somewhere:
    // it says what happened and gives one place to go. Without it a banned user
    // sees a generic sign-in failure and retries forever.
    'auth.expired': 'This session is too old. Close the app and open it again.',
    'auth.banned': 'This account is suspended. If you think this is a mistake, write to @Shohruz_Isroilov.',
    'auth.notInTelegram': 'Tiloch works inside Telegram. Open @tilochaibot to start.',

    'profile.inviteSub': '+15 minutes for you and each friend',
    'profile.settingsSub': 'Notifications, sounds and microphone',
};
