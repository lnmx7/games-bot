require('./env'); // يقرأ .env
const {
  Client, GatewayIntentBits, Events, REST, Routes, MessageFlags,
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle, Options
} = require('discord.js');

/* تقليل استهلاك الذاكرة: ما نخزّن إلا اللي يحتاجه البوت فعلاً */
const LEAN = {
  makeCache: Options.cacheWithLimits({ MessageManager: 0, GuildEmojiManager: 0, GuildStickerManager: 0, StageInstanceManager: 0, GuildScheduledEventManager: 0, GuildInviteManager: 0, GuildBanManager: 0, PresenceManager: 0, ReactionManager: 0, ReactionUserManager: 0, GuildMemberManager: { maxSize: 100, keepOverLimit: m => m.id === m.client.user?.id } }),
  sweepers: { users: { interval: 3600, filter: () => u => u.id !== u.client.user?.id } },
};


if (!process.env.DISCORD_TOKEN) { console.error('❌ حط توكن البوت في متغير البيئة DISCORD_TOKEN'); process.exit(1); }

const client = new Client({ ...LEAN, intents: [GatewayIntentBits.Guilds] });
const NM = { parse: [] };
const EPH = MessageFlags.Ephemeral;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const safe = fn => async (...a) => { try { await fn(...a); } catch (e) { console.error('[games-bot]', e); } };
const btn = (id, label, style = ButtonStyle.Secondary, dis = false) => new ButtonBuilder().setCustomId(id).setLabel(String(label).slice(0, 80)).setStyle(style).setDisabled(dis);
const row = (...b) => new ActionRowBuilder().addComponents(...b);
const emb = (title, desc, color = 0x5865f2) => new EmbedBuilder().setColor(color).setTitle(title).setDescription(desc);
/* توحيد الحروف العربية للمقارنة (أ إ آ = ا ، ى = ي ، ة = ه ، وإزالة التشكيل) */
const nz = s => String(s).trim().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
const askModal = (id, title, label, max, min = 1) => new ModalBuilder().setCustomId(id).setTitle(title)
  .addComponents(row(new TextInputBuilder().setCustomId('v').setLabel(label).setStyle(TextInputStyle.Short).setRequired(true).setMinLength(min).setMaxLength(max)));

/* ───────────── البيانات (عدّلها وزد عليها براحتك) ───────────── */
/* [السؤال، الإجابة الصحيحة، ...إجابات خاطئة] */
const QS = [
  ['ما عاصمة اليابان؟', 'طوكيو', 'كيوتو', 'أوساكا', 'سول'],
  ['ما أكبر كوكب في المجموعة الشمسية؟', 'المشتري', 'زحل', 'الأرض', 'نبتون'],
  ['كم عدد أيام السنة الكبيسة؟', '366', '365', '364', '360'],
  ['أي لغة برمجة تعمل داخل المتصفح؟', 'JavaScript', 'C++', 'Rust', 'Go'],
  ['ما ناتج 12 × 12؟', '144', '124', '154', '132'],
  ['ما رمز عنصر الأكسجين؟', 'O', 'Ox', 'Og', 'Ge'],
  ['من مؤسس شركة مايكروسوفت؟', 'بيل غيتس', 'ستيف جوبز', 'مارك زوكربيرغ', 'إيلون ماسك'],
  ['ما أسرع حيوان بري؟', 'الفهد', 'الأسد', 'الحصان', 'النمر'],
  ['ما عاصمة المملكة العربية السعودية؟', 'الرياض', 'جدة', 'مكة', 'الدمام'],
  ['ما أكبر محيط في العالم؟', 'الهادئ', 'الأطلسي', 'الهندي', 'المتجمد الشمالي'],
  ['كم ثانية في الدقيقة؟', '60', '100', '30', '24'],
  ['ما امتداد ملفات Node.js الافتراضية؟', '.js', '.node', '.nd', '.java'],
  ['كم عدد قارات العالم المتعارف عليها؟', '7', '5', '6', '8'],
  ['ما لون الصندوق الأسود في الطائرات؟', 'برتقالي', 'أسود', 'أحمر', 'أبيض'],
  ['ما الكوكب الملقّب بالكوكب الأحمر؟', 'المريخ', 'الزهرة', 'عطارد', 'أورانوس'],
  ['كم عدد لاعبي الفريق الواحد داخل الملعب في كرة القدم؟', '11', '10', '12', '9'],
  ['ما عاصمة مصر؟', 'القاهرة', 'الإسكندرية', 'الجيزة', 'أسوان'],
  ['ما عاصمة الإمارات؟', 'أبوظبي', 'دبي', 'الشارقة', 'العين'],
  ['ما أصغر عدد أولي؟', '2', '1', '3', '0'],
  ['في أي سنة هبط الإنسان على القمر لأول مرة؟', '1969', '1959', '1975', '1981'],
  ['ما أكبر دولة في العالم مساحة؟', 'روسيا', 'الصين', 'كندا', 'أمريكا'],
  ['من رسم لوحة الموناليزا؟', 'ليوناردو دا فينشي', 'بيكاسو', 'فان غوخ', 'مايكل أنجلو'],
  ['ما الغاز الذي نحتاجه في التنفس؟', 'الأكسجين', 'النيتروجين', 'الهيدروجين', 'الهيليوم'],
  ['كم عدد حروف اللغة العربية؟', '28', '26', '30', '29'],
  ['ما أكبر حيوان في العالم؟', 'الحوت الأزرق', 'الفيل', 'القرش الأبيض', 'الزرافة'],
  ['أي لغة تُستخدم لتنسيق وتجميل صفحات الويب؟', 'CSS', 'Python', 'SQL', 'Java'],
  ['ما اختصار HTML؟', 'HyperText Markup Language', 'High Text Machine Language', 'Hyper Tool Multi Language', 'Home Tool Markup Language'],
  ['ما أصغر قارة في العالم مساحة؟', 'أستراليا', 'أوروبا', 'أنتاركتيكا', 'أمريكا الجنوبية'],
  ['كم عدد ألوان قوس قزح؟', '7', '5', '6', '8'],
  ['أي حيوان يُلقّب بسفينة الصحراء؟', 'الجمل', 'الحصان', 'الحمار', 'الغزال'],
  ['ما اسم لغة البرمجة التي رمزها الأصفر ثعبان؟', 'Python', 'Ruby', 'Perl', 'Swift'],
  ['ما هو أكثر الحيوانات نوماً؟', 'الكوالا', 'الأسد', 'الدب', 'الفهد'],
];
const BALL = ['أكيد ✅', 'بدون شك', 'غالباً نعم', 'الأرجح نعم', 'مو واضح، اسأل مرة ثانية', 'ركّز واسأل من جديد', 'لا أظن', 'غالباً لا', 'أكيد لا ❌', 'مصادري تقول لا'];
const RPS = { rock: ['حجر', '🪨', 'scissors'], paper: ['ورقة', '📄', 'rock'], scissors: ['مقص', '✂️', 'paper'] }; /* الثالث = اللي يغلبه */
/* [التصنيف، الكلمة] — للمشنقة وفك الحروف (بدون مسافات) */
const WORDS = [
  ['حيوان', 'زرافة'], ['حيوان', 'دلفين'], ['حيوان', 'عصفور'], ['حيوان', 'تمساح'], ['حيوان', 'غزال'],
  ['فاكهة', 'برتقال'], ['فاكهة', 'بطيخ'], ['فاكهة', 'مانجو'], ['فاكهة', 'رمان'], ['فاكهة', 'فراولة'],
  ['دولة', 'السعودية'], ['دولة', 'اليابان'], ['دولة', 'البرازيل'], ['دولة', 'الكويت'], ['دولة', 'المغرب'],
  ['مدينة', 'الرياض'], ['مدينة', 'القاهرة'], ['مدينة', 'مكة'], ['مدينة', 'دمشق'], ['مدينة', 'بغداد'],
  ['أشياء', 'مكتبة'], ['أشياء', 'سيارة'], ['أشياء', 'طيارة'], ['أشياء', 'كمبيوتر'], ['أشياء', 'مفتاح'],
  ['برمجة', 'متصفح'], ['برمجة', 'خوارزمية'], ['برمجة', 'ديسكورد'], ['برمجة', 'تطبيق'], ['برمجة', 'سيرفر'],
  ['رياضة', 'سباحة'], ['رياضة', 'ملعب'], ['رياضة', 'تنس'], ['رياضة', 'جري'],
];
const WYR = [
  ['تعيش بدون جوال', 'تعيش بدون إنترنت'], ['تقدر تطير', 'تقدر تصير مخفي'], ['تاكل برجر كل يوم', 'تاكل بيتزا كل يوم'],
  ['تسافر للماضي', 'تسافر للمستقبل'], ['تكون أغنى واحد', 'تكون أذكى واحد'], ['تنام ٣ ساعات وتحس بنشاط', 'تنام ١٢ ساعة'],
  ['تلعب ألعاب فيديو طول عمرك', 'تشوف أفلام طول عمرك'], ['تعيش في الصحراء', 'تعيش في الثلج'], ['تعرف كل اللغات', 'تعزف كل الآلات'],
  ['تفقد صوتك', 'تفقد سمعك'], ['صيف دايم', 'شتاء دايم'], ['تقرأ أفكار الناس', 'تتحكم بالوقت'],
];
const TRUTH = ['ايش آخر كذبة كذبتها؟', 'ايش أغرب شي أكلته؟', 'ايش أكثر موقف محرج صار لك؟', 'لو تقدر تغيّر شي واحد فيك ايش يكون؟', 'ايش أول شي تسويه لو صرت مدير السيرفر ليوم؟', 'ايش لعبة ندمت إنك لعبتها؟', 'ايش أسوأ هدية جاتك؟', 'مين أكثر عضو في السيرفر تحب سوالفه؟', 'ايش العادة اللي ما تقدر تبطلها؟', 'ايش أكثر شي تضيّع فيه وقتك؟'];
const DARE = ['اكتب رسالة في الشات كلها بحرف واحد', 'غيّر اسمك في السيرفر لاسم يختاره الأعضاء لمدة ساعة', 'ارسل آخر إيموجي استخدمته ووضّح قصته', 'قل مديح لآخر شخص تكلم في الشات', 'قلّد شخصية كرتون بصوتك في الروم الصوتي لدقيقة', 'اكتب ٣ رسائل بدون حرف الألف', 'ارسل مقطع صوتي تقول فيه تقليد صوت حيوان'];
const FLAGS = [['🇸🇦', 'السعودية'], ['🇦🇪', 'الإمارات'], ['🇰🇼', 'الكويت'], ['🇶🇦', 'قطر'], ['🇧🇭', 'البحرين'], ['🇴🇲', 'عُمان'], ['🇪🇬', 'مصر'], ['🇯🇴', 'الأردن'], ['🇮🇶', 'العراق'], ['🇲🇦', 'المغرب'], ['🇩🇿', 'الجزائر'], ['🇹🇳', 'تونس'], ['🇱🇧', 'لبنان'], ['🇸🇾', 'سوريا'], ['🇸🇩', 'السودان'], ['🇾🇪', 'اليمن'], ['🇱🇾', 'ليبيا'], ['🇵🇸', 'فلسطين'], ['🇹🇷', 'تركيا'], ['🇯🇵', 'اليابان'], ['🇰🇷', 'كوريا الجنوبية'], ['🇨🇳', 'الصين'], ['🇮🇳', 'الهند'], ['🇷🇺', 'روسيا'], ['🇫🇷', 'فرنسا'], ['🇩🇪', 'ألمانيا'], ['🇮🇹', 'إيطاليا'], ['🇪🇸', 'إسبانيا'], ['🇵🇹', 'البرتغال'], ['🇬🇧', 'بريطانيا'], ['🇺🇸', 'أمريكا'], ['🇨🇦', 'كندا'], ['🇧🇷', 'البرازيل'], ['🇦🇷', 'الأرجنتين']];

/* ───────────── الأوامر ───────────── */
const cmds = [
  new SlashCommandBuilder().setName('games').setDescription('قائمة الألعاب المتوفرة'),
  new SlashCommandBuilder().setName('trivia').setDescription('سؤال ثقافي، أول واحد يجاوب صح يفوز'),
  new SlashCommandBuilder().setName('flags').setDescription('خمّن الدولة من علمها، أول إجابة صحيحة تفوز'),
  new SlashCommandBuilder().setName('math').setDescription('سباق حساب سريع، أول إجابة صحيحة تفوز'),
  new SlashCommandBuilder().setName('scramble').setDescription('رتّب الحروف المخلوطة وأول واحد يجاوب صح يفوز'),
  new SlashCommandBuilder().setName('hangman').setDescription('المشنقة: خمّنوا الكلمة قبل ما تخلص المحاولات'),
  new SlashCommandBuilder().setName('guess').setDescription('خمّنوا الرقم السري من 1 إلى 100'),
  new SlashCommandBuilder().setName('tictactoe').setDescription('إكس أو ضد لاعب أو ضد البوت')
    .addUserOption(o => o.setName('opponent').setDescription('الخصم (اتركه فاضي للعب ضد البوت)')),
  new SlashCommandBuilder().setName('blackjack').setDescription('بلاك جاك ضد الديلر'),
  new SlashCommandBuilder().setName('slots').setDescription('ماكينة الحظ 🎰'),
  new SlashCommandBuilder().setName('wyr').setDescription('لو خيروك؟ صوّتوا على أحد الخيارين'),
  new SlashCommandBuilder().setName('tod').setDescription('صراحة أو جرأة')
    .addStringOption(o => o.setName('type').setDescription('النوع (اتركه فاضي للعشوائي)').addChoices({ name: 'صراحة', value: 'truth' }, { name: 'جرأة', value: 'dare' })),
  new SlashCommandBuilder().setName('ship').setDescription('نسبة التوافق بين شخصين')
    .addUserOption(o => o.setName('user1').setDescription('الشخص الأول').setRequired(true))
    .addUserOption(o => o.setName('user2').setDescription('الشخص الثاني (الافتراضي أنت)')),
  new SlashCommandBuilder().setName('rps').setDescription('حجر ورقة مقص ضد البوت')
    .addStringOption(o => o.setName('choice').setDescription('اختيارك').setRequired(true).addChoices({ name: 'حجر 🪨', value: 'rock' }, { name: 'ورقة 📄', value: 'paper' }, { name: 'مقص ✂️', value: 'scissors' })),
  new SlashCommandBuilder().setName('8ball').setDescription('اسأل الكرة السحرية').addStringOption(o => o.setName('question').setDescription('سؤالك').setRequired(true).setMaxLength(200)),
  new SlashCommandBuilder().setName('coinflip').setDescription('ارمي عملة'),
  new SlashCommandBuilder().setName('dice').setDescription('ارمي نرد').addIntegerOption(o => o.setName('sides').setDescription('عدد الأوجه (الافتراضي 6)').setMinValue(2).setMaxValue(1000)),
  new SlashCommandBuilder().setName('choose').setDescription('خلّ البوت يختار لك').addStringOption(o => o.setName('options').setDescription('الخيارات مفصولة بـ |').setRequired(true)),
];

/* ───────────── سؤال بأزرار (يُستخدم في trivia / flags / math) ───────────── */
async function runQuiz(i, { title, q, ok, bad, secs = 20 }) {
  const opts = shuffle([ok, ...bad]), tried = new Set();
  await i.reply({ embeds: [emb(title, `**${q}**\n\nعندكم ${secs} ثانية، أول إجابة صحيحة تفوز.`, 0xfee75c)], components: [row(...opts.map((o, k) => btn('q' + k, o)))] });
  const msg = await i.fetchReply();
  const col = msg.createMessageComponentCollector({ time: secs * 1000 });
  col.on('collect', safe(async b => {
    if (tried.has(b.user.id)) return b.reply({ content: 'جاوبت من قبل، ما تقدر تعيد', flags: EPH });
    if (opts[+b.customId.slice(1)] === ok) {
      col.stop('won');
      return b.update({ embeds: [emb(title, `**${q}**\n\n✅ الإجابة: **${ok}**\n🏆 الفائز: ${b.user}`, 0x57f287)], components: [], allowedMentions: NM });
    }
    tried.add(b.user.id);
    return b.reply({ content: 'إجابة خاطئة ❌', flags: EPH });
  }));
  col.on('end', (_, why) => { if (why !== 'won') i.editReply({ embeds: [emb(title, `**${q}**\n\n⌛ انتهى الوقت! الإجابة: **${ok}**`, 0xed4245)], components: [] }).catch(() => {}); });
}

function mathQ() {
  const t = ri(0, 2); let a, b, ans, s;
  if (t === 0) { a = ri(10, 99); b = ri(10, 99); ans = a + b; s = `${a} + ${b}`; }
  else if (t === 1) { a = ri(30, 150); b = ri(10, a - 1); ans = a - b; s = `${a} − ${b}`; }
  else { a = ri(3, 15); b = ri(3, 15); ans = a * b; s = `${a} × ${b}`; }
  const bad = new Set();
  while (bad.size < 3) { const d = ans + pick([-10, -2, -1, 1, 2, 10, ri(-15, 15)]); if (d !== ans && d >= 0) bad.add(String(d)); }
  return { q: `كم ناتج ${s} ؟`, ok: String(ans), bad: [...bad] };
}

/* ───────────── إكس أو ───────────── */
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = b => { for (const [x, y, z] of LINES) if (b[x] && b[x] === b[y] && b[x] === b[z]) return b[x]; return null; };
function botMove(bd) { /* البوت = O : يفوز إذا يقدر، يسد على الخصم، يأخذ الوسط، وإلا عشوائي */
  const free = bd.map((v, k) => (v ? null : k)).filter(v => v !== null);
  const can = s => free.find(k => { const t = [...bd]; t[k] = s; return winner(t) === s; });
  return can('O') ?? can('X') ?? (bd[4] ? null : 4) ?? pick(free);
}
const tttRows = (bd, over) => [0, 1, 2].map(r => row(...[0, 1, 2].map(c => {
  const k = r * 3 + c, v = bd[k];
  return btn('ttt' + k, v === 'X' ? '❌' : v === 'O' ? '⭕' : '\u200b', v === 'X' ? ButtonStyle.Danger : v === 'O' ? ButtonStyle.Primary : ButtonStyle.Secondary, !!v || over);
})));
async function tictactoe(i) {
  const opp = i.options.getUser('opponent');
  if (opp && (opp.bot || opp.id === i.user.id)) return i.reply({ content: 'اختر لاعب حقيقي غيرك، أو اترك الخانة فاضية وتلعب ضد البوت 🤖', flags: EPH });
  const P = { X: i.user, O: opp || null }, bd = Array(9).fill(null);
  let turn = 'X';
  const am = { users: opp ? [opp.id] : [] };
  const state = (over, text) => ({ content: `❌ ${P.X} ⚔️ ⭕ ${P.O || 'البوت 🤖'}\n${text}`, components: tttRows(bd, over), allowedMentions: am });
  const res = () => { const w = winner(bd); if (w) return `🏆 الفائز: ${P[w] || 'البوت 🤖'}`; return bd.includes(null) ? null : 'تعادل 🤝'; };
  await i.reply(state(false, `الدور على: ${P.X}`));
  const msg = await i.fetchReply();
  const col = msg.createMessageComponentCollector({ idle: 60000, time: 600000 });
  col.on('collect', safe(async b => {
    if (b.user.id !== P.X.id && !(P.O && b.user.id === P.O.id)) return b.reply({ content: 'هذي مو لعبتك 😅', flags: EPH });
    if (b.user.id !== P[turn]?.id && P[turn]) return b.reply({ content: 'مو دورك ⏳', flags: EPH });
    const k = +b.customId.slice(3);
    if (bd[k]) return b.deferUpdate();
    bd[k] = turn;
    let r = res();
    if (!r && !P.O) { bd[botMove(bd)] = 'O'; r = res(); }
    else if (!r) turn = turn === 'X' ? 'O' : 'X';
    if (r) { col.stop('done'); return b.update(state(true, r)); }
    return b.update(state(false, `الدور على: ${P[turn]}`));
  }));
  col.on('end', (_, why) => { if (why !== 'done') i.editReply(state(true, '⌛ انتهى الوقت، اللعبة أُلغيت')).catch(() => {}); });
}

/* ───────────── المشنقة ───────────── */
async function hangman(i) {
  const [cat, word] = pick(WORDS), letters = new Set([...word].map(nz)), guessed = new Set();
  let lives = 6, over = false;
  const shown = () => [...word].map(c => (guessed.has(nz(c)) ? c : '＿')).join(' ');
  const solved = () => [...letters].every(l => guessed.has(l));
  const hearts = () => '❤️'.repeat(lives) + '🖤'.repeat(6 - lives);
  const view = (note = '', color = 0x5865f2) => emb('🪢 المشنقة', `التصنيف: **${cat}**\n\n# ${shown()}\n\n${hearts()}\nالحروف المجرّبة: ${[...guessed].join(' ') || '—'}${note ? '\n\n' + note : ''}`, color);
  const ctl = () => [row(btn('hg_l', 'خمّن حرف 🔤', ButtonStyle.Primary), btn('hg_w', 'خمّن الكلمة 💡', ButtonStyle.Success))];
  await i.reply({ embeds: [view()], components: ctl() });
  const msg = await i.fetchReply();
  const col = msg.createMessageComponentCollector({ time: 600000 });
  col.on('collect', safe(async b => {
    const isW = b.customId === 'hg_w', mid = 'hgm' + b.id;
    await b.showModal(askModal(mid, isW ? 'خمّن الكلمة' : 'خمّن حرف', isW ? 'الكلمة كاملة' : 'حرف واحد', isW ? 30 : 1));
    const m = await b.awaitModalSubmit({ time: 60000, filter: x => x.customId === mid && x.user.id === b.user.id }).catch(() => null);
    if (!m) return;
    if (over) return m.reply({ content: 'اللعبة خلصت', flags: EPH });
    const v = nz(m.fields.getTextInputValue('v'));
    let note = '';
    if (isW) {
      if (v === nz(word)) { letters.forEach(l => guessed.add(l)); note = `🏆 ${m.user} خمّن الكلمة!`; }
      else { lives--; note = `❌ ${m.user}: الكلمة غلط`; }
    } else {
      const c = [...v][0];
      if (guessed.has(c)) return m.reply({ content: 'هذا الحرف جرّبتوه من قبل', flags: EPH });
      guessed.add(c);
      if (letters.has(c)) note = `✅ ${m.user}: الحرف موجود`; else { lives--; note = `❌ ${m.user}: الحرف مو موجود`; }
    }
    if (solved()) { over = true; col.stop('done'); return m.update({ embeds: [view(`${note}\n🎉 **الكلمة: ${word}**`, 0x57f287)], components: [], allowedMentions: NM }); }
    if (lives <= 0) { over = true; col.stop('done'); return m.update({ embeds: [view(`${note}\n💀 خسرتوا! الكلمة: **${word}**`, 0xed4245)], components: [], allowedMentions: NM }); }
    return m.update({ embeds: [view(note)], components: ctl(), allowedMentions: NM });
  }));
  col.on('end', (_, why) => { if (why !== 'done') i.editReply({ embeds: [view(`⌛ انتهى الوقت! الكلمة: **${word}**`, 0xed4245)], components: [] }).catch(() => {}); });
}

/* ───────────── فك الحروف ───────────── */
async function scramble(i) {
  const w = pick(WORDS.filter(x => x[1].length >= 4))[1];
  let s = shuffle([...w]).join(' '), t = 0;
  while (nz(s.replace(/ /g, '')) === nz(w) && t++ < 20) s = shuffle([...w]).join(' ');
  const title = '🔀 فك الحروف';
  await i.reply({ embeds: [emb(title, `رتّب الحروف لتكوّن كلمة:\n\n# ${s}\n\nعندكم 60 ثانية، أول إجابة صحيحة تفوز.`, 0xfee75c)], components: [row(btn('sc', 'جاوب ✍️', ButtonStyle.Primary))] });
  const msg = await i.fetchReply();
  const col = msg.createMessageComponentCollector({ time: 60000 });
  col.on('collect', safe(async b => {
    const mid = 'scm' + b.id;
    await b.showModal(askModal(mid, 'إجابتك', 'الكلمة', 30));
    const m = await b.awaitModalSubmit({ time: 45000, filter: x => x.customId === mid && x.user.id === b.user.id }).catch(() => null);
    if (!m) return;
    if (col.ended) return m.reply({ content: 'انتهت الجولة', flags: EPH });
    if (nz(m.fields.getTextInputValue('v')) !== nz(w)) return m.reply({ content: 'إجابة خاطئة ❌ جرّب مرة ثانية', flags: EPH });
    col.stop('won');
    return m.update({ embeds: [emb(title, `الكلمة: **${w}**\n🏆 الفائز: ${m.user}`, 0x57f287)], components: [], allowedMentions: NM });
  }));
  col.on('end', (_, why) => { if (why !== 'won') i.editReply({ embeds: [emb(title, `⌛ انتهى الوقت! الكلمة: **${w}**`, 0xed4245)], components: [] }).catch(() => {}); });
}

/* ───────────── خمّن الرقم ───────────── */
async function guess(i) {
  const secret = ri(1, 100), log = [];
  const view = (color = 0x5865f2, extra = '') => emb('🔢 خمّن الرقم', `فكّرت برقم من **1** إلى **100**، من يخمّنه؟\n\n${log.slice(-8).join('\n') || '—'}${extra}`, color);
  await i.reply({ embeds: [view()], components: [row(btn('gs', 'خمّن 🔢', ButtonStyle.Primary))] });
  const msg = await i.fetchReply();
  const col = msg.createMessageComponentCollector({ time: 180000 });
  col.on('collect', safe(async b => {
    const mid = 'gsm' + b.id;
    await b.showModal(askModal(mid, 'خمّن الرقم', 'رقم من 1 إلى 100', 3));
    const m = await b.awaitModalSubmit({ time: 45000, filter: x => x.customId === mid && x.user.id === b.user.id }).catch(() => null);
    if (!m) return;
    if (col.ended) return m.reply({ content: 'اللعبة خلصت', flags: EPH });
    const n = parseInt(m.fields.getTextInputValue('v'), 10);
    if (!Number.isInteger(n) || n < 1 || n > 100) return m.reply({ content: 'اكتب رقم من 1 إلى 100', flags: EPH });
    if (n === secret) { col.stop('won'); return m.update({ embeds: [view(0x57f287, `\n\n✅ الرقم هو **${secret}**\n🏆 الفائز: ${m.user} (بعد ${log.length + 1} محاولة)`)], components: [], allowedMentions: NM }); }
    log.push(`${m.user}: **${n}** ← ${n < secret ? 'أعلى ⬆️' : 'أقل ⬇️'}`);
    return m.update({ embeds: [view()], components: [row(btn('gs', 'خمّن 🔢', ButtonStyle.Primary))], allowedMentions: NM });
  }));
  col.on('end', (_, why) => { if (why !== 'won') i.editReply({ embeds: [view(0xed4245, `\n\n⌛ انتهى الوقت! الرقم كان **${secret}**`)], components: [], allowedMentions: NM }).catch(() => {}); });
}

/* ───────────── بلاك جاك ───────────── */
const SU = ['♠️', '♥️', '♦️', '♣️'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const val = h => { let t = 0, a = 0; for (const c of h) { if (c.r === 'A') { a++; t += 11; } else if (['J', 'Q', 'K'].includes(c.r)) t += 10; else t += +c.r; } while (t > 21 && a > 0) { t -= 10; a--; } return t; };
const fmt = h => h.map(c => `\`${c.r}${c.s}\``).join(' ');
async function blackjack(i) {
  const dk = shuffle(SU.flatMap(s => RK.map(r => ({ s, r })))), me = [dk.pop(), dk.pop()], dl = [dk.pop(), dk.pop()];
  const view = (end, text = '', color = 0x5865f2) => emb('🃏 بلاك جاك', `**أوراقك** (${val(me)}): ${fmt(me)}\n**الديلر** (${end ? val(dl) : '?'}): ${end ? fmt(dl) : fmt([dl[0]]) + ' 🂠'}${text ? `\n\n**${text}**` : ''}`, color);
  const settle = () => {
    const p = val(me);
    if (p > 21) return ['خسرت 💥 تجاوزت 21', 0xed4245];
    while (val(dl) < 17) dl.push(dk.pop());
    const d = val(dl);
    return d > 21 || p > d ? ['فزت 🎉', 0x57f287] : p === d ? ['تعادل 🤝', 0xfee75c] : ['خسرت 😅', 0xed4245];
  };
  if (val(me) === 21) { const [t, c] = settle(); return i.reply({ embeds: [view(true, `بلاك جاك! ${t}`, c)] }); }
  await i.reply({ embeds: [view(false)], components: [row(btn('hit', 'سحب 🃏', ButtonStyle.Primary), btn('stand', 'وقوف ✋', ButtonStyle.Success))] });
  const msg = await i.fetchReply();
  const col = msg.createMessageComponentCollector({ idle: 60000, time: 600000 });
  col.on('collect', safe(async b => {
    if (b.user.id !== i.user.id) return b.reply({ content: 'هذي مو لعبتك، اكتب /blackjack وابدأ لعبتك', flags: EPH });
    if (b.customId === 'hit') me.push(dk.pop());
    if (b.customId === 'stand' || val(me) >= 21) { col.stop('done'); const [t, c] = settle(); return b.update({ embeds: [view(true, t, c)], components: [] }); }
    return b.update({ embeds: [view(false)] });
  }));
  col.on('end', (_, why) => { if (why !== 'done') i.editReply({ embeds: [view(true, '⌛ انتهى الوقت، اللعبة أُلغيت', 0xed4245)], components: [] }).catch(() => {}); });
}

/* ───────────── ماكينة الحظ ───────────── */
async function slots(i) {
  const S = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'], r = [pick(S), pick(S), pick(S)];
  await i.reply('🎰 ┃ 🌀 ┃ 🌀 ┃ 🌀');
  await sleep(700); await i.editReply(`🎰 ┃ ${r[0]} ┃ 🌀 ┃ 🌀`);
  await sleep(700); await i.editReply(`🎰 ┃ ${r[0]} ┃ ${r[1]} ┃ 🌀`);
  await sleep(700);
  const same = new Set(r).size;
  const t = same === 1 ? (r[0] === '7️⃣' ? '🎉🎉 جاكبوت 777!!' : '🎉 جاكبوت! ثلاثة متشابهة') : same === 2 ? '😎 اثنين متشابهين، قربت!' : '😅 حظ أوفر المرة الجاية';
  await i.editReply(`🎰 ┃ ${r.join(' ┃ ')}\n**${t}**`);
}

/* ───────────── لو خيروك ───────────── */
async function wyr(i) {
  const [a, b] = pick(WYR), votes = new Map();
  const bar = p => '█'.repeat(Math.round(p / 10)) + '░'.repeat(10 - Math.round(p / 10));
  const view = () => {
    const A = [...votes.values()].filter(v => v === 0).length, B = votes.size - A, tot = votes.size || 1;
    return emb('🤔 لو خيروك؟', `🅰️ **${a}**\n${bar(A / tot * 100)} ${A} (${Math.round(A / tot * 100)}%)\n\n🅱️ **${b}**\n${bar(B / tot * 100)} ${B} (${Math.round(B / tot * 100)}%)`);
  };
  const ctl = dis => [row(btn('w0', '🅰️ ' + a, ButtonStyle.Primary, dis), btn('w1', '🅱️ ' + b, ButtonStyle.Danger, dis))];
  await i.reply({ embeds: [view()], components: ctl(false) });
  const msg = await i.fetchReply();
  const col = msg.createMessageComponentCollector({ time: 300000 });
  col.on('collect', safe(async x => { votes.set(x.user.id, +x.customId.slice(1)); return x.update({ embeds: [view()] }); }));
  col.on('end', () => { i.editReply({ embeds: [view()], components: ctl(true) }).catch(() => {}); });
}

/* ───────────── الأوامر السريعة ───────────── */
const H = {
  games: i => i.reply({ embeds: [emb('🎮 الألعاب', cmds.filter(c => c.name !== 'games').map(c => `**/${c.name}** — ${c.description}`).join('\n'))], flags: EPH }),
  coinflip: i => i.reply(`🪙 ${pick(['صورة', 'كتابة'])}`),
  dice: i => { const s = i.options.getInteger('sides') || 6; return i.reply(`🎲 طلع **${ri(1, s)}** (من ${s})`); },
  '8ball': i => i.reply({ content: `❓ ${i.options.getString('question')}\n🎱 ${pick(BALL)}`, allowedMentions: NM }),
  choose: i => {
    const o = i.options.getString('options').split('|').map(s => s.trim()).filter(Boolean);
    return o.length < 2 ? i.reply({ content: 'اكتب خيارين على الأقل مفصولة بـ |', flags: EPH }) : i.reply({ content: `🤔 أختار: **${pick(o)}**`, allowedMentions: NM });
  },
  rps: i => {
    const me = i.options.getString('choice'), bot = pick(Object.keys(RPS));
    const r = me === bot ? 'تعادل 🤝' : RPS[me][2] === bot ? 'فزت 🎉' : 'خسرت 😅';
    return i.reply(`${RPS[me][1]} ${RPS[me][0]} ⚔️ ${RPS[bot][0]} ${RPS[bot][1]}\n**${r}**`);
  },
  trivia: i => { const [q, ok, ...bad] = pick(QS); return runQuiz(i, { title: '🧠 سؤال', q, ok, bad }); },
  flags: i => {
    const [em, ok] = pick(FLAGS), bad = shuffle(FLAGS.filter(f => f[1] !== ok)).slice(0, 3).map(f => f[1]);
    return runQuiz(i, { title: '🏳️ خمّن العلم', q: `ما اسم الدولة صاحبة هذا العلم؟ ${em}`, ok, bad });
  },
  math: i => runQuiz(i, { title: '➗ سباق حساب', secs: 15, ...mathQ() }),
  scramble, hangman, guess, tictactoe, blackjack, slots, wyr,
  tod: i => {
    const t = i.options.getString('type') || pick(['truth', 'dare']);
    return i.reply({ embeds: [emb(t === 'truth' ? '🗣️ صراحة' : '🔥 جرأة', pick(t === 'truth' ? TRUTH : DARE), t === 'truth' ? 0x3498db : 0xe67e22)] });
  },
  ship: i => {
    const a = i.options.getUser('user1'), b = i.options.getUser('user2') || i.user;
    const p = Number((BigInt(a.id) + BigInt(b.id)) % 101n), f = Math.round(p / 10);
    const t = p >= 80 ? 'توأم روح 💞' : p >= 50 ? 'توافق حلو 😍' : p >= 25 ? 'ممكن مع شوية جهد 🙂' : 'الله يعين 😅';
    return i.reply({ content: `💘 ${a} ❤️ ${b}\n${'❤️'.repeat(f)}${'🖤'.repeat(10 - f)} **${p}%**\n${t}`, allowedMentions: NM });
  },
};

client.on(Events.InteractionCreate, async i => {
  if (!i.isChatInputCommand()) return;
  try { const h = H[i.commandName]; if (h) await h(i); }
  catch (e) {
    console.error('[games-bot]', i.commandName, e);
    const m = { content: '❌ صار خطأ غير متوقع، جرّب مرة ثانية', flags: EPH };
    (i.replied || i.deferred ? i.followUp(m) : i.reply(m)).catch(() => {});
  }
});

client.once(Events.ClientReady, async c => {
  try {
    await new REST().setToken(process.env.DISCORD_TOKEN).put(Routes.applicationCommands(c.user.id), { body: cmds.map(x => x.toJSON()) });
    console.log('Ready:', c.user.tag, `(${cmds.length} أمر)`);
  } catch (e) { console.error('فشل تسجيل الأوامر:', e); }
});
process.on('unhandledRejection', e => console.error('[unhandledRejection]', e));
client.login(process.env.DISCORD_TOKEN).catch(e => { console.error('فشل تسجيل الدخول:', e.message); process.exit(1); });
