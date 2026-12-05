/* ===== 界面外壳 ===== */
const Views = {};
const Actions = {};
const UI = {
  view: 'company',
  timer: null,
  tickAcc: 0,
  tickCount: 0,
  autoViews: { company: 1, tv: 1, reviews: 1, streaming: 1, rankings: 1, finance: 1, settings: 1, manga: 1, lab: 1 },
  introStep: 0,
  introData: { mode: 'real', name: '', location: 'suginami', mainType: '' },
};

/* ---------- Toast ---------- */
function toast(title, sub, tone, ms) {
  const root = U.$('#toastRoot');
  if (!root) return;
  const el = U.els('div', { class: 'toast ' + (tone || '') });
  el.innerHTML = `<b>${U.esc(title)}</b>${sub ? `<span class="s">${U.esc(sub)}</span>` : ''}`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .3s, transform .3s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    setTimeout(() => el.remove(), 320);
  }, ms || 3600);
}

/* ---------- 模态框 ---------- */
const Modal = {
  open(opts) {
    const root = U.$('#modalRoot');
    root.classList.add('show');
    root.innerHTML = '';
    const mask = U.els('div', { class: 'modal-mask', onclick: () => { if (opts.maskClose !== false) Modal.close(); } });
    const wrap = U.els('div', { class: 'modal-wrap' });
    const box = U.els('div', { class: 'modal ' + (opts.wide ? 'wide' : '') });
    const head = U.els('div', { class: 'modal-head' });
    head.appendChild(U.els('div', {}, `<h3>${U.esc(opts.title || '')}</h3>${opts.sub ? `<div class="sub">${U.esc(opts.sub)}</div>` : ''}`));
    const x = U.els('button', { class: 'modal-x', onclick: () => Modal.close() }, '✕');
    head.appendChild(x);
    const body = U.els('div', { class: 'modal-body' });
    if (typeof opts.body === 'string') body.innerHTML = opts.body;
    else if (opts.body) body.appendChild(opts.body);
    const foot = U.els('div', { class: 'modal-foot' });
    if (opts.foot) {
      if (typeof opts.foot === 'string') foot.innerHTML = opts.foot;
      else if (Array.isArray(opts.foot)) opts.foot.forEach(b => foot.appendChild(b));
      else foot.appendChild(opts.foot);
    }
    if (opts.footHtml) foot.innerHTML = opts.footHtml;
    box.appendChild(head); box.appendChild(body); box.appendChild(foot);
    wrap.appendChild(box); root.appendChild(mask); root.appendChild(wrap);
    this._onClose = opts.onClose || null;
    if (opts.after) opts.after(box);
    return box;
  },
  close() {
    const root = U.$('#modalRoot');
    if (!root) return;
    root.classList.remove('show');
    root.innerHTML = '';
    if (this._onClose) { const f = this._onClose; this._onClose = null; f(); }
  },
  isOpen() { return U.$('#modalRoot').classList.contains('show'); },
};

function confirmDialog(title, body, okText, cancelText) {
  return new Promise(resolve => {
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      Modal.close();
      resolve(v);
    };
    const ok = U.els('button', { class: 'btn', onclick: () => finish(true) }, okText || '确定');
    const cancel = U.els('button', { class: 'btn ghost', onclick: () => finish(false) }, cancelText || '取消');
    Modal.open({ title, body, foot: [cancel, ok], maskClose: false, onClose: () => { if (!done) { done = true; resolve(false); } } });
  });
}

function selectDialog(title, body, options) {
  return new Promise(resolve => {
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      Modal.close();
      resolve(v);
    };
    const wrap = U.els('div');
    options.forEach(o => {
      const b = U.els('button', { class: 'btn ghost btn-block', style: 'margin-bottom:10px;justify-content:flex-start' });
      b.innerHTML = `<div style="text-align:left"><b>${U.esc(o.label)}</b><div class="tiny muted" style="margin-top:3px">${U.esc(o.desc || '')}</div></div>`;
      b.onclick = () => finish(o.value);
      wrap.appendChild(b);
    });
    Modal.open({ title, body, foot: [U.els('button', { class: 'btn ghost', onclick: () => finish(null) }, '取消')], onClose: () => { if (!done) { done = true; resolve(null); } } });
  });
}

/* ---------- 导航 ---------- */
function switchView(name) {
  if (!Views[name]) return;
  UI.view = name;
  U.$$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  const sidebar = U.$('.sidebar');
  if (sidebar) sidebar.classList.remove('open');
  renderView();
  U.$('#view').scrollTop = 0;
}
function renderView() {
  const v = U.$('#view');
  if (!v) return;
  if (Modal.isOpen()) return;
  const fn = Views[UI.view];
  if (!fn) return;
  const scrollTop = v.scrollTop;
  v.innerHTML = fn();
  v.scrollTop = scrollTop;
  bindView(UI.view);
}
function bindView(name) {
  // 通用 data-action 绑定
  U.$$('[data-action]', U.$('#view')).forEach(el => {
    if (el._bound) return;
    el._bound = true;
    el.addEventListener('click', e => {
      const act = el.dataset.action;
      const h = Actions[act];
      if (h) { e.preventDefault(); h(el.dataset, el); }
    });
  });
  // 带 data-change 的表单控件
  U.$$('[data-change]', U.$('#view')).forEach(el => {
    el.addEventListener('change', () => {
      const h = Actions[el.dataset.change];
      if (h) h(el.dataset, el);
    });
  });
  if (name === 'production' && typeof bindProductionEvents === 'function') bindProductionEvents();
}

/* ---------- HUD ---------- */
function updateHUD() {
  const lv = levelInfo();
  U.$('#clockDate').textContent = U.dateLabel(G.date);
  U.$('#clockEra').textContent = U.era(G.date.y) + ' · ' + lv.name;
  U.$('#hudMoney').textContent = G.mode === 'sandbox' ? '∞' : U.fmtMoney(G.money);
  U.$('#hudFame').textContent = Math.round(G.fame).toLocaleString();
  U.$('#hudFans').textContent = (G.fans >= 10000 ? (G.fans / 10000).toFixed(1) + ' 億' : G.fans.toFixed(0) + ' 万');
  U.$('#hudLevel').textContent = 'Lv.' + G.company.level;
  U.$('#brandCompany').textContent = G.company.name;
  U.$('#verNo').textContent = G.version;
}
function setSpeed(sp) {
  G.speed = sp;
  U.$$('#speedCtl .sp').forEach(b => b.classList.toggle('active', +b.dataset.speed === sp));
}
function startClock() {
  if (UI.timer) clearInterval(UI.timer);
  UI.timer = setInterval(() => {
    if (!G.started || G.speed === 0) return;
    UI.tickAcc += 100;
    const interval = { 1: 320, 2: 160, 4: 80, 8: 38 }[G.speed] || 320;
    if (UI.tickAcc >= interval) {
      UI.tickAcc = 0;
      Sim.tick();
      if (!G.started) return;
      updateHUD();
      UI.tickCount++;
      if (UI.autoViews[UI.view] && UI.tickCount % 12 === 0) {
        renderView();
      } else if (UI.view === 'production') {
        const p = U.$('#projectList');
        if (p && UI.tickCount % 8 === 0) refreshProjectProgress();
      }
    }
  }, 100);
}

/* ---------- 开场流程 ---------- */
function showIntro() {
  UI.introStep = 0;
  const intro = U.$('#intro');
  intro.classList.remove('hidden');
  U.$('#game').classList.add('hidden');
  renderIntro();
}
function renderIntro() {
  const body = U.$('#introBody');
  if (UI.introStep === 0) {
    body.innerHTML = `
      <div class="mode-grid">
        <button class="mode-card ${UI.introData.mode === 'real' ? 'sel' : ''}" data-mode="real">
          <b>现实模式</b>
          <span>有限资金，员工要养，亏损会破产。<br>每一次立项都是一次赌博。</span>
        </button>
        <button class="mode-card ${UI.introData.mode === 'sandbox' ? 'sel' : ''}" data-mode="sandbox">
          <b>沙盒模式</b>
          <span>资金无限，其他规则完全相同。<br>专注于把作品做成传说。</span>
        </button>
      </div>
      <div class="intro-actions">
        ${hasSave() ? '<button class="btn ghost" id="introLoad">读取存档</button>' : ''}
        <button class="btn" id="introNext">下一步</button>
      </div>`;
    U.$$('.mode-card', body).forEach(c => c.addEventListener('click', () => {
      UI.introData.mode = c.dataset.mode;
      renderIntro();
    }));
    if (U.$('#introLoad')) U.$('#introLoad').onclick = () => loadAndStart();
    U.$('#introNext').onclick = () => { UI.introStep = 1; renderIntro(); };
  } else if (UI.introStep === 1) {
    const typeOpts = ANIME_TYPES.map(t => `<option value="${t.id}" ${UI.introData.mainType === t.id ? 'selected' : ''}>${t.name} — ${t.desc}</option>`).join('');
    body.innerHTML = `
      <div class="field">
        <label>公司名称</label>
        <input class="input" id="inCompanyName" maxlength="24" placeholder="例如：星野动画工作室" value="${U.esc(UI.introData.name)}">
      </div>
      <div class="field">
        <label>公司选址</label>
        <div class="grid-2" id="locGrid" style="gap:10px">
          ${LOCATIONS.map(l => `
            <button class="mode-card ${UI.introData.location === l.id ? 'sel' : ''}" data-loc="${l.id}" style="padding:13px">
              <b style="font-size:14px">${l.name}</b>
              <span style="font-size:11.5px">${l.desc}<br>房租 ×${l.rent} · 人才 ×${l.talent}</span>
            </button>`).join('')}
        </div>
      </div>
      <div class="field">
        <label>主攻番剧类型</label>
        <select class="select" id="inMainType">
          <option value="">— 选择你的招牌类型 —</option>
          ${typeOpts}
        </select>
        <div class="hint">主打类型制作质量 +5。开局额外随机解锁 3 个类型，其余需在类型研究所解锁。</div>
      </div>
      <div class="intro-actions">
        <button class="btn ghost" id="introBack">上一步</button>
        <button class="btn" id="introStart">成立公司，开始 1970</button>
      </div>`;
    U.$('#inCompanyName').addEventListener('input', e => { UI.introData.name = e.target.value; });
    U.$$('#locGrid .mode-card').forEach(c => c.addEventListener('click', () => {
      UI.introData.location = c.dataset.loc;
      U.$$('#locGrid .mode-card').forEach(x => x.classList.toggle('sel', x === c));
    }));
    U.$('#inMainType').addEventListener('change', e => { UI.introData.mainType = e.target.value; });
    U.$('#introBack').onclick = () => { UI.introStep = 0; renderIntro(); };
    U.$('#introStart').onclick = () => {
      if (!UI.introData.name.trim()) { toast('缺少公司名', '请先给公司起一个名字。', 'warn'); return; }
      if (!UI.introData.mainType) { toast('缺少主打类型', '请选择一个招牌番剧类型。', 'warn'); return; }
      newGame({
        mode: UI.introData.mode,
        name: UI.introData.name.trim(),
        location: UI.introData.location,
        mainType: UI.introData.mainType,
      });
      enterGame();
    };
  }
}

function loadAndStart() {
  const snap = loadGame();
  if (!snap) { toast('没有存档', '先开始一局新游戏吧。', 'warn'); return; }
  applySave(snap);
  Sim.resume();
  G.started = true;
  enterGame();
  toast('读取成功', `${snap.company.name} · ${snap.date.y} 年 ${snap.date.m} 月`, 'ok');
}

function enterGame() {
  U.$('#intro').classList.add('hidden');
  U.$('#game').classList.remove('hidden');
  UI.view = 'company';
  U.$$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === 'company'));
  updateHUD();
  setSpeed(0);
  renderView();
  startClock();
}

/* ---------- 更新公告 ---------- */
const CHANGELOG = [
  {
    version: '1.0.13',
    date: '2026-12-06',
    title: '宣传片 02 · 数据详解',
    items: [
      '新增宣传片 02：190 秒 1080p，逐项展示全部游戏设定数据（40 类型、603 作品、10 奖项、45 成就、公司/职位、电视台/平台/评分站、漫画库），文件位于 promo 目录。',
    ],
  },
  {
    version: '1.0.12',
    date: '2026-12-04',
    title: '宣传片 01',
    items: [
      '新增宣传片 01：80 秒 1080p，展示观众增长、公司经营、制作流程、电视与平台、颁奖礼及全部 45 个成就，文件位于 promo 目录。',
    ],
  },
  {
    version: '1.0.11',
    date: '2026-12-03',
    title: '作品库时间排序',
    items: [
      '修正番剧作品库的排序，现在严格按年份与 1–12 月排列，资料集与游戏内数据保持一致。',
    ],
  },
  {
    version: '1.0.10',
    date: '2026-12-03',
    title: '番剧更新频率',
    items: [
      '番剧企划新增更新频率设置：每日、每周、隔周、每月一话，也可自定义 1–365 天的更新间隔。',
      '播出进度按设定的频率推进，项目卡片、作品详情与企划摘要均会显示。',
    ],
  },
  {
    version: '1.0.9',
    date: '2026-12-03',
    title: '歌曲全部剧集播放',
    items: [
      '音乐制作新增「全」按钮，可一键让某首歌在全部剧集同一时间播放，再点一次恢复单集。',
    ],
  },
  {
    version: '1.0.8',
    date: '2026-12-03',
    title: '放弃企划修复',
    items: [
      '放弃企划改为弹窗内同步处理，确认后必定返回番剧制作初始页面。',
      '静态资源加版本参数，避免浏览器继续使用旧缓存导致修复不生效。',
    ],
  },
  {
    version: '1.0.7',
    date: '2026-12-03',
    title: '确认操作修复',
    items: [
      '修复确认弹窗返回值错误导致立项、公司升格、类型研究、解雇、漫画改编等确认操作无法生效的问题。',
      '立项成功后若游戏处于暂停状态，自动开始推进时间。',
    ],
  },
  {
    version: '1.0.6',
    date: '2026-12-03',
    title: '布局修复',
    items: [
      '修复左侧功能栏在窗口较矮或移动端时无法上下滚动的问题。',
      '修复创建公司页面内容超出屏幕时顶部被裁切、无法滚动查看的问题。',
    ],
  },
  {
    version: '1.0.5',
    date: '2026-12-03',
    title: '排行榜日期修正',
    items: [
      '修复排行榜、评分网站与视频平台提前显示未播出作品的问题，现在按首映/播出日期过滤，作品开播后才会出现。',
    ],
  },
  {
    version: '1.0.4',
    date: '2026-12-03',
    title: '颁奖礼与体验优化',
    items: [
      '新增年度动画大赏：2001 年起共 10 个奖项，每年 11 月 1 日公布提名、12 月 15 日颁奖，提名与获奖提升知名度，获奖额外提升收视、评分、播放量并发放奖金。',
      '歌曲制作支持自定义时长与演唱信息，并在作品详情中展示。',
      '放弃企划后留在番剧制作页面，不再跳转。',
      '设置页新增存档导入与导出，可备份为 JSON 文件或从文件恢复。',
    ],
  },
  {
    version: '1.0.3',
    date: '2026-12-03',
    title: '通关结算与成就',
    items: [
      '新增「通关页面」：2030 年 12 月 31 日结束时展示公司档案、财务总览、作品与排行榜成绩、员工与成就统计。',
      '新增成就系统：45 个成就（30 普通 / 10 稀有 / 5 传说），以成语与古诗词命名，达成时即时解锁并计入成就点数。',
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-03',
    title: '未来番剧补全',
    items: [
      '补全 2027–2030 年番剧，每年 12 个月各有 1 部，番剧库扩充至 603 部。',
    ],
  },
  {
    version: '1.0.1',
    date: '2026-12-03',
    title: '番剧库月度补全',
    items: [
      '补齐 2000–2026 年每月至少一部代表作品，番剧库由 336 部扩充至 555 部，电视台节目表、评分与播放量榜单在每月都有内容可看。',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-03',
    title: '初版发布',
    items: [
      '收录 40 种番剧类型与 1970–2026 年代表作品库，覆盖电视台、评分网站与视频平台三个时代的观众曲线。',
      '完整的公司经营：8 级公司、选址、员工容量、维护费与升格条件。',
      '番剧制作流程：片名、首映时间、平台、类型、集数、每集时长与标题、角色绘制、声优、OP/ED/插曲。',
      '员工系统：基本制作、美术 CG、音乐制作、配音与其他工作人员，含招聘市场与薪资结算。',
      '类型研究所、TV 电视台节目表、10 家评分网站、视频平台播放量、三大排行榜与收支账本。',
      '漫画改编：主动寻找或等待提案，支付授权费并按比例分成。',
      '现实 / 沙盒双模式，1970-01-01 至 2030-12-31。',
    ],
  },
];
function openChangelog() {
  const html = CHANGELOG.map(c => `
    <div class="card" style="margin-bottom:14px">
      <div class="flex-between">
        <div class="card-title">v${c.version} · ${U.esc(c.title)}</div>
        <span class="tiny muted">${c.date}</span>
      </div>
      <ul style="margin:12px 0 0;padding-left:20px;font-size:13px;line-height:1.9;color:var(--ink-2)">
        ${c.items.map(i => `<li>${U.esc(i)}</li>`).join('')}
      </ul>
    </div>`).join('');
  Modal.open({ title: '更新公告', sub: '版本号规则：1–5 项 → 第三位 +1；6–10 项 → 第二位 +1；11 项以上 → 第一位 +1', body: html, wide: true });
}

/* ---------- 结局 ---------- */
function playerRanks() {
  const all = Sim.allRanked();
  const defs = [
    ['rating', '收视率', w => achRating(w)],
    ['score', '评分', w => w.avgScore || 0],
    ['views', '播放量', w => achViews(w)],
  ];
  const res = {};
  defs.forEach(([k, label, f]) => {
    const arr = all.filter(w => f(w) > 0).sort((a, b) => f(b) - f(a));
    const idx = arr.findIndex(w => w.owner === 'player');
    res[k] = idx >= 0 ? { rank: idx + 1, total: arr.length, work: arr[idx], label } : null;
  });
  return res;
}
function showEnding() {
  if (typeof Achievements !== 'undefined') Achievements.check();
  const t = G.totals;
  const sum = Achievements.summary();
  const ranks = playerRanks();
  const inc = sumFinance(G.finance.income);
  const exp = sumFinance(G.finance.expense);
  const net = inc - exp;
  const done = G.works.filter(w => w.status === 'done');
  const bestScore = done.slice().sort((a, b) => (b.avgScore || 0) - (a.avgScore || 0))[0];
  const bestRating = done.slice().sort((a, b) => achRating(b) - achRating(a))[0];
  const bestViews = done.slice().sort((a, b) => achViews(b) - achViews(a))[0];
  const avgQ = done.length ? done.reduce((a, w) => a + w.quality, 0) / done.length : 0;
  const totalViews = done.reduce((a, w) => a + achViews(w), 0);
  const topEmp = G.employees.slice().sort((a, b) => b.skill - a.skill)[0];

  let title = '无名制作人';
  if (G.fame >= 5000 && t.awards >= 6) title = '一代传奇 · 名垂青史';
  else if (G.fame >= 2500) title = '业界巨匠';
  else if (G.fame >= 1000) title = '知名制作人';
  else if (G.fame >= 300) title = '小有名气';

  const tierBar = (tier) => {
    const T = ACHIEVEMENT_TIERS[tier], s = sum.tiers[tier];
    const pct = s.total ? s.unlocked / s.total * 100 : 0;
    return `<div style="margin-bottom:10px">
      <div class="flex-between tiny"><span>${T.name}成就</span><span>${s.unlocked}/${s.total} · ${s.points} 点</span></div>
      <div class="bar mt8 ${tier === 'legend' ? 'ok' : ''}"><i style="width:${pct}%"></i></div>
    </div>`;
  };
  const rankLine = (key) => {
    const r = ranks[key];
    if (!r) return `<div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">${['rating','score','views'].includes(key) ? '' : ''}${({ rating: '收视率', score: '评分', views: '播放量' })[key]}榜</div><div class="s">没有上榜作品</div></div><span class="pill gray">—</span></div>`;
    return `<div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">${r.label}榜 · 第 ${r.rank} 名</div><div class="s">${U.esc(r.work.title)}（共 ${r.total} 部）</div></div><span class="pill ${r.rank === 1 ? '' : 'gray'}">${r.rank === 1 ? '榜首' : 'TOP ' + Math.min(999, r.rank)}</span></div>`;
  };
  const incRows = Object.keys(G.finance.income).sort((a, b) => G.finance.income[b] - G.finance.income[a]).slice(0, 4)
    .map(k => `<div class="list-row" style="padding:6px 0"><div class="grow tiny">${FIN_CATS[k] || k}</div><span class="tiny money-pos">+${U.fmtMoney(G.finance.income[k])}</span></div>`).join('') || '<div class="tiny muted">暂无收入</div>';
  const expRows = Object.keys(G.finance.expense).sort((a, b) => G.finance.expense[b] - G.finance.expense[a]).slice(0, 4)
    .map(k => `<div class="list-row" style="padding:6px 0"><div class="grow tiny">${FIN_CATS[k] || k}</div><span class="tiny money-neg">-${U.fmtMoney(G.finance.expense[k])}</span></div>`).join('') || '<div class="tiny muted">暂无支出</div>';

  const html = `
  <div class="ending-hero">
    <div class="tiny" style="letter-spacing:.22em;color:var(--ink-3)">2030 年 12 月 31 日 · 终幕</div>
    <div class="ending-title">${U.esc(title)}</div>
    <div class="ending-company">${U.esc(G.company.name)}</div>
    <div class="chip-list" style="justify-content:center;margin-top:10px">
      <span class="pill">${G.mode === 'real' ? '现实模式' : '沙盒模式'}</span>
      <span class="pill gray">Lv.${G.company.level} ${levelInfo().name}</span>
      <span class="pill gray">${(LOC_MAP[G.company.location] || LOCATIONS[0]).name}</span>
      <span class="pill gray">主打「${typeName(G.company.mainType)}」</span>
    </div>
  </div>

  <div class="grid-4 mt16">
    <div class="kpi"><div class="k">最终资金</div><div class="v">${G.mode === 'sandbox' ? '∞' : U.fmtMoney(G.money)}</div><div class="d">累计净利 ${U.fmtMoney(net)}</div></div>
    <div class="kpi"><div class="k">名气</div><div class="v">${Math.round(G.fame)}</div><div class="d">粉丝 ${U.fmtNum(G.fans)} 万</div></div>
    <div class="kpi"><div class="k">作品</div><div class="v">${t.produced}</div><div class="d">${U.fmtInt(t.episodes)} 话 · 均质 ${avgQ.toFixed(1)}</div></div>
    <div class="kpi"><div class="k">年度大奖</div><div class="v">${t.awards}</div><div class="d">成就 ${sum.unlocked}/${sum.total}</div></div>
  </div>

  <div class="two-col mt16">
    <div class="card">
      <div class="card-head"><div class="card-title">最佳作品</div><span class="tiny muted">共 ${done.length} 部完结</span></div>
      <div class="list-row"><div class="grow"><div class="t">评分最高</div><div class="s">${bestScore ? U.esc(bestScore.title) : '—'}</div></div><b>${bestScore && bestScore.avgScore ? bestScore.avgScore : '—'}</b></div>
      <div class="list-row"><div class="grow"><div class="t">收视最高</div><div class="s">${bestRating ? U.esc(bestRating.title) : '—'}</div></div><b>${bestRating ? achRating(bestRating).toFixed(2) + '%' : '—'}</b></div>
      <div class="list-row"><div class="grow"><div class="t">播放最高</div><div class="s">${bestViews ? U.esc(bestViews.title) : '—'}</div></div><b>${bestViews ? U.fmtNum(achViews(bestViews)) : '—'}</b></div>
      <div class="list-row"><div class="grow"><div class="t">累计播放</div><div class="s">全部完结作品</div></div><b>${U.fmtNum(totalViews)}</b></div>
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title">排行榜名次</div><span class="tiny muted">与全历史作品同台</span></div>
      ${rankLine('rating')}
      ${rankLine('score')}
      ${rankLine('views')}
      <div class="hint mt8">排名在 2000 年（评分）与 2010 年（播放量）后才有意义。</div>
    </div>
  </div>

  <div class="two-col mt16">
    <div class="card">
      <div class="card-head"><div class="card-title">财务总览</div><span class="pill ${net >= 0 ? 'ok' : 'bad'}">${net >= 0 ? '盈余' : '亏损'} ${U.fmtMoney(Math.abs(net))}</span></div>
      <div class="grid-2" style="gap:10px">
        <div><div class="tiny muted mb8">累计收入 ${U.fmtMoney(inc)}</div>${incRows}</div>
        <div><div class="tiny muted mb8">累计支出 ${U.fmtMoney(exp)}</div>${expRows}</div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title">公司与团队</div></div>
      <div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">员工</div><div class="s">${G.employees.length} 人 · 上限 ${staffCap()} 人</div></div>${topEmp ? `<span class="pill gray">${U.esc(topEmp.name)} ${Math.round(topEmp.skill)}</span>` : ''}</div>
      <div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">研究</div><div class="s">解锁 ${G.unlockedTypes.length}/${ANIME_TYPES.length} 种类型</div></div><span class="pill gray">${G.researchCount} 项</span></div>
      <div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">漫画改编</div><div class="s">累计改编 ${G.mangaArchive.length} 部</div></div><span class="pill gray">${G.mangaArchive.length}</span></div>
      <div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">存续时间</div><div class="s">1970 年 1 月 — 2030 年 12 月</div></div><span class="pill gray">60 年</span></div>
    </div>
  </div>

  <div class="card mt16">
    <div class="card-head"><div class="card-title">成就</div><span class="pill">${sum.points} 点</span></div>
    ${tierBar('common')}${tierBar('rare')}${tierBar('legend')}
    <div class="hint mt8">已解锁 ${sum.unlocked} / ${sum.total}。可在「成就」页查看完整列表。</div>
  </div>

  <div class="notice mt16">${G.mode === 'real' ? '现实模式下，你把一家小工作室带到了 2030 年。' : '沙盒模式里，你写下了一段属于自己的动画史。'}</div>`;

  Modal.open({
    title: '通关 · 最终结算', body: html, wide: true, maskClose: false,
    foot: [
      U.els('button', { class: 'btn ghost', onclick: () => { Modal.close(); switchView('achievements'); } }, '查看成就'),
      U.els('button', { class: 'btn', onclick: () => { Modal.close(); showIntro(); } }, '重新开始'),
    ],
  });
}
function showBankrupt() {
  const html = `
    <div class="notice" style="background:#fff0f3;border-color:#f8d9e0">
      <b>资金链断裂</b>　公司账目已无法维持，制作委员会撤回了投资。
    </div>
    <div class="grid-3 mt16">
      <div class="kpi"><div class="k">存活到</div><div class="v">${G.date.y}</div><div class="d">${G.date.m} 月</div></div>
      <div class="kpi"><div class="k">制作作品</div><div class="v">${G.totals.produced}</div><div class="d">${U.fmtInt(G.totals.episodes)} 话</div></div>
      <div class="kpi"><div class="k">名气</div><div class="v">${Math.round(G.fame)}</div><div class="d">粉丝 ${U.fmtNum(G.fans)} 万</div></div>
    </div>`;
  Modal.open({
    title: '公司破产', body: html, maskClose: false,
    foot: [
      U.els('button', { class: 'btn ghost', onclick: () => { Modal.close(); loadAndStart(); } }, '读取上次存档'),
      U.els('button', { class: 'btn', onclick: () => { Modal.close(); showIntro(); } }, '重新开始'),
    ],
  });
}

/* ---------- 初始化 ---------- */
function initShell() {
  U.$$('.nav-item').forEach(b => {
    b.addEventListener('click', () => switchView(b.dataset.view));
  });
  U.$$('#speedCtl .sp').forEach(b => {
    b.addEventListener('click', () => setSpeed(+b.dataset.speed));
  });
  U.$('#openChangelog').addEventListener('click', openChangelog);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') Modal.close();
    if (e.code === 'Space' && G.started && !Modal.isOpen() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault();
      setSpeed(G.speed === 0 ? 1 : 0);
    }
  });
  // 移动端菜单按钮
  const bar = U.$('.topbar-left');
  if (bar) {
    const btn = U.els('button', { class: 'btn ghost sm', style: 'display:none' }, '☰');
    btn.id = 'mobileNav';
    btn.addEventListener('click', () => U.$('.sidebar').classList.toggle('open'));
    bar.insertBefore(btn, bar.firstChild);
    const mq = window.matchMedia('(max-width: 980px)');
    const apply = () => { btn.style.display = mq.matches ? 'inline-flex' : 'none'; };
    mq.addEventListener('change', apply); apply();
  }
}
