export type Lang = 'en' | 'ps' | 'fa';

export interface LangMeta {
  code: Lang;
  native: string;
  english: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGES: LangMeta[] = [
  { code: 'en', native: 'English', english: 'English', dir: 'ltr' },
  { code: 'ps', native: 'پښتو', english: 'Pashto', dir: 'rtl' },
  { code: 'fa', native: 'دری', english: 'Dari', dir: 'rtl' },
];

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'ps' || value === 'fa';
}

export function dirFor(lang: Lang): 'ltr' | 'rtl' {
  return lang === 'en' ? 'ltr' : 'rtl';
}

export interface Strings {
  appName: string;
  tagline: string;
  newChat: string;
  history: string;
  today: string;
  yesterday: string;
  earlier: string;
  noChats: string;
  noChatsHint: string;
  deleteChat: string;
  chatActions: string;
  emptyTitle: string;
  emptySub: string;
  tryAsking: string;
  suggestions: string[];
  placeholder: string;
  thinking: string;
  send: string;
  copy: string;
  copied: string;
  demo: string;
  demoMode: string;
  liveMode: string;
  demoNotice: string;
  language: string;
  theme: string;
  toLight: string;
  toDark: string;
  install: string;
  installed: string;
  menu: string;
  close: string;
  you: string;
  assistant: string;
  errorGeneric: string;
  errorOffline: string;
  errorRateLimited: string;
  tooLong: string;
  clearAll: string;
  clearConfirm: string;
  cancel: string;
  newChatSubtitle: string;
  messageBakhte: string;
  privateNote: string;
}

export const STRINGS: Record<Lang, Strings> = {
  en: {
    appName: 'Bakhte AI',
    tagline: 'Your AI companion in Pashto, Dari & English',
    newChat: 'New chat',
    history: 'Chat history',
    today: 'Today',
    yesterday: 'Yesterday',
    earlier: 'Earlier',
    noChats: 'No conversations yet',
    noChatsHint: 'Your chats will appear here.',
    deleteChat: 'Delete chat',
    chatActions: 'Chat actions',
    emptyTitle: "Salam, I'm Bakhte AI",
    emptySub: 'Ask me anything in Pashto, Dari or English — I reply in your language.',
    tryAsking: 'Try asking',
    suggestions: [
      'What can you do?',
      'Explain JavaScript promises simply',
      '12 * (7 + 5)',
      'Write a short greeting in Dari',
    ],
    placeholder: 'Message Bakhte AI…',
    thinking: 'Bakhte AI is thinking…',
    send: 'Send',
    copy: 'Copy',
    copied: 'Copied',
    demo: 'Demo',
    demoMode: 'Demo mode',
    liveMode: 'Live AI',
    demoNotice: 'Demo mode: replies are built-in samples. Connect an AI API key to enable live answers.',
    language: 'Language',
    theme: 'Theme',
    toLight: 'Switch to light mode',
    toDark: 'Switch to dark mode',
    install: 'Install app',
    installed: 'Bakhte AI is installed 🎉',
    menu: 'Open menu',
    close: 'Close',
    you: 'You',
    assistant: 'Bakhte AI',
    errorGeneric: 'Something went wrong. Please try again.',
    errorOffline: 'You appear to be offline. Please check your connection and try again.',
    errorRateLimited: 'Too many messages — please wait a moment.',
    tooLong: 'This message is too long. Please shorten it.',
    clearAll: 'Clear all chats',
    clearConfirm: 'Delete all conversations? This cannot be undone.',
    cancel: 'Cancel',
    newChatSubtitle: 'Start a fresh conversation',
    messageBakhte: 'Message',
    privateNote: 'Chats are stored on this device only.',
  },
  ps: {
    appName: 'بختی AI',
    tagline: 'ستاسو AI ملګری په پښتو، دری او انګلیسي کې',
    newChat: 'نوی چټ',
    history: 'د چټ تاریخچه',
    today: 'نن',
    yesterday: 'پرون',
    earlier: 'مخکینې',
    noChats: 'لا هیڅ خبرې نشته',
    noChatsHint: 'ستاسو خبرې به دلته ښکاري.',
    deleteChat: 'چټ حذف کړئ',
    chatActions: 'د چټ کارونه',
    emptyTitle: 'سلام، زه بختی AI یم',
    emptySub: 'په پښتو، دری یا انګلیسي هر څه وپوښتئ — زه په هماغه ژبه ځواب درکوم.',
    tryAsking: 'دا هڅه وکړئ',
    suggestions: [
      'څه کولی شې؟',
      'په ساده ژبه JavaScript promises روښانه کړه',
      '12 * (7 + 5)',
      'په دری یوه لنډه سلام ولیکه',
    ],
    placeholder: 'پیغام بختی AI ته ولیکئ…',
    thinking: 'بختی AI ځواب جوړوي…',
    send: 'لېږل',
    copy: 'کاپي',
    copied: 'کاپي شو',
    demo: 'ډیمو',
    demoMode: 'ډیمو حالت',
    liveMode: 'رښتینی AI',
    demoNotice: 'ډیمو حالت: ځوابونه بېلګې دي. د رښتیني AI لپاره API کیلي وصل کړئ.',
    language: 'ژبه',
    theme: 'حالت',
    toLight: 'روښانه حالت',
    toDark: 'تور حالت',
    install: 'اپلیکیشن نصب کړئ',
    installed: 'بختی AI نصب شو 🎉',
    menu: 'مېنو خلاص کړئ',
    close: 'بندول',
    you: 'تاسو',
    assistant: 'بختی AI',
    errorGeneric: 'یوه ستونزه رامنځته شوه. بیا هڅه وکړئ.',
    errorOffline: 'تاسو آفلاین یاست. اتصال وګورئ او بیا هڅه وکړئ.',
    errorRateLimited: 'ډېر پیغامونه — لږ صبر وکړئ او بیا هڅه وکړئ.',
    tooLong: 'دا پیغام ډېر اوږد دی. لنډ یې کړئ.',
    clearAll: 'ټول چټونه حذف کړئ',
    clearConfirm: 'ټولې خبرې حذف کړو؟ دا بېرته نه راګرځي.',
    cancel: 'لغوه',
    newChatSubtitle: 'نوې خبرې پیل کړئ',
    messageBakhte: 'پیغام',
    privateNote: 'خبرې یوازې ستاسو په وسیله کې خوندي دي.',
  },
  fa: {
    appName: 'بختی AI',
    tagline: 'همراه هوشمند شما به دری، پښتو و انگلیسی',
    newChat: 'چت جدید',
    history: 'تاریخچه چتها',
    today: 'امروز',
    yesterday: 'دیروز',
    earlier: 'پیشتر',
    noChats: 'هنوز گفتگویی ندارید',
    noChatsHint: 'گفتگوهای شما اینجا نمایش داده میشود.',
    deleteChat: 'حذف گفتگو',
    chatActions: 'عملیات گفتگو',
    emptyTitle: 'سلام، من بختی AI هستم',
    emptySub: 'هر چه میخواهید به دری، پښتو یا انگلیسی بپرسید — به همان زبان پاسخ میدهم.',
    tryAsking: 'امتحان کنید',
    suggestions: [
      'چه کار میتوانی بکنی؟',
      'promises در JavaScript را ساده توضیح بده',
      '12 * (7 + 5)',
      'یک سلام کوتاه به پښتو بنویس',
    ],
    placeholder: 'پیام به بختی AI بنویسید…',
    thinking: 'بختی AI در حال نوشتن پاسخ است…',
    send: 'ارسال',
    copy: 'کاپی',
    copied: 'کاپی شد',
    demo: 'دمو',
    demoMode: 'حالت دمو',
    liveMode: 'هوش مصنوعی زنده',
    demoNotice: 'حالت دمو: پاسخها نمونههای آمادهاند. برای پاسخ واقعی کلید API را وصل کنید.',
    language: 'زبان',
    theme: 'حالت',
    toLight: 'حالت روشن',
    toDark: 'حالت تیره',
    install: 'نصب اپلیکیشن',
    installed: 'بختی AI نصب شد 🎉',
    menu: 'باز کردن منو',
    close: 'بستن',
    you: 'شما',
    assistant: 'بختی AI',
    errorGeneric: 'مشکلی پیش آمد. دوباره کوشش کنید.',
    errorOffline: 'به نظر میرسد آفلاین هستید. اتصال را بررسی کنید.',
    errorRateLimited: 'پیامهای زیاد — لطفاً کمی صبر کنید.',
    tooLong: 'این پیام بسیار طولانی است. آن را کوتاه کنید.',
    clearAll: 'حذف همه گفتگوها',
    clearConfirm: 'همه گفتگوها حذف شوند؟ این کار برگشتپذیر نیست.',
    cancel: 'لغو',
    newChatSubtitle: 'یک گفتگوی تازه شروع کنید',
    messageBakhte: 'پیام',
    privateNote: 'گفتگوها فقط در همین دستگاه ذخیره میشوند.',
  },
};

export function makeT(strings: Strings) {
  return (key: keyof Strings): string => String(strings[key]);
}
