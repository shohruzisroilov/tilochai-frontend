// ─── i18n translations ──────────────────────────────────────────────────────
//
// Ilova ingliz tilida. Foydalanuvchilarning ko'pi ingliz tilini endi
// o'rganyapti, shuning uchun matnlar uchta qoidaga bo'ysunadi:
//
//   1. Qisqa. Bir jumla — bir fikr. Ikki qatordan uzun matn o'qilmaydi.
//   2. Oddiy. A2 darajadagi so'zlar; idioma va marketing tili yo'q.
//   3. Aniq. Har bir ekran nima berishini aytadi: "10 daqiqa bepul",
//      "band ball", "sherik topamiz" — mavhum va'da emas.
//
// Ilovaning ishi — ingliz tilida gapirish mashqi, matnlar shundan chetga chiqmasligi kerak:
//   • jonli sherik bilan 1-ga-1 suhbat
//   • suhbat ichidagi IELTS Speaking savol kartalari
// IELTS/CEFR mock olib tashlangan (docs/qarorlar.md): uni va'da qiluvchi matn yozmang.

import { UZ } from './uz';

export const SUPPORTED_LANGS = ['en', 'uz'] as const;
export const DEFAULT_LANG = 'en';

export const TRANSLATIONS: Record<string, Record<string, string>> = {
  en: {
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
    'common.goBack': 'Go Back',
    'common.goHome': 'Go Home',
    'common.tryAgain': 'Try Again',
    'common.skip': 'Skip',

    // onboarding (welcome)
    'ob.welcome.sub': 'Pick your level. Get 15 free minutes every day.',
    'ob.start': 'Start Practicing',
    'ob.saving': 'Saving…',
    'ob.error': 'Could not save. Try again.',
    'ob.chooseLevel': 'What is your English level?',
    'ob.level1.sub': 'Basic words & easy phrases',
    'ob.level2.sub': 'Simple daily English',
    'ob.level3.sub': 'Everyday conversations',
    'ob.level4.sub': 'Fluent conversations',
    'ob.level5.sub': 'Advanced English',
    'ob.level6.sub': 'Mastery level',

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
    'lb.emptyActive': 'No talks yet — be the first!',
    'lb.emptyRated': 'Not enough ratings yet.',
    'lb.you': 'You',

    // settings
    'settings.title': 'Settings',
    'settings.levelTitle': 'English Level',
    'settings.levelSub': 'Match with partners at your level',
    'settings.genderTitle': 'Gender',
    'settings.genderSub': 'Girls can choose to talk only with girls.',
    'settings.genderNotSet': 'Not set',
    'settings.notifNone': 'All off',
    'gender.female': 'Female',
    'gender.male': 'Male',
    'gender.notSay': 'Prefer not to say',
    'settings.notifTitle': 'Notifications',
    'settings.notifSub': 'Choose what the bot can send you',
    'settings.notifReminders': 'Reminders',
    'settings.notifRemindersSub': 'Weekly summary and reminders to come back',
    'settings.notifAllOn': 'On',
    'settings.soundTitle': 'Sound Effects',
    'settings.soundEnabled': 'On',
    'settings.micTitle': 'Microphone test',
    'settings.soundDisabled': 'Off (silent mode)',
    'settings.langTitle': 'App language',
    'settings.langSub': 'Auto: Uzbek for A1–A2, English from B1',
    'settings.langAuto': 'Auto',

    // home
    'home.getPremium': 'Get Premium',

    // header
    'hh.tapToChange': 'Tap to change',

    // matching
    'match.noneTitle': 'Everyone is busy now',
    'match.noneDesc': 'Everyone is in a call. Try again in a few minutes. Most people practice in the evening.',
    'match.pref.womenOnly': 'Girls only',

    // report / block
    'rep.link': 'Report or block',
    'rep.title': 'Report {name}',
    'rep.desc': 'They will not be matched with you again.',
    'rep.reason.inappropriate': 'Bad behavior',
    'rep.reason.harassment': 'Abuse or harassment',
    'rep.reason.spam': 'Spam or ads',
    'rep.reason.fake': 'Fake user',
    'rep.reason.other': 'Something else',
    'rep.blockOnly': 'Just block',
    'rep.cancel': 'Cancel',
    'rep.doneReport': 'Reported. You will not match again.',
    'rep.doneBlock': 'Blocked. You will not match again.',

    // profile
    'profile.partners': 'Partners',
    'profile.timeTalked': 'Practice time',
    'profile.ratingsModalTitle': 'Partner Ratings',
    'profile.noRatingsYet': 'No ratings from partners yet.',
    'profile.support': 'Support',
    'profile.supportSub': 'Questions or help? Message us',

    // match limits
    'call.waiting': 'Waiting…',
    'call.timeoutTitle': 'Could not connect',
    'call.timeoutDesc': 'Partner did not connect. Please try again.',
    'call.reconnecting': 'Reconnecting audio…',
    'call.err.generic': 'We could not connect the call. Please try again.',
    'call.err.webrtc': 'This browser cannot make voice calls. Please use the Telegram app.',
    'call.err.permission': 'Microphone access denied. Allow it in your browser settings.',

    'mic.modalTitle': 'Microphone access required',
    'mic.grantedTitle': 'Microphone connected!',
    'mic.grantedDesc': 'Your microphone is on. You can start speaking now.',
    'mic.modalDesc': 'Please turn on your microphone in settings to speak with your partner.',
    'mic.denied': 'Please turn on your microphone in settings to speak with your partner.',
    'mic.notFound': 'No microphone found. Please connect a mic and try again.',
    'mic.busy': 'Your mic is used by another app. Close it and try again.',
    'mic.unsupported': 'Voice calls work on mobile. Open Tiloch on your phone.',
    'mic.instructionsTitle': 'Permission instructions:',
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
    'sq.partnerPicked': 'Partner picked a new question · Tap to view',
    'sq.savedEmpty': 'No saved questions yet. Tap the star on a question to save it.',

'co.title': 'Chat',
    'co.empty': 'No messages yet.',
    'co.placeholder': 'Message…',

    'es.title': 'End call?',
    'es.desc': 'You can rate your partner next.',
    'es.end': 'End Call',
    'es.ending': 'Ending…',
    'es.keep': 'Keep Talking',

    'se.partnerLeft': 'Partner left',
    'se.complete': 'Talk finished',
    'se.partnerLeftDesc': '{name} left the call.',
    'se.greatConv': 'Nice work. You spoke with {name}.',
    'se.partner': 'Partner',
    'se.duration': 'Duration',
    'se.rate': 'How was your partner?',
    'se.submit': 'Send',
    'se.submitting': 'Submitting…',
    'se.skip': 'Skip',
    'se.thanks': 'Thank you',
    'se.findAnother': 'Find another partner',

// invite modal
    'im.title': 'Invite Friends',
    'im.subtitle': 'You and your friend both get +15 bonus minutes.',
    'im.invited': 'Invited',
    'im.daysEarned': 'Bonus minutes',
    'im.share': 'Invite a friend (+15 min)',
    'im.copy': 'Copy',
    'im.copied': 'Copied',
    'im.shareText': 'Practice speaking English 1-on-1 with real people on Tiloch, right inside Telegram. Join with my link and get +15 bonus minutes: ',
    'im.error': 'Could not load link. Try again.',

'conn.disconnected': 'Connection lost — reconnecting…',
    'auth.error': 'Sign-in error. Check your internet and try again.',
    // A suspension is a dead end by design, so the message has to end somewhere:
    // it says what happened and gives one place to go. Without it a banned user
    // sees a generic sign-in failure and retries forever.
    'auth.expired': 'This app session is too old. Close the app and open it again — everything will be where you left it.',
    'auth.banned': 'This account is suspended. If you think this is a mistake, write to @Shohruz_Isroilov.',
    'auth.notInTelegram': 'Tiloch runs inside Telegram. Open @tilochaibot to start speaking.',

'profile.inviteSub': 'Get +15 bonus minutes for each friend',
    'profile.settingsSub': 'Level, gender, language and notifications',

    // ─── Session end ────────────────────────────────────────────────────────

    // ─── Waiting for a partner ──────────────────────────────────────────────

    // ─── Premium comparison table ───────────────────────────────────────────

    // ─── Channel gate ───────────────────────────────────────────────────────
    // Says what happened and what to do, in the interface's voice — no apology.
  },
  uz: UZ,
};
