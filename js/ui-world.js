/* ===== 类型研究所 ===== */
Views.lab = function () {
  const unlocked = G.unlockedTypes.length;
  const cards = ANIME_TYPES.map(t => {
    const has = hasType(t.id);
    const cost = researchCost(t.id);
    const pop = typePop(t.id, G.date.y);
    return `
      <div class="card" style="padding:15px;${has ? 'border-color:var(--pink-200);background:linear-gradient(160deg,#fff,var(--pink-50))' : ''}">
        <div class="flex-between">
          <div class="card-title" style="font-size:14px">${t.name}</div>
          ${has ? '<span class="pill ok">已解锁</span>' : '<span class="pill gray">未解锁</span>'}
        </div>
        <div class="tiny muted mt8" style="line-height:1.6;min-height:34px">${t.desc}</div>
        <div class="flex-between mt12">
          <span class="tiny">当前流行度 <b>${pop.toFixed(2)}</b></span>
          ${has ? '' : `<button class="btn soft xs" data-action="research" data-id="${t.id}" ${canResearch(t.id) ? '' : 'disabled'}>研究 ${U.fmtMoney(cost)}</button>`}
        </div>
        <div class="bar mt8"><i style="width:${Math.min(100, pop / 1.4 * 100)}%"></i></div>
      </div>`;
  }).join('');
  return `
  <div class="page-head">
    <div><div class="page-title">类型研究所<small>RESEARCH LAB</small></div><div class="page-desc">每一种类型的观众口味都在随时代变化。花资金把它纳入你的制作范围。</div></div>
    <span class="pill">已解锁 ${unlocked} / ${ANIME_TYPES.length}</span>
  </div>
  <div class="notice mb16">研究费用随已研究数量与时代通胀上升。开业时已拥有主打类型与 3 个随机类型。研究越多，制作质量也略有加成。</div>
  <div class="grid-cards">${cards}</div>`;
};

Actions.research = async function (ds) {
  const id = ds.id;
  const t = TYPE_MAP[id];
  if (!t || hasType(id)) return;
  const cost = researchCost(id);
  if (G.money < cost) { toast('资金不足', `研究 ${t.name} 需要 ${U.fmtMoney(cost)}。`, 'bad'); return; }
  if (!(await confirmDialog(`研究「${t.name}」`, `花费 ${U.fmtMoney(cost)}，解锁该类型的制作能力。`, '开始研究'))) return;
  addMoney(-cost, 'research', `研究类型「${t.name}」`, true);
  G.unlockedTypes.push(id);
  G.researchCount++;
  if (typeof Achievements !== 'undefined') Achievements.check();
  toast('研究完成', `已解锁「${t.name}」。`, 'ok');
  pushNotice(`研究完成：${t.name}`, `花费 ${U.fmtMoney(cost)}，类型已纳入制作范围。`, 'ok');
  updateHUD(); renderView();
};

/* ===== 电视台 ===== */
UI.tv = { station: 'fuji' };

Views.tv = function () {
  const stations = TV_STATIONS.filter(s => s.since <= G.date.y);
  if (!stations.some(s => s.id === UI.tv.station)) UI.tv.station = stations[0].id;
  const st = Sim.station(UI.tv.station);
  const y = G.date.y, m = G.date.m;

  const monthWorks = G.worldWorks.filter(w => w.year === y && w.month === m && w.stationId === st.id);
  const playerWorks = G.works.filter(w => w.premiere.y === y && w.premiere.m === m && w.platform.tvId === st.id);
  const all = monthWorks.concat(playerWorks);

  const rows = all.map(w => {
    const rating = w.avgRating != null ? w.avgRating : (w.ratings && w.ratings.length ? (w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length).toFixed(2) : (w.tvRating || '—'));
    return `<div class="list-row">
      <div class="avatar ${w.owner === 'player' ? '' : 'blue'}">${U.initials(w.title)}</div>
      <div class="grow">
        <div class="t">${U.esc(w.title)}${w.owner === 'player' ? ' <span class="pill">我的作品</span>' : ''}</div>
        <div class="s">${typeName(w.type)} · 质量 ${typeof w.quality === 'number' ? w.quality.toFixed(1) : w.quality}</div>
      </div>
      <div class="right"><div class="small">收视 <b>${rating}%</b></div><div class="tiny muted">${w.owner === 'player' ? '播出中' : '已完结'}</div></div>
    </div>`;
  }).join('') || `<div class="empty">${st.name} 在这个月没有新番开播。换个频道或月份看看。</div>`;

  const stationTabs = stations.map(s => `<button class="tab ${s.id === UI.tv.station ? 'active' : ''}" data-action="tvStation" data-id="${s.id}">${s.name}</button>`).join('');

  const schedule = monthWorks.slice(0, 8).map(w => `<div class="list-row"><div class="grow"><div class="t">${w.month} 月 · ${U.esc(w.title)}</div><div class="s">${typeName(w.type)}</div></div><span class="pill gray">${w.quality.toFixed(0)}</span></div>`).join('') || '<div class="muted small">本月无新番。</div>';

  return `
  <div class="page-head">
    <div><div class="page-title">TV 电视台<small>TELEVISION</small></div><div class="page-desc">${y} 年 ${m} 月。电视台的规模决定了收视基本盘，也决定了 TV 展费的上限。</div></div>
    <span class="pill">${stations.length} 个频道</span>
  </div>
  <div class="tabs">${stationTabs}</div>
  <div class="two-col">
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">${st.name} · 本月节目</div><div class="card-sub">${st.desc}</div></div>
        <span class="pill gray">规模 ${st.scale} · 展费 ×${st.feeMul}</span>
      </div>
      ${rows}
    </div>
    <div>
      <div class="card">
        <div class="card-head"><div class="card-title">频道情报</div></div>
        <div class="kpi"><div class="k">覆盖规模</div><div class="v">${st.scale}</div><div class="d">影响收视率与展费</div></div>
        <div class="kpi mt12"><div class="k">TV 展费系数</div><div class="v">×${st.feeMul}</div><div class="d">与收视率、观众规模综合计算</div></div>
        <div class="hint mt12">想上更好的时段与频道？提升公司等级与名气后，电视台会更愿意合作。</div>
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">本月新番一览</div><span class="tiny muted">${monthWorks.length} 部</span></div>
        ${schedule}
      </div>
    </div>
  </div>`;
};
Actions.tvStation = function (ds) { UI.tv.station = ds.id; renderView(); };

/* ===== 评分网站 ===== */
UI.reviews = { year: null, sort: 'score' };

Views.reviews = function () {
  if (G.date.y < RULES.reviewsSince) {
    return `<div class="page-head"><div><div class="page-title">评分网站<small>REVIEWS</small></div></div></div>
      <div class="card empty" style="padding:60px 20px">
        <b>评分网站尚未出现</b>
        2000 年之后，网络评分文化才会兴起。现在大家只在茶余饭后聊起昨晚的番剧。
      </div>`;
  }
  const years = [];
  for (let y = RULES.reviewsSince; y <= G.date.y; y++) years.push(y);
  const year = UI.reviews.year && UI.reviews.year <= G.date.y ? UI.reviews.year : G.date.y;
  const list = Sim.allRanked().filter(w => w.avgScore != null && workYear(w) <= year).sort((a, b) => b.avgScore - a.avgScore);
  const top = list.slice(0, 30);
  const rows = top.map((w, i) => `
    <div class="rank-row">
      <div class="rank-no ${i === 0 ? 'g1' : i === 1 ? 'g2' : i === 2 ? 'g3' : ''}">${i + 1}</div>
      <div class="rank-bar">
        <div class="t" style="font-size:13.5px;font-weight:700">${U.esc(w.title)} ${w.owner === 'player' ? '<span class="pill">我的</span>' : ''}</div>
        <div class="s tiny muted">${typeName(w.type)} · ${w.year} 年</div>
      </div>
      <div class="right nowrap"><b style="font-size:16px;color:var(--pink-600)">${w.avgScore.toFixed(2)}</b><div class="tiny muted">/ 10</div></div>
      <button class="btn ghost xs" data-action="reviewDetail" data-id="${w.id}">10 站</button>
    </div>`).join('') || '<div class="empty">该年度还没有评分数据。</div>';

  const yearsOpts = years.slice().reverse().map(y => `<option value="${y}" ${y === year ? 'selected' : ''}>${y} 年</option>`).join('');
  const siteStats = REVIEW_SITES.map(s => {
    const vals = list.slice(0, 10);
    return `<div class="kpi"><div class="k">${s.name}</div><div class="v" style="font-size:15px">${vals.length ? (vals.reduce((a, w) => a + w.scores[REVIEW_SITES.indexOf(s)], 0) / vals.length).toFixed(1) : '—'}</div><div class="d">TOP10 均分</div></div>`;
  }).join('');

  return `
  <div class="page-head">
    <div><div class="page-title">评分网站<small>REVIEWS · 10 SITES</small></div><div class="page-desc">10 家评分网站的综合视角。分数是主观的，但平均值会说真话。</div></div>
    <select class="select" data-change="reviewYear" style="width:120px">${yearsOpts}</select>
  </div>
  <div class="two-col">
    <div class="card">
      <div class="card-head"><div class="card-title">年度评分排行</div><span class="tiny muted">截至 ${year} 年 · ${list.length} 部</span></div>
      ${rows}
    </div>
    <div>
      <div class="card">
        <div class="card-head"><div class="card-title">10 家网站</div></div>
        ${REVIEW_SITES.map(s => `<div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">${s.name}</div><div class="s">${s.bias > 0.1 ? '口味偏宽容' : s.bias < -0.1 ? '口味偏严格' : '口味中立'}</div></div><span class="pill gray">权重 ${s.strict.toFixed(2)}</span></div>`).join('')}
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">本站 TOP10 均分</div></div>
        <div class="grid-2" style="gap:8px">${siteStats}</div>
      </div>
    </div>
  </div>`;
};

Actions.reviewYear = function (ds, el) {
  UI.reviews.year = +el.value;
  renderView();
};

Actions.reviewDetail = function (ds) {
  const w = Sim.allRanked().find(x => x.id === ds.id);
  if (!w) return;
  const body = `
    <div class="flex mb16"><div class="avatar lg">${U.initials(w.title)}</div><div><div class="card-title">${U.esc(w.title)}</div><div class="tiny muted">${typeName(w.type)} · ${w.year} 年 · 质量 ${typeof w.quality === 'number' ? w.quality.toFixed(1) : w.quality}</div></div></div>
    <div class="review-sites">${REVIEW_SITES.map((s, i) => `<div class="site-score"><div class="sn">${s.name}</div><div class="sv">${w.scores ? w.scores[i] : '—'}</div></div>`).join('')}</div>
    <div class="kpi mt16"><div class="k">综合评分</div><div class="v">${w.avgScore != null ? w.avgScore.toFixed(2) : '—'} / 10</div></div>`;
  Modal.open({ title: '评分详情', body, wide: true });
};

/* ===== 视频平台 ===== */
UI.streaming = { platform: 'danmaku' };

Views.streaming = function () {
  if (G.date.y < RULES.streamingSince) {
    return `<div class="page-head"><div><div class="page-title">视频平台<small>STREAMING</small></div></div></div>
      <div class="card empty" style="padding:60px 20px"><b>视频平台尚未诞生</b>2010 年，网络流媒体才会改变整个行业。此前的番剧只能依靠电视台。</div>`;
  }
  const list = STREAM_PLATFORMS.filter(p => p.since <= G.date.y);
  if (!list.some(p => p.id === UI.streaming.platform)) UI.streaming.platform = list[0].id;
  const pf = Sim.platform(UI.streaming.platform);
  const works = Sim.allRanked().filter(w => w.viewCount > 0 || w.viewTotal > 0)
    .sort((a, b) => (workViews(b)) - (workViews(a))).slice(0, 25);
  const total = works.reduce((a, w) => a + workViews(w), 0);

  const tabs = list.map(p => `<button class="tab ${p.id === UI.streaming.platform ? 'active' : ''}" data-action="streamTab" data-id="${p.id}">${p.name}</button>`).join('');
  const rows = works.map((w, i) => {
    const v = workViews(w);
    return `<div class="rank-row">
      <div class="rank-no ${i === 0 ? 'g1' : i === 1 ? 'g2' : i === 2 ? 'g3' : ''}">${i + 1}</div>
      <div class="rank-bar">
        <div class="t" style="font-size:13.5px;font-weight:700">${U.esc(w.title)} ${w.owner === 'player' ? '<span class="pill">我的</span>' : ''}</div>
        <div class="bar mt8 blue"><i style="width:${Math.max(2, v / Math.max(1, workViews(works[0])) * 100)}%"></i></div>
      </div>
      <div class="right nowrap"><b>${U.fmtNum(v)}</b><div class="tiny muted">次播放</div></div>
    </div>`;
  }).join('') || '<div class="empty">还没有播放数据。</div>';

  return `
  <div class="page-head">
    <div><div class="page-title">视频平台<small>STREAMING</small></div><div class="page-desc">播放量是新时代的收视率。平台的分成，是 2010 年后最重要的收入来源之一。</div></div>
    <span class="pill">${list.length} 家平台</span>
  </div>
  <div class="tabs">${tabs}</div>
  <div class="two-col">
    <div class="card">
      <div class="card-head"><div class="card-title">${pf.name} · 播放排行</div><div class="card-sub">${pf.desc}</div></div>
      ${rows}
    </div>
    <div>
      <div class="card">
        <div class="card-head"><div class="card-title">平台情报</div></div>
        <div class="kpi"><div class="k">市场份额</div><div class="v">${Math.round(pf.share * 100)}%</div><div class="d">影响单集播放量</div></div>
        <div class="kpi mt12"><div class="k">平台规模</div><div class="v">${pf.scale}</div><div class="d">用户基数</div></div>
        <div class="kpi mt12"><div class="k">累计播放</div><div class="v">${U.fmtNum(total)}</div><div class="d">TOP25 作品合计</div></div>
        <div class="hint mt12">平台创作费按播放量结算，约每播放 1.8 日元。</div>
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">全部平台</div></div>
        ${list.map(p => `<div class="list-row"><div class="grow"><div class="t" style="font-size:12.5px">${p.name}</div><div class="s">${p.desc}</div></div><span class="pill gray">${Math.round(p.share * 100)}%</span></div>`).join('')}
      </div>
    </div>
  </div>`;
};
function workViews(w) { return w.viewTotal != null ? w.viewTotal : (w.viewCount || 0); }
function workYear(w) { return w.year || (w.premiere && w.premiere.y) || 0; }
Actions.streamTab = function (ds) { UI.streaming.platform = ds.id; renderView(); };

/* ===== 排行榜 ===== */
UI.rankings = { tab: 'rating' };
Views.rankings = function () {
  const tabs = [
    { id: 'rating', name: '收视率' },
    { id: 'score', name: '评分', since: RULES.reviewsSince },
    { id: 'views', name: '播放量', since: RULES.streamingSince },
    { id: 'mine', name: '我的作品' },
  ];
  const active = tabs.find(t => t.id === UI.rankings.tab) || tabs[0];
  const tabHtml = tabs.map(t => {
    const lock = t.since && G.date.y < t.since;
    return `<button class="tab ${t.id === UI.rankings.tab ? 'active' : ''}" data-action="rankTab" data-id="${t.id}">${t.name}${lock ? ' (未开放)' : ''}</button>`;
  }).join('');

  let list = [];
  let metric = '';
  if (active.id === 'score' && G.date.y < RULES.reviewsSince) {
    return pageShell(tabHtml, `<div class="card empty"><b>评分排行榜尚未开放</b>2000 年后评分网站出现，排行榜才会建立。</div>`);
  }
  if (active.id === 'views' && G.date.y < RULES.streamingSince) {
    return pageShell(tabHtml, `<div class="card empty"><b>播放量排行榜尚未开放</b>2010 年视频平台出现后，播放量才成为衡量标准。</div>`);
  }
  if (active.id === 'mine') {
    list = G.works.slice().sort((a, b) => (b.quality || 0) - (a.quality || 0));
    metric = 'quality';
  } else {
    const all = Sim.allRanked();
    if (active.id === 'rating') { list = all.filter(w => workRating(w) > 0).sort((a, b) => workRating(b) - workRating(a)); metric = 'rating'; }
    else if (active.id === 'score') { list = all.filter(w => w.avgScore != null).sort((a, b) => b.avgScore - a.avgScore); metric = 'score'; }
    else { list = all.filter(w => workViews(w) > 0).sort((a, b) => workViews(b) - workViews(a)); metric = 'views'; }
  }
  list = list.slice(0, 40);
  const max = list.length ? (metric === 'rating' ? workRating(list[0]) : metric === 'score' ? list[0].avgScore : metric === 'views' ? workViews(list[0]) : list[0].quality) : 1;

  const rows = list.map((w, i) => {
    let val, unit;
    if (metric === 'rating') { val = workRating(w).toFixed(2) + '%'; }
    else if (metric === 'score') { val = w.avgScore.toFixed(2); }
    else if (metric === 'views') { val = U.fmtNum(workViews(w)); }
    else { val = w.quality.toFixed(1); }
    const pct = max ? (metric === 'rating' ? workRating(w) : metric === 'score' ? w.avgScore : metric === 'views' ? workViews(w) : w.quality) / max * 100 : 0;
    return `<div class="rank-row">
      <div class="rank-no ${i === 0 ? 'g1' : i === 1 ? 'g2' : i === 2 ? 'g3' : ''}">${i + 1}</div>
      <div class="rank-bar">
        <div class="t" style="font-size:13.5px;font-weight:700">${U.esc(w.title)} ${w.owner === 'player' ? '<span class="pill">我的</span>' : ''}</div>
        <div class="s tiny muted">${typeName(w.type)} · ${w.year || w.premiere.y} 年${w.owner === 'player' ? ' · ' + (w.status === 'done' ? '完结' : '播出中') : ''}</div>
        <div class="bar mt8"><i style="width:${Math.max(2, pct)}%"></i></div>
      </div>
      <div class="right nowrap"><b style="font-size:14px">${val}</b></div>
    </div>`;
  }).join('') || '<div class="empty">还没有可排行的作品。</div>';

  return pageShell(tabHtml, `
    <div class="card">
      <div class="card-head"><div class="card-title">${active.name}排行榜</div><span class="tiny muted">截至 ${G.date.y} 年</span></div>
      ${rows}
    </div>`);
};
function pageShell(tabs, content) {
  return `<div class="page-head"><div><div class="page-title">排行榜<small>RANKINGS</small></div><div class="page-desc">和历史上所有作品同台比较。你的位置在哪里？</div></div></div>
  <div class="tabs">${tabs}</div>${content}`;
}
Actions.rankTab = function (ds) { UI.rankings.tab = ds.id; renderView(); };
function workRating(w) {
  if (w.avgRating != null) return w.avgRating;
  if (w.ratings && w.ratings.length) return w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length;
  return w.tvRating || 0;
}

/* ===== 收支 ===== */
UI.finance = { range: 'all' };
Views.finance = function () {
  const inc = G.finance.income, exp = G.finance.expense;
  const totalIn = Object.values(inc).reduce((a, b) => a + b, 0);
  const totalOut = Object.values(exp).reduce((a, b) => a + b, 0);
  const net = totalIn - totalOut;

  const catRows = (obj, tone) => Object.keys(obj).sort((a, b) => obj[b] - obj[a]).map(k => `
    <div class="list-row">
      <div class="grow"><div class="t" style="font-size:12.5px">${FIN_CATS[k] || k}</div>
        <div class="bar mt8 ${tone === 'in' ? 'ok' : ''}"><i style="width:${Math.min(100, obj[k] / Math.max(1, tone === 'in' ? totalIn : totalOut) * 100)}%"></i></div>
      </div>
      <div class="${tone === 'in' ? 'money-pos' : 'money-neg'} nowrap">${tone === 'in' ? '+' : '-'}${U.fmtMoney(obj[k])}</div>
    </div>`).join('') || '<div class="empty">暂无记录。</div>';

  // 月度趋势
  const byMonth = {};
  G.ledger.forEach(l => {
    const k = l.date.y * 100 + l.date.m;
    if (!byMonth[k]) byMonth[k] = { in: 0, out: 0, key: k };
    if (l.type === 'in') byMonth[k].in += l.amount; else byMonth[k].out += Math.abs(l.amount);
  });
  const months = Object.values(byMonth).sort((a, b) => a.key - b.key).slice(-14);
  const maxFlow = Math.max(1, ...months.map(m => Math.max(m.in, m.out)));
  const chart = months.map(m => `
    <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;height:100%">
      <div class="col" style="height:${m.in / maxFlow * 90}%;background:linear-gradient(180deg,#8fd8c0,#4bbf9a)" title="收入 ${U.fmtMoney(m.in)}"></div>
      <div class="col" style="height:${m.out / maxFlow * 90}%;background:linear-gradient(180deg,var(--pink-300),var(--pink-500));opacity:.7" title="支出 ${U.fmtMoney(m.out)}"></div>
      <div class="tiny muted" style="text-align:center;font-size:9px">${Math.floor(m.key / 100) % 100}.${m.key % 100}</div>
    </div>`).join('') || '<div class="empty">暂无月度数据。</div>';

  const ledger = G.ledger.slice(0, 80).map(l => `
    <div class="list-row" style="padding:8px 0">
      <div class="grow"><div class="t" style="font-size:12.5px">${U.esc(l.label)}</div><div class="s">${l.date.y}.${String(l.date.m).padStart(2, '0')} · ${FIN_CATS[l.cat] || l.cat}</div></div>
      <div class="nowrap ${l.type === 'in' ? 'money-pos' : 'money-neg'}">${l.type === 'in' ? '+' : '-'}${U.fmtMoney(Math.abs(l.amount))}</div>
    </div>`).join('') || '<div class="empty">还没有任何收支记录。</div>';

  return `
  <div class="page-head">
    <div><div class="page-title">收支<small>FINANCE</small></div><div class="page-desc">收入来自版权、TV 展费与平台创作费；支出是薪水、维护与制作成本。</div></div>
    <span class="pill ${net >= 0 ? 'ok' : 'bad'}">累计${net >= 0 ? '盈余' : '亏损'} ${U.fmtMoney(Math.abs(net))}</span>
  </div>
  <div class="grid-3 mb16">
    <div class="kpi"><div class="k">累计收入</div><div class="v money-pos">${U.fmtMoney(totalIn)}</div><div class="d">全部项目</div></div>
    <div class="kpi"><div class="k">累计支出</div><div class="v money-neg">${U.fmtMoney(totalOut)}</div><div class="d">全部项目</div></div>
    <div class="kpi"><div class="k">当前资金</div><div class="v">${G.mode === 'sandbox' ? '∞' : U.fmtMoney(G.money)}</div><div class="d">${G.mode === 'sandbox' ? '沙盒模式' : '现实模式'}</div></div>
  </div>
  <div class="card">
    <div class="card-head"><div class="card-title">月度收支趋势</div><span class="tiny muted">最近 14 个月</span></div>
    <div class="chart" style="height:140px;gap:8px">${chart}</div>
  </div>
  <div class="grid-2 mt16">
    <div class="card"><div class="card-head"><div class="card-title">收入构成</div></div>${catRows(inc, 'in')}</div>
    <div class="card"><div class="card-head"><div class="card-title">支出构成</div></div>${catRows(exp, 'out')}</div>
  </div>
  <div class="card">
    <div class="card-head"><div class="card-title">收支流水</div><span class="tiny muted">最近 80 条</span></div>
    ${ledger}
  </div>`;
};

/* ===== 漫画改编 ===== */
Views.manga = function () {
  const offers = G.mangaOffers.filter(o => o.status === 'pending');
  const offerCards = offers.map(o => `
    <div class="card" style="padding:16px">
      <div class="flex-between">
        <div class="flex">
          <div class="poster v2">${U.initials(o.title)}</div>
          <div>
            <div class="card-title">${U.esc(o.title)}</div>
            <div class="tiny muted mt8">${typeName(o.type)} · 原作人气 ${o.pop.toFixed(2)} · 预计 ${o.episodes} 话</div>
            <div class="tiny muted">预估质量 ${Math.round(o.quality)} · 分成 ${(o.royalty * 100).toFixed(0)}%</div>
          </div>
        </div>
        <div class="right">
          <div class="small">授权费 <b>${U.fmtMoney(o.cost)}</b></div>
          <div class="tiny muted">截止 ${o.expires.y}.${o.expires.m}.${o.expires.d}</div>
        </div>
      </div>
      <div class="flex mt12" style="justify-content:flex-end">
        <button class="btn ghost sm" data-action="rejectManga" data-id="${o.id}">婉拒</button>
        <button class="btn sm" data-action="acceptManga" data-id="${o.id}" ${G.money < o.cost ? 'disabled' : ''}>接受并改编</button>
      </div>
    </div>`).join('') || '<div class="empty"><b>暂无提案</b>名气越高，越会有漫画家主动找上门。</div>';

  const archive = G.mangaArchive.slice().reverse().map(m => `
    <div class="list-row"><div class="avatar blue">${U.initials(m.title)}</div><div class="grow"><div class="t">${U.esc(m.title)}</div><div class="s">${typeName(m.type)} · 授权费 ${U.fmtMoney(m.cost)} · 分成 ${(m.royalty * 100).toFixed(0)}%</div></div><button class="btn ghost xs" data-action="viewWork" data-id="${m.workId}">查看</button></div>`).join('') || '<div class="empty">还没有改编过漫画。</div>';

  const canSearch = !G.flags.lastMangaSearch || G.flags.lastMangaSearch !== G.date.y * 100 + G.date.m;
  const searchCost = Math.round(5000000 * Sim.inflation(G.date.y));

  return `
  <div class="page-head">
    <div><div class="page-title">漫画改编<small>MANGA ADAPTATION</small></div><div class="page-desc">改编自带原作人气与观众基础，但要支付授权费，并把收入分给漫画家。</div></div>
    <button class="btn" data-action="searchManga" ${canSearch ? '' : 'disabled'}>主动寻找漫画（${U.fmtMoney(searchCost)}）</button>
  </div>
  <div class="notice mb16"><b>改编规则</b>　接受提案后完整制作时严格遵循原作剧情，质量获得原作人气加成；集数、每集时长与歌曲仍可自由设定。收入的 ${'10%–22%'} 将分给原作者。</div>
  <div class="two-col">
    <div>
      <div class="card-head"><div class="card-title">待处理提案</div><span class="pill">${offers.length} 份</span></div>
      ${offerCards}
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title">改编历史</div></div>
      ${archive}
    </div>
  </div>`;
};

Actions.acceptManga = async function (ds) {
  const o = G.mangaOffers.find(x => x.id === ds.id);
  if (!o) return;
  if (G.money < o.cost) { toast('资金不足', '无法支付授权费。', 'bad'); return; }
  if (!(await confirmDialog('接受改编', `支付授权费 ${U.fmtMoney(o.cost)} 后，将进入制作企划（原作《${o.title}》）。`, '接受'))) return;
  addMoney(-o.cost, 'mangaLicense', `《${o.title}》漫画授权费`, true);
  o.status = 'accepted';
  G.mangaOffers = G.mangaOffers.filter(x => x.id !== o.id);
  const draft = makeDraft();
  draft.title = o.title;
  draft.type = o.type;
  draft.episodeCount = o.episodes;
  draft.episodes = buildEpisodes(o.episodes, draft.defaultDur);
  draft.manga = { title: o.title, pop: o.pop, split: o.royalty, cost: o.cost, quality: o.quality };
  draft.cast = (o.characters || []).map(c => ({ id: U.uid(), charName: c, desc: '原作角色', drawn: false, vaId: null }));
  if (!hasType(o.type)) G.unlockedTypes.push(o.type);
  UI.production.draft = draft;
  UI.production.step = 1;
  switchView('production');
  toast('已获得改编权', `《${o.title}》进入企划阶段。`, 'ok');
};
Actions.rejectManga = function (ds) {
  G.mangaOffers = G.mangaOffers.filter(x => x.id !== ds.id);
  renderView();
  toast('已婉拒', '这份提案退回了。', 'warn');
};
Actions.searchManga = async function () {
  const key = G.date.y * 100 + G.date.m;
  if (G.flags.lastMangaSearch === key) return;
  const cost = Math.round(5000000 * Sim.inflation(G.date.y));
  if (G.money < cost) { toast('资金不足', '', 'bad'); return; }
  const ok = await confirmDialog('寻找漫画', `支付 ${U.fmtMoney(cost)} 的宣传与联络费用，主动寻找可改编的漫画。成功率取决于名气。`, '出发');
  if (!ok) return;
  addMoney(-cost, 'marketing', '寻找可改编漫画', true);
  G.flags.lastMangaSearch = key;
  const p = U.clamp(0.18 + G.fame / 3500, 0.18, 0.72);
  if (U.chance(p)) {
    const used = new Set(G.mangaArchive.map(x => x.title));
    const pool = MANGA_POOL.filter(mg => !used.has(mg.title));
    if (pool.length) {
      const mg = U.pick(pool);
      G.mangaOffers.push({
        id: U.uid(), ...mg,
        quality: U.clamp(52 + mg.pop * 26 + U.rand(-6, 10), 40, 96),
        royalty: 0.12 + U.rand(0, 0.1),
        expires: U.addDays(G.date, 90),
        status: 'pending',
        characters: ['主角', '搭档', '对手'],
      });
      toast('找到合适的作品', `《${mg.title}》的编辑愿意谈谈。`, 'ok');
    } else toast('没有结果', '市场上暂时没有合适的新作。', 'warn');
  } else {
    toast('无功而返', '这次没有找到愿意合作的漫画家。', 'warn');
  }
  renderView();
};

/* ===== 设置 / 存档 ===== */
Views.settings = function () {
  return `
  <div class="page-head"><div><div class="page-title">设置 / 存档<small>SETTINGS</small></div><div class="page-desc">存档保存在浏览器本地。清理浏览器数据会导致存档丢失。</div></div></div>
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><div class="card-title">存档</div></div>
      <div class="list-row"><div class="grow"><div class="t">保存进度</div><div class="s">随时手动保存，每天开始时也会自动保存。</div></div><button class="btn sm" data-action="save">保存</button></div>
      <div class="list-row"><div class="grow"><div class="t">导出存档</div><div class="s">下载 JSON 文件，方便备份或换设备。</div></div><button class="btn soft sm" data-action="exportSave">导出</button></div>
      <div class="list-row"><div class="grow"><div class="t">导入存档</div><div class="s">从 JSON 文件恢复进度。</div></div><button class="btn ghost sm" data-action="importSave">导入</button></div>
      <div class="list-row"><div class="grow"><div class="t">读取存档</div><div class="s">覆盖当前进度。</div></div><button class="btn ghost sm" data-action="load">读取</button></div>
      <div class="list-row"><div class="grow"><div class="t">删除存档</div><div class="s">不可恢复。</div></div><button class="btn ghost sm" data-action="wipe">删除</button></div>
      <div class="list-row"><div class="grow"><div class="t">返回标题</div><div class="s">重新选择模式或开始新游戏。</div></div><button class="btn ghost sm" data-action="backTitle">返回</button></div>
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title">游戏信息</div></div>
      <div class="list-row"><div class="grow"><div class="t">版本</div></div><span class="pill">v${G.version}</span></div>
      <div class="list-row"><div class="grow"><div class="t">模式</div></div><span class="pill ${G.mode === 'real' ? '' : 'warn'}">${G.mode === 'real' ? '现实模式' : '沙盒模式'}</span></div>
      <div class="list-row"><div class="grow"><div class="t">当前日期</div></div><span class="small">${U.dateLabel(G.date)}</span></div>
      <div class="list-row"><div class="grow"><div class="t">公司</div></div><span class="small">${U.esc(G.company.name)}</span></div>
          <div class="list-row"><div class="grow"><div class="t">更新公告</div><div class="s">查看版本历史与最近改动。</div></div><button class="btn ghost sm" data-action="changelog">查看</button></div>
    </div>
  </div>
  <input type="file" id="saveFileInput" accept="application/json,.json" style="display:none">`;
};
Actions.save = function () { saveGame(); };
Actions.load = async function () {
  if (await confirmDialog('读取存档', '当前未保存的进度会丢失。', '读取')) loadAndStart();
};
Actions.wipe = async function () {
  if (await confirmDialog('删除存档', '此操作不可撤销。', '确认删除')) {
    wipeSave(); toast('已删除', '本地存档已清除。', 'warn');
  }
};
Actions.backTitle = async function () {
  if (await confirmDialog('返回标题', '当前进度会自动保存。', '返回')) {
    saveGame(true);
    G.started = false; setSpeed(0);
    U.$('#game').classList.add('hidden');
    U.$('#intro').classList.remove('hidden');
    UI.introStep = 0;
    renderIntro();
  }
};
Actions.changelog = function () { openChangelog(); };
Actions.exportSave = function () {
  try {
    const snap = { ...G };
    delete snap.worldWorks;
    const data = JSON.stringify(snap, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const pad = n => String(n).padStart(2, '0');
    a.href = url;
    a.download = `anime-studio-${G.company.name}-${G.date.y}${pad(G.date.m)}${pad(G.date.d)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已导出', '存档文件已开始下载。', 'ok');
  } catch (e) {
    toast('导出失败', String(e.message || e), 'bad');
  }
};
Actions.importSave = function () {
  const input = U.$('#saveFileInput');
  if (!input) return;
  input.value = '';
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const snap = JSON.parse(reader.result);
        if (!snap || !snap.company || !snap.date || !snap.company.name) throw new Error('不是有效的存档文件');
        if (!(await confirmDialog('导入存档', `将读取「${snap.company.name}」的进度，当前未保存内容会丢失。`, '导入'))) return;
        applySave(snap);
        Sim.resume();
        G.started = true;
        enterGame();
        toast('导入成功', `${G.company.name} · ${G.date.y} 年 ${G.date.m} 月`, 'ok');
      } catch (e) {
        toast('导入失败', String(e.message || e), 'bad');
      }
    };
    reader.readAsText(file);
  };
  input.click();
};

/* ===== 成就页面 ===== */
Views.achievements = function () {
  const sum = Achievements.summary();
  const list = Achievements.list();
  const order = ['common', 'rare', 'legend'];
  const pct = Math.round(sum.unlocked / sum.total * 100);
  const tierStats = order.map(tier => {
    const T = ACHIEVEMENT_TIERS[tier], s = sum.tiers[tier];
    return `<div class="kpi"><div class="k">${T.name}成就</div><div class="v" style="font-size:18px">${s.unlocked}/${s.total}</div><div class="bar mt8"><i style="width:${s.total ? s.unlocked / s.total * 100 : 0}%"></i></div></div>`;
  }).join('');
  const sections = order.map(tier => {
    const T = ACHIEVEMENT_TIERS[tier];
    const items = list.filter(a => a.tier === tier);
    const s = sum.tiers[tier];
    return `
    <div class="card mt16">
      <div class="card-head">
        <div><div class="card-title">${T.mark} ${T.name}成就</div><div class="card-sub">${s.unlocked}/${s.total} 已解锁 · 每个 ${T.points} 点</div></div>
        <span class="pill ${tier === 'legend' ? 'warn' : tier === 'rare' ? 'blue' : ''}">${Math.round(s.total ? s.unlocked / s.total * 100 : 0)}%</span>
      </div>
      <div class="achievement-list">
        ${items.map(a => `
          <div class="ach tier-${tier} ${a.unlocked ? 'on' : 'off'}">
            <div class="ach-badge">${a.unlocked ? T.mark : '?'}</div>
            <div class="ach-main">
              <div class="ach-name">${U.esc(a.name)}</div>
              <div class="ach-desc">${U.esc(a.desc)}</div>
            </div>
            <div class="ach-state">${a.unlocked ? U.esc(a.date) : '未达成'}</div>
          </div>`).join('')}
      </div>
    </div>`;
  }).join('');

  return `
  <div class="page-head">
    <div><div class="page-title">成就<small>ACHIEVEMENTS</small></div><div class="page-desc">45 个成就，从初出茅庐到流芳百世。传说级成就远比稀有更难。</div></div>
    <span class="pill">${sum.points} 点</span>
  </div>
  <div class="grid-4">
    <div class="kpi"><div class="k">总进度</div><div class="v">${sum.unlocked}/${sum.total}</div><div class="bar mt8"><i style="width:${pct}%"></i></div></div>
    ${tierStats}
  </div>
  ${sections}`;
};

/* ===== 颁奖礼 ===== */
UI.awards = { year: null };
Views.awards = function () {
  const years = Object.keys(G.awards || {}).map(Number).sort((a, b) => b - a);
  if (!years.length) {
    return `<div class="page-head"><div><div class="page-title">颁奖礼<small>AWARDS</small></div><div class="page-desc">年度动画大赏自 2001 年设立。每年 11 月 1 日公布提名，12 月 15 日颁奖。</div></div></div>
      <div class="card empty" style="padding:60px 20px"><b>还没有举办过颁奖礼</b>2001 年 11 月 1 日，第一届动画大赏将公布提名。</div>`;
  }
  const year = UI.awards.year && G.awards[UI.awards.year] ? UI.awards.year : years[0];
  const season = G.awards[year];
  const announced = season.stage === 'announced';
  let playerNoms = 0, playerWins = 0;
  AWARDS.forEach(a => {
    (season.nominations[a.id] || []).forEach(n => { if (n.owner === 'player') playerNoms++; });
    const w = season.winners[a.id];
    if (w && w.owner === 'player') playerWins++;
  });
  const cards = AWARDS.map(a => {
    const noms = season.nominations[a.id] || [];
    const win = season.winners[a.id];
    return `<div class="card award-card">
      <div class="flex-between">
        <div><div class="card-title">${a.name}</div><div class="card-sub">${a.desc}</div></div>
        <span class="pill ${announced ? 'ok' : ''}">${announced ? '已颁奖' : '提名中'}</span>
      </div>
      ${win ? `<div class="award-winner">${win.owner === 'player' ? '<span class="pill">我的</span>' : ''}<b>${U.esc(win.title)}</b><span class="tiny muted"> · 质量 ${typeof win.quality === 'number' ? win.quality.toFixed(1) : win.quality}</span></div>` : ''}
      <div class="award-noms">
        ${noms.length ? noms.map((n, i) => `<div class="award-nom ${win && win.id === n.id ? 'win' : ''} ${n.owner === 'player' ? 'mine' : ''}">
          <span class="tiny muted" style="width:16px">${i + 1}</span>
          <span class="grow">${U.esc(n.title)}${n.owner === 'player' ? ' <span class="pill">我的</span>' : ''}</span>
          <span class="tiny muted nowrap">${typeName(n.type)} · ${n.quality}</span>
        </div>`).join('') : '<div class="tiny muted">无提名</div>'}
      </div>
    </div>`;
  }).join('');
  const yearBtns = years.map(y => `<button class="tab ${y === year ? 'active' : ''}" data-action="awardYear" data-id="${y}">第 ${y - 2000} 届 · ${y}</button>`).join('');
  return `
  <div class="page-head">
    <div><div class="page-title">颁奖礼<small>AWARDS</small></div><div class="page-desc">年度动画大赏。提名与获奖都会提升知名度，获奖还会提升作品的收视、评分与播放，并发放奖金。</div></div>
    <span class="pill ${announced ? 'ok' : 'warn'}">${announced ? '第 ' + (year - 2000) + ' 届 · 已颁奖' : '第 ' + (year - 2000) + ' 届 · 提名中'}</span>
  </div>
  <div class="tabs">${yearBtns}</div>
  <div class="grid-4 mb16">
    <div class="kpi"><div class="k">届数</div><div class="v">第 ${year - 2000} 届</div><div class="d">${year} 年度</div></div>
    <div class="kpi"><div class="k">提名日</div><div class="v" style="font-size:15px">${season.nominatedAt ? season.nominatedAt.y + '.' + season.nominatedAt.m + '.' + season.nominatedAt.d : '—'}</div><div class="d">11 月 1 日公布</div></div>
    <div class="kpi"><div class="k">我的提名</div><div class="v">${playerNoms}</div><div class="d">每项提名提升知名度</div></div>
    <div class="kpi"><div class="k">我的获奖</div><div class="v">${playerWins}</div><div class="d">${announced ? '本届最终结果' : '12 月 15 日揭晓'}</div></div>
  </div>
  <div class="grid-cards">${cards}</div>
  <div class="notice mt16"><b>评奖规则</b>　评选范围为当年播出的番剧。最佳长篇限定 24 话以上，最佳短篇限定 13 话以内。获奖作品获得知名度与奖金，并在收视、评分、播放量上获得额外加成。</div>`;
};
Actions.awardYear = function (ds) { UI.awards.year = +ds.id; renderView(); };
