// Offline demo responses for Bakhte AI (used until a real AI key is connected).
// Written in English, Pashto and Dari with simple intent detection.

const INTENT_PATTERNS = [
  { intent: 'greeting', re: /\b(hello|hi|hey|salam|ciao)\b|سلام|ستړی مه شې|ښه ورځ|درود|چطوری|خوبی/i },
  { intent: 'identity', re: /\b(who are you|your name|what are you|about you|bakhte)\b|چې ته? |ته څوک یې|څوک یې|نام تو|نامت|کی هستی|اسمت|تو کی هستی/i },
  { intent: 'help', re: /\b(help|what can you do|features|capabilities|how do i|guide)\b|مرسته|کمک|چه کار|چه میتوانی|څه کولی شې|راهنما/i },
  { intent: 'code', re: /\b(code|javascript|python|react|css|html|sql|bug|error|function|api|program)\b|کد|برنامه|کوډ|پروګرام|خطا|функ/i },
  { intent: 'language', re: /\b(pashto|dari|farsi|persian|afghan|language|translate|translation)\b|پښتو|پښتون|دری|فارسی|افغان|ژباړه|ترجمه|زبان/i },
  { intent: 'health', re: /\b(health|doctor|sick|fever|pain|medicine)\b|روغتیا|بیمار|تبه|درد|دوا|داکتر|بیماری|تب/i },
  { intent: 'study', re: /\b(study|learn|school|homework|math|exam|essay|school)\b|زده|مطالعه|درس|مدرسه|امتحان|ریاضی|مکتب|خانې|آموزش/i },
  { intent: 'meal', re: /\b(recipe|food|cook|dinner|lunch|breakfast|tea)\b|غذا|پخلی|چای|ناهار|شام|سحر|خوراک|آشپزی/i },
];

// --- Safe arithmetic evaluator (no eval / Function) -------------------------
function tokenize(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) num += expr[i++];
      const val = Number.parseFloat(num);
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if ('+-*/%^()'.includes(ch)) {
      tokens.push({ type: ch === '(' || ch === ')' ? 'paren' : 'op', value: ch });
      i += 1;
      continue;
    }
    return null;
  }
  return tokens;
}

function evaluateArithmetic(tokens) {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseExpression() {
    let left = parseTerm();
    while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = next().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }
  function parseTerm() {
    let left = parsePower();
    while (peek() && peek().type === 'op' && ['*', '/', '%'].includes(peek().value)) {
      const op = next().value;
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('div0');
        left /= right;
      } else left %= right;
    }
    return left;
  }
  function parsePower() {
    let base = parseUnary();
    if (peek() && peek().type === 'op' && peek().value === '^') {
      next();
      const exp = parsePower();
      base = base ** exp;
    }
    return base;
  }
  function parseUnary() {
    const t = peek();
    if (t && t.type === 'op' && (t.value === '-' || t.value === '+')) {
      next();
      const val = parseUnary();
      return t.value === '-' ? -val : val;
    }
    return parsePrimary();
  }
  function parsePrimary() {
    const t = next();
    if (!t) throw new Error('unexpected');
    if (t.type === 'num') return t.value;
    if (t.value === '(') {
      const val = parseExpression();
      const close = next();
      if (!close || close.value !== ')') throw new Error('paren');
      return val;
    }
    throw new Error('unexpected');
  }

  const result = parseExpression();
  if (pos !== tokens.length) throw new Error('trailing');
  if (!Number.isFinite(result)) throw new Error('not-finite');
  return result;
}

function tryArithmetic(text) {
  const match = text.match(/[-+]?[\d.]+(?:\s*[-+*/%^()]\s*[-+]?[\d.]+)+/g);
  if (!match) return null;
  const expr = match[match.length - 1].trim();
  if (expr.length > 60 || !/[+\-*/%^]/.test(expr)) return null;
  const tokens = tokenize(expr);
  if (!tokens || !tokens.length) return null;
  try {
    const value = evaluateArithmetic(tokens);
    const rounded = Number.isInteger(value) ? String(value) : String(Number(value.toFixed(6)));
    return { expr: expr.replace(/\s+/g, ' '), value: rounded };
  } catch {
    return null;
  }
}

// --- Language packs ---------------------------------------------------------
const TEXTS = {
  en: {
    greeting:
      "Salam! 👋 I'm **Bakhte AI**, your companion for Pashto, Dari and English.\n\nI'm running in **demo mode** right now, so my replies come from a small local response set — but the full chat, history and languages all work.\n\nAsk me anything, or try:\n- “What can you do?”\n- “Explain JavaScript promises simply”\n- “12 * (7 + 5)”\n- “Write a short greeting in Dari”",
    identity:
      "I'm **Bakhte AI** — a multilingual assistant built for Pashto, Dari and English speakers.\n\nBakhte means “fortune” or “luck”. This MVP gives you:\n- Chat with streaming-style replies\n- Saved chat history and New Chat\n- Dark & light mode\n- A secure backend ready for a real AI model\n\nOnce an AI API key is connected, my answers become live model responses — no code changes needed.",
    help:
      "Here's what I can help with in this MVP:\n\n1. **Chat** — send a message and get a reply in English, Pashto or Dari (with correct right-to-left layout).\n2. **History** — every conversation is saved on your device; open or delete any chat from the sidebar.\n3. **New Chat** — start a fresh conversation with one tap.\n4. **Theme** — switch between dark and light mode.\n5. **Install** — add Bakhte AI to your Android home screen as an app.\n\nI'm currently in **demo mode**. Connect `AI_API_KEY` in the project settings to unlock real AI answers.",
    code:
      "Happy to help with code! 💻\n\nIn demo mode I can't write a full custom solution, but here's a solid approach:\n\n1. Describe the **input** and the **expected output** of your function.\n2. Break the problem into small steps and test each one.\n3. For JavaScript, check whether the issue is async (promises/await), a type mismatch, or a missing `return`.\n4. Read the exact error message — it usually names the file and line.\n\nShare the snippet and the error text, and once a real AI model is connected I'll debug it line by line.",
    language:
      "Bakhte AI supports three languages right now:\n\n- **English** (left-to-right)\n- **Pashto — پښتو** (right-to-left)\n- **Dari — دری** (right-to-left)\n\nSwitch languages from the menu at the top. The whole interface — menus, placeholders and my demo replies — follows your choice, and right-to-left text is aligned automatically.\n\nExample:\n- English: “Good morning, how can I help you today?”\n- Dari: «صبح بخیر، امروز چطور میتوانم کمک کنم؟»\n- Pashto: «سهار مو پخیر، نن څنګه مرسته درسره کولی شم؟»",
    health:
      "I'm not a doctor, so please treat this as general information only 🙏\n\nFor common symptoms:\n- **Rest** and drink plenty of water.\n- **Fever**: monitor your temperature; paracetamol can help if you have no allergy to it.\n- **See a doctor quickly** if you have severe pain, trouble breathing, chest pain, high fever for more than a few days, or symptoms in a child or elderly person.\n\nPlease consult a licensed healthcare professional for diagnosis and medicine.",
    study:
      "Here's a study plan that works well 📚\n\n1. Pick **one small goal** for this session (e.g. “understand chapter 3”).\n2. Study for **25 minutes**, then take a 5-minute break.\n3. Write a **short summary in your own words** — this is the fastest way to remember.\n4. Do 3–5 practice questions without looking at the notes.\n5. Review the summary the next day.\n\nTell me the subject and I'll tailor it further once a live AI model is connected.",
    meal:
      "A quick and comforting idea 🍲\n\n**Simple tea (chai)**: boil water, add black tea, cardamom and a little sugar; serve with milk if you like.\n\n**Quick rice (kabuli-style)**: fry onions, add carrots and raisins, cook rice with salt and oil, then layer everything and steam for 10 minutes.\n\nFor a proper recipe with exact measurements in Pashto, Dari or English, connect a live AI model — in demo mode I keep answers short.",
    mathIntro: 'Easy one — here is the result:',
    mathError: "I couldn't evaluate that expression. Try something simple like `12 * (7 + 5)`.",
    fallback: (snippet) =>
      `Thanks for your message — you wrote:\n\n> ${snippet}\n\nI'm in **demo mode** right now, so I can't give a full custom answer yet. Here's what I *can* do immediately:\n\n- Answer in English, Pashto or Dari\n- Remember this conversation in your chat history\n- Start a **New Chat** any time\n- Do arithmetic like \`12 * (7 + 5)\`\n\nConnect an AI API key in the server settings (Settings → Environment variables → \`AI_API_KEY\`) and this exact chat starts returning real AI answers.`,
    demoNote: 'Demo mode reply',
  },
  ps: {
    greeting:
      'سلام! 👋 زه **بختی AI** یم — ستاسو ملګری په پښتو، دری او انګلیسي کې.\n\nاوس مهال زه په **ډیمو حالت** کې یم، نو ځوابونه مې له یوې کوچنۍ ځایي ټولګې څخه راځي — خو ټولې بڼې (چټ، تاریخچه، ژبې، تور/روښانه حالت) کار کوي.\n\nهر څه وپوښتئ، یا دا هڅه وکړئ:\n- «څه کولی شې؟»\n- «مرسته غواړم»\n- «12 * (7 + 5)»\n- «په پښتو یوه لنډه پېژندنه ولیکه»',
    identity:
      'زه **بختی AI** یم — یو څو ژبیز مرستیال چې د پښتو، دری او انګلیسي ژبو لپاره جوړ شوی.\n\n«بختی» د نیکبختۍ او بخت معنی لري. دا لومړی نسخه (MVP) درکوي:\n- چټ له پښتو/دری/انګلیسي ملاتړ سره\n- د چټ خوندي تاریخچه او «نوی چټ»\n- تور او روښانه حالت\n- ډاډمن بیک اینډ چې د رښتیني AI لپاره چمتو دی\n\nکله چې AI API وصل شي، ځوابونه به رښتیني وي — پرته له دې چې کوډ بدل شي.',
    help:
      'په دې لومړۍ نسخه کې زه څه کولی شم:\n\n۱. **چټ** — په پښتو، دری یا انګلیسي کې پیغام واستوئ او ځواب ترلاسه کړئ (له سم RTL ترتیب سره).\n۲. **تاریخچه** — هر چټ ستاسو په وسیله کې خوندي کیږي؛ له څنډې څخه یې خلاص یا حذف کړئ.\n۳. **نوی چټ** — په یو ټچ نوی خبرې پیل کړئ.\n۴. **حالت** — تور او روښانه حالت بدل کړئ.\n۵. **نصب** — بختی AI په خپل Android کور سکرین کې د اپلیکیشن په توګه اضافه کړئ.\n\nاوس زه په **ډیمو حالت** کې یم. د رښتیني ځوابونو لپاره `AI_API_KEY` وصل کړئ.',
    code:
      'په کوډ کې مرسته خوشحاله کوم! 💻\n\nپه ډیمو حالت کې د بشپړ حل ولیکم نشم، خو دا لار ښه ده:\n\n۱. د فنکشن **انپټ** او هغه **پایله** چې غواړئ، ولیکئ.\n۲. مسئله په کوچنیو ګامونو ووېشئ او هر ګام یې وآزمویئ.\n۳. په JavaScript کې وګورئ چې ستونزه async ده، د ډول توپیر دی، که `return` ورک شوی.\n۴. د خطا دقیقه پیغام ولولئ — معمولاً فایل او کرښه ښیي.\n\nکوډ او د خطا متن راولېږئ؛ چې رښتینی AI وصل شي، کرښه په کرښه یې سموم.',
    language:
      'بختی AI اوس درې ژبې ملاتړ کوي:\n\n- **پښتو** (ښي څخه کیڼ)\n- **دری** (ښي څخه کیڼ)\n- **انګلیسي** (کیڼ څخه ښي)\n\nژبه د پورتنۍ مېنو څخه بدله کړئ. ټول انټرفېس او ځوابونه ستاسو له انتخاب سره سم بدلیږي، او RTL متن په اتوماتیک ډول سم کیږي.\n\nبېلګه:\n- پښتو: «سهار مو پخیر، نن څنګه مرسته درسره کولی شم؟»\n- دری: «صبح بخیر، امروز چطور میتوانم کمک کنم؟»\n- انګلیسي: “Good morning, how can I help you today?”',
    health:
      'زه ډاکټر نه یم، نو دا یوازې عمومي معلومات دي 🙏\n\nد عامو نښو لپاره:\n- **آرام وکړئ** او ډېرې اوبه وڅښئ.\n- **تبه**: تودوخه مو وګورئ؛ که الرژي نه لرئ، پاراسیټامول مرسته کولی شي.\n- **ژر ډاکټر ته ورشئ** که سخت درد، د ساه اخیستو ستونزه، د سینې درد، څو ورځې لوړه تبه، یا په ماشوم/بوډا کې نښې وي.\n\nد تشخیص او دوا لپاره له جواز لرونکي ډاکټر سره مشوره وکړئ.',
    study:
      'دا د زده کړې ښه پلان دی 📚\n\n۱. دې ناستې لپاره **یو کوچنی هدف** وټاکئ.\n۲. **۲۵ دقیقې** زده کړه، بیا ۵ دقیقې آرام.\n۳. **لنډ خلاصه په خپلو کلمو** ولیکئ — دا تر ټولو ژر د یادولو لار ده.\n۴. ۳–۵ پوښتنې پرته له کتاب څخه حل کړئ.\n۵. بلې ورځې خلاصه بیا وګورئ.\n\nمضمون راته ووایاست؛ چې AI وصل شي، نور هم یې تنظیموم.',
    meal:
      'یو ژر او خوندور وړاندیز 🍲\n\n**ساده چای**: اوبه وېشئ، تور چای، هل او لږ بوره ور واچوئ؛ که خوښه وي شیدې ور زیاتې کړئ.\n\n**ژر شولې (کابلي ډول)**: پیاز سره کړئ، ګازرې او ممې ور زیاتې کړئ، وریجې له مالګې او غوړ سره پخې کړئ، بیا یې پرتونه کړئ او ۱۰ دقیقې بخار ورکړئ.\n\nد اندازې سره بشپړ ترکیب لپاره رښتینی AI وصل کړئ.',
    mathIntro: 'آسانه ده — دا پایله ده:',
    mathError: 'دا عبارت مې ونه شو ارزولی. ساده یې وآزمویئ لکه `12 * (7 + 5)`.',
    fallback: (snippet) =>
      `ستاسو پیغام ترلاسه شو — تاسو ولیکل:\n\n> ${snippet}\n\nزه اوس په **ډیمو حالت** کې یم، نو بشپړ ځواب نشم درکولی. خو دا کارونه اوس کولی شم:\n\n- په پښتو، دری یا انګلیسي ځواب\n- دا خبرې ستاسو په تاریخچه کې خوندي کول\n- هر وخت **نوی چټ** پیلول\n- د \`12 * (7 + 5)\` په څېر حساب کول\n\nکله چې \`AI_API_KEY\` وصل شي، همدا چټ به رښتیني AI ځوابونه راوړي.`,
    demoNote: 'ډیمو ځواب',
  },
  fa: {
    greeting:
      'سلام! 👋 من **بختی AI** هستم — همراه شما به دری، پښتو و انگلیسی.\n\nفعلاً در **حالت دمو** هستم، بنابراین پاسخها از یک مجموعه پاسخ محلی میآیند — اما چت، تاریخچه، زبانها و حالت تیره/روشن همه کار میکنند.\n\nهر چه میخواهید بپرسید یا امتحان کنید:\n- «چه کار میتوانی بکنی؟»\n- «کمک میخواهم»\n- «12 * (7 + 5)»\n- «یک سلام کوتاه به دری بنویس»',
    identity:
      'من **بختی AI** هستم — یک دستیار چندزبانه برای گویشوران دری، پښتو و انگلیسی.\n\n«بختی» به معنی خوشبختی و بخت است. این نسخه اولیه (MVP) اینها را ارائه میکند:\n- چت با پشتیبانی دری، پښتو و انگلیسی\n- تاریخچه ذخیره شده و «چت جدید»\n- حالت تیره و روشن\n- بکاند محفوظ و آماده برای هوش مصنوعی واقعی\n\nوقتی کلید API وصل شود، پاسخها واقعی میشوند — بدون تغییر کد.',
    help:
      'در این نسخه اولیه چه کارهایی میکنم:\n\n۱. **چت** — پیام بفرستید و پاسخ به دری، پښتو یا انگلیسی بگیرید (با ترتیب راست به چپ درست).\n۲. **تاریخچه** — هر گفتگو در دستگاه شما ذخیره میشود؛ از کنار صفحه باز یا حذف کنید.\n۳. **چت جدید** — با یک لمس گفتگوی تازه شروع کنید.\n۴. **حالت** — بین تیره و روشن جابهجا شوید.\n۵. **نصب** — بختی AI را به صفحه اصلی آندروید خود اضافه کنید.\n\nفعلاً در **حالت دمو** هستم. برای پاسخهای واقعی `AI_API_KEY` را وصل کنید.',
    code:
      'خوشحال میشوم در کد کمک کنم! 💻\n\nدر حالت دمو راهحل کامل سفارشی نمینویسم، اما این روش خوبی است:\n\n۱. **ورودی** و **خروجی مورد انتظار** تابع را بنویسید.\n۲. مسئله را به قدمهای کوچک تقسیم کنید و هر قدم را تست کنید.\n۳. در JavaScript ببینید مشکل async است، ناهمخوانی نوع است، یا `return` جا افتاده.\n۴. متن دقیق خطا را بخوانید — معمولاً نام فایل و شماره خط را میگوید.\n\nکد و متن خطا را بفرستید تا با اتصال هوش مصنوعی واقعی خط به خط رفع کنم.',
    language:
      'بختی AI فعلاً سه زبان را پشتیبانی میکند:\n\n- **دری** (راست به چپ)\n- **پښتو** (راست به چپ)\n- **انگلیسی** (چپ به راست)\n\nزبان را از منوی بالا تغییر دهید. تمام رابط کاربری و پاسخها از انتخاب شما پیروی میکنند و متن راست به چپ خودکار تنظیم میشود.\n\nمثال:\n- دری: «صبح بخیر، امروز چطور میتوانم کمک کنم؟»\n- پښتو: «سهار مو پخیر، نن څنګه مرسته درسره کولی شم؟»\n- انگلیسی: “Good morning, how can I help you today?”',
    health:
      'من داکتر نیستم، پس اینها فقط معلومات عمومی است 🙏\n\nبرای نشانههای معمول:\n- **استراحت کنید** و آب زیاد بنوشید.\n- **تب**: درجه حرارت را اندازه بگیرید؛ اگر حساسیت ندارید پاراستامول کمک میکند.\n- **زود به داکتر مراجعه کنید** اگر درد شدید، تنگی نفس، درد سینه، تب بلند چند روزه، یا نشانهها در کودک/سالمند دارید.\n\nبرای تشخیص و دوا با داکتر دارای جواز مشوره کنید.',
    study:
      'این یک پلان مطالعه خوب است 📚\n\n۱. برای این جلسه **یک هدف کوچک** انتخاب کنید.\n۲. **۲۵ دقیقه** مطالعه، سپس ۵ دقیقه استراحت.\n۳. **خلاصه کوتاه با کلمات خود** بنویسید — سریعترین راه یادگیری.\n۴. ۳ تا ۵ پرسش را بدون کتاب حل کنید.\n۵. فردا خلاصه را مرور کنید.\n\nموضوع را بگویید تا با اتصال هوش مصنوعی بیشتر تنظیم کنم.',
    meal:
      'یک ایده سریع و خوشمزه 🍲\n\n**چای ساده**: آب را بجوشانید، چای سیاه، هل و کمی شکر بیفزایید؛ اگر دوست دارید شیر اضافه کنید.\n\n**قابل پلو سریع**: پیاز را سرخ کنید، گزر و کشمش بیفزایید، برنج را با نمک و روغن بپزید، لایه کنید و ۱۰ دقیقه دم دهید.\n\nبرای رسپی کامل با اندازههای دقیق، هوش مصنوعی واقعی را وصل کنید.',
    mathIntro: 'آسان است — این نتیجه است:',
    mathError: 'نتوانستم این عبارت را محاسبه کنم. ساده امتحان کنید مثل `12 * (7 + 5)`.',
    fallback: (snippet) =>
      `پیام شما دریافت شد — نوشتید:\n\n> ${snippet}\n\nفعلاً در **حالت دمو** هستم، بنابراین پاسخ کامل سفارشی نمیدهم. اما این کارها را همین حالا میکنم:\n\n- پاسخ به دری، پښتو یا انگلیسی\n- ذخیره این گفتگو در تاریخچه\n- شروع **چت جدید** هر وقت بخواهید\n- محاسبه مثل \`12 * (7 + 5)\`\n\nوقتی \`AI_API_KEY\` وصل شود، همین چت پاسخهای واقعی هوش مصنوعی را ارائه میکند.`,
    demoNote: 'پاسخ دمو',
  },
};

function detectIntent(text) {
  for (const { intent, re } of INTENT_PATTERNS) {
    if (re.test(text)) return intent;
  }
  return null;
}

function trimSnippet(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 140 ? `${clean.slice(0, 140)}…` : clean;
}

export function demoReply({ message, language = 'en' }) {
  const lang = ['en', 'ps', 'fa'].includes(language) ? language : 'en';
  const pack = TEXTS[lang];
  const text = String(message || '');

  const arithmetic = tryArithmetic(text);
  if (arithmetic) {
    return `${pack.mathIntro}\n\n\`${arithmetic.expr} = ${arithmetic.value}\`\n\n${lang === 'en' ? '_(Demo mode answer — connect an AI key for full explanations.)_' : ''}`.trim();
  }

  const intent = detectIntent(text);
  switch (intent) {
    case 'greeting':
      return pack.greeting;
    case 'identity':
      return pack.identity;
    case 'help':
      return pack.help;
    case 'code':
      return pack.code;
    case 'language':
      return pack.language;
    case 'health':
      return pack.health;
    case 'study':
      return pack.study;
    case 'meal':
      return pack.meal;
    default:
      if (/[+\-*/%^()]\s*\d/.test(text) || /\d\s*[+\-*/%^]/.test(text)) return pack.mathError;
      return pack.fallback(trimSnippet(text));
  }
}

export const SUPPORTED_LANGUAGES = ['en', 'ps', 'fa'];
