/* ===== 游戏状态 ===== */
const SAVE_KEY = 'anime_studio_save_v1';

const G = {
  version: '1.0.13',
  mode: 'real',
  started: false,
  speed: 0,
  date: { y: 1970, m: 1, d: 1 },
  company: { name: '无名工作室', location: 'suginami', mainType: 'campus', level: 1 },
  money: 80000000,
  fame: 0,
  fans: 0,
  employees: [],
  jobMarket: [],
  unlockedTypes: [],
  researchCount: 0,
  projects: [],
  works: [],
  worldWorks: [],
  mangaOffers: [],
  mangaArchive: [],
  ledger: [],
  finance: { income: {}, expense: {} },
  totals: { produced: 0, episodes: 0, awards: 0, bestScore: 0, bestRating: 0, bestViews: 0, hired: 0 },
  achievements: {},
  awards: {},
  flags: {},
  lastMonth: 197001,
  notices: [],
  log: [],
};

/* ---------- 财务 ---------- */
const FIN_CATS = {
  tvFee: 'TV 展费', platformFee: '平台创作费', license: '动画版权', music: '音乐版权',
  mangaShare: '漫画分成', subsidy: '补助金', award: '奖项奖金', otherIn: '其他收入',
  salary: '员工薪水', upkeep: '设施维护', production: '制作成本', research: '类型研究',
  mangaLicense: '漫画授权', marketing: '宣传费用', otherOut: '其他支出',
};

function addMoney(amount, cat, note, silent) {
  if (!amount || isNaN(amount)) return;
  G.money += amount;
  const isIn = amount >= 0;
  const bucket = isIn ? G.finance.income : G.finance.expense;
  bucket[cat] = (bucket[cat] || 0) + Math.abs(amount);
  G.ledger.unshift({
    date: { ...G.date }, type: isIn ? 'in' : 'out', cat,
    label: note || FIN_CATS[cat] || cat, amount,
  });
  if (G.ledger.length > 400) G.ledger.length = 400;
  if (!silent && Math.abs(amount) >= 500000) {
    toast(isIn ? '资金入账' : '支出',
      `${NOTE(cat, amount)}`,
      isIn ? 'ok' : 'warn');
  }
}
function NOTE(cat, amount) {
  return `${FIN_CATS[cat] || cat}　${amount >= 0 ? '+' : ''}${U.fmtMoney(amount)}`;
}

/* ---------- 公司等级 ---------- */
function levelInfo(lv) { return COMPANY_LEVELS[(lv || G.company.level) - 1]; }
function nextLevel() { return COMPANY_LEVELS[G.company.level] || null; }
function companyQualityBonus() { return (levelInfo().quality || 0); }
function staffCap() { return levelInfo().cap; }
function upkeepMonthly() {
  const loc = LOC_MAP[G.company.location] || LOCATIONS[0];
  return levelInfo().upkeep * loc.rent * (0.7 + industryScale(G.date.y) * 0.5);
}
function canUpgrade() {
  const n = nextLevel();
  if (!n) return false;
  return G.money >= n.money && G.fame >= n.fame;
}
function upgradeCompany() {
  const n = nextLevel();
  if (!n || !canUpgrade()) return false;
  G.company.level += 1;
  pushNotice(`公司升格为「${n.name}」`, `员工上限 ${n.cap} 人，制作质量 +${n.quality}，每月维护费提升。`, 'ok');
  toast('公司升格', `${n.name} · ${n.desc}`, 'ok');
  if (typeof Achievements !== 'undefined') Achievements.check();
  return true;
}

/* ---------- 员工 ---------- */
const SALARY_BASE = 180000;
function makeName(gender) {
  const sur = U.pick(SURNAMES);
  const g = gender || (U.chance(0.5) ? 'm' : 'f');
  const giv = U.pick(g === 'f' ? GIVEN_F : GIVEN_M);
  return { name: sur + ' ' + giv, gender: g };
}
function makeEmployee(role, forceLevel, opts) {
  opts = opts || {};
  const def = ROLES[role];
  const lv = forceLevel != null ? forceLevel : U.pick([1, 1, 2, 2, 3, 3, 4, 5]);
  const nm = makeName(role === 'va' ? (U.chance(0.55) ? 'f' : 'm') : undefined);
  const skillBase = 38 + lv * 9;
  const skill = U.clamp(Math.round(skillBase + U.rand(-7, 9) + (opts.bonus || 0)), 20, 98);
  const salary = Math.round(def.base * (0.62 + skill / 100 * 0.95) * (0.85 + industryScale(G.date.y) * 0.3) / 1000) * 1000;
  const hireFee = Math.round(salary * U.rand(1.6, 2.8));
  return {
    id: U.uid(), name: nm.name, gender: nm.gender, role, level: lv, skill,
    salary, hireFee, age: U.randInt(21, 46), fame: role === 'va' ? Math.round(Math.max(0, (lv - 2) * U.randInt(4, 14))) : 0,
    mood: 80, hired: false, workedOn: 0,
  };
}
function roleName(r) { return (ROLES[r] && ROLES[r].name) || r; }
function refreshJobMarket() {
  const pool = [];
  const loc = LOC_MAP[G.company.location] || LOCATIONS[0];
  const roles = Object.keys(ROLES);
  const n = 6 + G.company.level;
  for (let i = 0; i < n; i++) {
    const role = U.pick(roles);
    pool.push(makeEmployee(role, null, { bonus: Math.round((loc.talent - 1) * 20 + companyQualityBonus() * 0.5) }));
  }
  // 保证早期可招到核心岗位
  ['director', 'writer', 'animator', 'producer'].forEach((r, i) => {
    if (i < 2 && !pool.some(e => e.role === r)) pool.push(makeEmployee(r, null, { bonus: Math.round((loc.talent - 1) * 20) }));
  });
  G.jobMarket = pool;
}
function staffOf(role) { return G.employees.filter(e => e.role === role); }
function staffGroup(group) { return G.employees.filter(e => ROLES[e.role].group === group); }
function hasRole(role) { return G.employees.some(e => e.role === role); }
function hireEmployee(id) {
  const i = G.jobMarket.findIndex(e => e.id === id);
  if (i < 0) return { ok: false, msg: '这个人已经不在人才市场了。' };
  const e = G.jobMarket[i];
  if (G.employees.length >= staffCap()) return { ok: false, msg: `员工名额已满（上限 ${staffCap()} 人），先升格公司吧。` };
  if (G.money < e.hireFee) return { ok: false, msg: '资金不足以支付签约费。' };
  addMoney(-e.hireFee, 'salary', `签约 ${e.name}（${roleName(e.role)}）`, true);
  e.hired = true; e.hiredAt = { ...G.date };
  G.employees.push(e);
  G.jobMarket.splice(i, 1);
  G.totals.hired = (G.totals.hired || 0) + 1;
  if (typeof Achievements !== 'undefined') Achievements.check();
  toast('签约成功', `${e.name} · ${roleName(e.role)}　${U.fmtMoney(e.hireFee)}`, 'ok');
  return { ok: true };
}
function fireEmployee(id) {
  const i = G.employees.findIndex(e => e.id === id);
  if (i < 0) return;
  const e = G.employees[i];
  if (e.workedOn > 0 && G.projects.some(p => p.status === 'making' && p.crew && p.crew.includes(e.id))) {
    return { ok: false, msg: '该员工正在参与制作中的番剧，无法解雇。' };
  }
  G.employees.splice(i, 1);
  toast('已解雇', `${e.name} 离开了公司。`, 'warn');
  return { ok: true };
}

/* ---------- 类型解锁 ---------- */
function hasType(id) { return G.unlockedTypes.includes(id); }
function researchCost(id) {
  const base = 4500000 * (1 + G.researchCount * 0.55) * industryScale(G.date.y);
  return Math.round(base / 10000) * 10000;
}
function canResearch(id) {
  if (hasType(id)) return false;
  return G.money >= researchCost(id);
}

/* ---------- 新游戏 ---------- */
function newGame(opts) {
  const mode = opts.mode || 'real';
  G.mode = mode;
  G.started = true;
  G.speed = 0;
  G.date = { y: 1970, m: 1, d: 1 };
  G.company = { name: opts.name, location: opts.location, mainType: opts.mainType, level: 1 };
  G.money = mode === 'sandbox' ? 9999990000000 : 80000000;
  G.fame = 0; G.fans = 0;
  G.employees = []; G.jobMarket = [];
  G.projects = []; G.works = []; G.mangaOffers = []; G.mangaArchive = [];
  G.ledger = []; G.finance = { income: {}, expense: {} };
  G.totals = { produced: 0, episodes: 0, awards: 0, bestScore: 0, bestRating: 0, bestViews: 0, hired: 0 };
  G.achievements = {};
  G.awards = {};
  G.flags = {}; G.lastMonth = 197001; G.notices = []; G.log = [];
  G.unlockedTypes = [opts.mainType];
  G.researchCount = 0;
  // 主打类型 + 3 个随机额外类型
  const others = ANIME_TYPES.filter(t => t.id !== opts.mainType).map(t => t.id);
  U.shuffle(others).slice(0, 3).forEach(id => G.unlockedTypes.push(id));

  G.worldWorks = WORLD_WORKS.map(w => ({ ...w }));
  refreshJobMarket();
  // 初始团队：导演、编剧、动画师
  ['director', 'writer', 'animator'].forEach(r => {
    const e = makeEmployee(r, 2);
    e.hired = true; e.hiredAt = { y: 1970, m: 1, d: 1 };
    G.employees.push(e);
  });
  G.worldWorks.forEach(w => { Sim.enrichWorldWork(w); });
  saveGame(true);
}

/* ---------- 存档 ---------- */
function saveGame(silent) {
  try {
    const snap = JSON.parse(JSON.stringify({ ...G, worldWorks: undefined }));
    localStorage.setItem(SAVE_KEY, JSON.stringify(snap));
    if (!silent) toast('已保存', '存档写入本地浏览器。', 'ok');
    return true;
  } catch (e) {
    if (!silent) toast('保存失败', String(e.message || e), 'bad');
    return false;
  }
}
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) { return null; }
}
function applySave(snap) {
  const keepWorld = G.worldWorks;
  Object.keys(G).forEach(k => delete G[k]);
  Object.assign(G, snap);
  G.worldWorks = keepWorld && keepWorld.length ? keepWorld : WORLD_WORKS.map(w => ({ ...w }));
  if (!G.worldWorks.length || !G.worldWorks[0].avgScore) {
    G.worldWorks = WORLD_WORKS.map(w => ({ ...w }));
    G.worldWorks.forEach(w => Sim.enrichWorldWork(w));
  }
  if (!G.notices) G.notices = [];
  if (!G.achievements) G.achievements = {};
  if (!G.awards) G.awards = {};
  if (!G.totals) G.totals = { produced: 0, episodes: 0, awards: 0, bestScore: 0, bestRating: 0, bestViews: 0, hired: 0 };
  if (G.totals.hired == null) G.totals.hired = 0;
  G.speed = 0;
}
function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
}
function wipeSave() { localStorage.removeItem(SAVE_KEY); }

/* ---------- 通知 / 日志 ---------- */
function pushNotice(title, body, tone) {
  G.notices.unshift({ id: U.uid(), date: { ...G.date }, title, body, tone: tone || '' });
  if (G.notices.length > 40) G.notices.length = 40;
}
function logLine(text) {
  G.log.unshift({ date: { ...G.date }, text });
  if (G.log.length > 120) G.log.length = 120;
}
