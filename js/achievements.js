/* ===== 成就系统（45 个：30 普通 / 10 稀有 / 5 传说） ===== */
const ACHIEVEMENT_TIERS = {
  common: { name: '普通', points: 10, mark: '✦' },
  rare:   { name: '稀有', points: 30, mark: '✧' },
  legend: { name: '传说', points: 100, mark: '★' },
};

const ACHIEVEMENTS = [
  /* ---- 普通 30 ---- */
  { id: 'debut',     name: '初出茅庐', tier: 'common', desc: '完成第一部作品。', check: () => G.totals.produced >= 1 },
  { id: 'firstdone', name: '小试牛刀', tier: 'common', desc: '有一部作品顺利完结。', check: () => G.works.filter(w => w.status === 'done').length >= 1 },
  { id: 'profit',    name: '开门大吉', tier: 'common', desc: '单部作品收入超过制作成本。', check: () => G.works.some(w => (w.revenue || 0) > (w.cost || 0) && w.cost > 0) },
  { id: 'lv2',       name: '蒸蒸日上', tier: 'common', desc: '公司升格至「小型制作会社」。', check: () => G.company.level >= 2 },
  { id: 'lv3',       name: '步步高升', tier: 'common', desc: '公司升格至「独立动画公司」。', check: () => G.company.level >= 3 },
  { id: 'lv4',       name: '更上层楼', tier: 'common', desc: '公司升格至「知名动画工作室」。', check: () => G.company.level >= 4 },
  { id: 'lv5',       name: '独当一面', tier: 'common', desc: '公司升格至「一线制作公司」。', check: () => G.company.level >= 5 },
  { id: 'lv6',       name: '名扬四方', tier: 'common', desc: '公司升格至「业界中坚」。', check: () => G.company.level >= 6 },
  { id: 'lv7',       name: '如日中天', tier: 'common', desc: '公司升格至「动画帝国」。', check: () => G.company.level >= 7 },
  { id: 'lv8',       name: '登峰造极', tier: 'common', desc: '公司升格至「传奇殿堂」。', check: () => G.company.level >= 8 },
  { id: 'staff5',    name: '广纳贤才', tier: 'common', desc: '在职员工达到 5 人。', check: () => G.employees.length >= 5 },
  { id: 'staff15',   name: '人才济济', tier: 'common', desc: '在职员工达到 15 人。', check: () => G.employees.length >= 15 },
  { id: 'staff30',   name: '桃李满门', tier: 'common', desc: '在职员工达到 30 人。', check: () => G.employees.length >= 30 },
  { id: 'fame100',   name: '初露锋芒', tier: 'common', desc: '名气达到 100。', check: () => G.fame >= 100 },
  { id: 'fame500',   name: '小有名气', tier: 'common', desc: '名气达到 500。', check: () => G.fame >= 500 },
  { id: 'fame1500',  name: '声名鹊起', tier: 'common', desc: '名气达到 1500。', check: () => G.fame >= 1500 },
  { id: 'fans100',   name: '众望所归', tier: 'common', desc: '粉丝达到 100 万。', check: () => G.fans >= 100 },
  { id: 'fans1000',  name: '万人空巷', tier: 'common', desc: '粉丝达到 1000 万。', check: () => G.fans >= 1000 },
  { id: 'score80',   name: '一鸣惊人', tier: 'common', desc: '单部作品评分达到 8.0。', check: () => G.totals.bestScore >= 8.0 },
  { id: 'score85',   name: '口碑载道', tier: 'common', desc: '单部作品评分达到 8.5。', check: () => G.totals.bestScore >= 8.5 },
  { id: 'rating15',  name: '家喻户晓', tier: 'common', desc: '单部作品平均收视率达到 15%。', check: () => G.totals.bestRating >= 15 },
  { id: 'views10m',  name: '万人瞩目', tier: 'common', desc: '单部作品播放量达到 1000 万。', check: () => G.totals.bestViews >= 1e7 },
  { id: 'types10',   name: '博览群书', tier: 'common', desc: '累计解锁 10 种番剧类型。', check: () => G.unlockedTypes.length >= 10 },
  { id: 'types20',   name: '学富五车', tier: 'common', desc: '累计解锁 20 种番剧类型。', check: () => G.unlockedTypes.length >= 20 },
  { id: 'types30',   name: '学贯中西', tier: 'common', desc: '累计解锁 30 种番剧类型。', check: () => G.unlockedTypes.length >= 30 },
  { id: 'songs3',    name: '余音绕梁', tier: 'common', desc: '一部作品包含 3 首以上歌曲。', check: () => G.works.some(w => (w.songs || []).length >= 3) },
  { id: 'skill85',   name: '人才出众', tier: 'common', desc: '拥有一名技能 85 以上的员工。', check: () => G.employees.some(e => e.skill >= 85) },
  { id: 'hired10',   name: '伯乐相马', tier: 'common', desc: '累计签约 10 名员工。', check: () => (G.totals.hired || 0) >= 10 },
  { id: 'produced5', name: '笔耕不辍', tier: 'common', desc: '累计完成 5 部作品。', check: () => G.totals.produced >= 5 },
  { id: 'income1e8', name: '积少成多', tier: 'common', desc: '累计收入达到 1 亿日元。', check: () => sumFinance(G.finance.income) >= 1e8 },

  /* ---- 稀有 10 ---- */
  { id: 'produced15', name: '名垂青史', tier: 'rare', desc: '累计完成 15 部作品。', check: () => G.totals.produced >= 15 },
  { id: 'score90',    name: '高山流水', tier: 'rare', desc: '单部作品评分达到 9.0。', check: () => G.totals.bestScore >= 9.0 },
  { id: 'topScore',   name: '独占鳌头', tier: 'rare', desc: '你的作品登顶评分排行榜。', check: () => playerTops('score') },
  { id: 'topRating',  name: '首屈一指', tier: 'rare', desc: '你的作品登顶收视率排行榜。', check: () => playerTops('rating') },
  { id: 'topViews',   name: '冠绝一时', tier: 'rare', desc: '你的作品登顶播放量排行榜。', check: () => playerTops('views') },
  { id: 'rich',       name: '富甲一方', tier: 'rare', desc: '持有资金达到 100 亿日元。', check: () => G.money >= 1e10 },
  { id: 'staff50',    name: '桃李天下', tier: 'rare', desc: '在职员工达到 50 人。', check: () => G.employees.length >= 50 },
  { id: 'quality90',  name: '妙笔生花', tier: 'rare', desc: '单部作品制作质量达到 90。', check: () => G.works.some(w => w.quality >= 90) },
  { id: 'cost5e8',    name: '一掷千金', tier: 'rare', desc: '单部作品制作成本达到 5 亿日元。', check: () => G.works.some(w => (w.cost || 0) >= 5e8) },
  { id: 'survive',    name: '源远流长', tier: 'rare', desc: '公司达到 Lv5 并坚持到 2030 年。', check: () => G.date.y >= 2030 && G.company.level >= 5 },

  /* ---- 传说 5 ---- */
  { id: 'fame5000',  name: '万古流芳', tier: 'legend', desc: '名气达到 5000，且累计完成 30 部作品。', check: () => G.fame >= 5000 && G.totals.produced >= 30 },
  { id: 'score95',   name: '空前绝后', tier: 'legend', desc: '单部作品评分达到 9.5。', check: () => G.totals.bestScore >= 9.5 },
  { id: 'fans1e8',   name: '登高一呼', tier: 'legend', desc: '粉丝突破 1 亿。', check: () => G.fans >= 10000 },
  { id: 'money1t',   name: '富可敌国', tier: 'legend', desc: '持有资金达到 1 兆日元。', check: () => G.money >= 1e12 },
  { id: 'legend',    name: '流芳百世', tier: 'legend', desc: '名气 8000、获得 10 次年度大奖，并有 3 部评分 9.0 以上的作品。', check: () => G.fame >= 8000 && G.totals.awards >= 10 && G.works.filter(w => (w.avgScore || 0) >= 9.0).length >= 3 },
];

function sumFinance(obj) {
  return Object.keys(obj || {}).reduce((a, k) => a + (obj[k] || 0), 0);
}
function achRating(w) {
  if (w.avgRating != null) return w.avgRating;
  if (w.ratings && w.ratings.length) return w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length;
  return w.tvRating || 0;
}
function achViews(w) { return w.viewTotal != null ? w.viewTotal : (w.viewCount || 0); }
function playerTops(metric) {
  let all = [];
  try { all = Sim.allRanked(); } catch (e) { return false; }
  let best = null, bestVal = -1;
  all.forEach(w => {
    let v = 0;
    if (metric === 'score') v = w.avgScore || 0;
    else if (metric === 'rating') v = achRating(w);
    else v = achViews(w);
    if (v > bestVal) { bestVal = v; best = w; }
  });
  return !!(best && best.owner === 'player' && bestVal > 0);
}

const Achievements = {
  check() {
    if (!G.achievements) G.achievements = {};
    const unlocked = [];
    ACHIEVEMENTS.forEach(a => {
      if (G.achievements[a.id]) return;
      let ok = false;
      try { ok = !!a.check(); } catch (e) { ok = false; }
      if (ok) {
        G.achievements[a.id] = `${G.date.y}.${G.date.m}.${G.date.d}`;
        unlocked.push(a);
      }
    });
    if (unlocked.length) {
      unlocked.forEach(a => pushNotice(`成就解锁 · ${a.name}`, a.desc, a.tier === 'legend' ? 'ok' : ''));
      toast('成就解锁', unlocked.map(a => a.name).join('、'), 'ok', 5200);
      saveGame(true);
    }
    return unlocked;
  },

  isUnlocked(id) { return !!(G.achievements && G.achievements[id]); },
  summary() {
    const tiers = {
      common: { total: 0, unlocked: 0, points: 0 },
      rare: { total: 0, unlocked: 0, points: 0 },
      legend: { total: 0, unlocked: 0, points: 0 },
    };
    let points = 0, unlocked = 0;
    ACHIEVEMENTS.forEach(a => {
      const t = tiers[a.tier];
      t.total++;
      if (this.isUnlocked(a.id)) {
        t.unlocked++; unlocked++;
        t.points += ACHIEVEMENT_TIERS[a.tier].points;
        points += ACHIEVEMENT_TIERS[a.tier].points;
      }
    });
    return { total: ACHIEVEMENTS.length, unlocked, points, tiers };
  },
  list() {
    return ACHIEVEMENTS.map(a => ({
      ...a,
      unlocked: this.isUnlocked(a.id),
      date: G.achievements ? G.achievements[a.id] : null,
    }));
  },
};
