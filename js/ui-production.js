/* ===== 番剧制作 ===== */
UI.production = { draft: null, step: 0 };

const FREQ_PRESETS = [
  { days: 1, label: '每日一话' },
  { days: 7, label: '每周一话' },
  { days: 14, label: '隔周一话' },
  { days: 30, label: '每月一话' },
];
function freqLabel(days) {
  const n = +days || 7;
  const p = FREQ_PRESETS.find(x => x.days === n);
  return p ? p.label : `每 ${n} 天一话`;
}

const BUDGETS = {
  low:  { name: '精简预算', mul: 0.75, q: -7, desc: '压成本，画面与演出会明显缩水。' },
  std:  { name: '标准预算', mul: 1.0,  q: 0,  desc: '业界常规投入。' },
  high: { name: '豪华预算', mul: 1.45, q: 7,  desc: '充足工期与人力，成品更有保障。' },
};

function parseDur(str) {
  const s = String(str).trim();
  let m = s.match(/^(\d+)\s*[:：]\s*(\d{1,2})$/);
  if (m) return (+m[1]) * 60 + (+m[2]);
  if (/^\d+$/.test(s)) return +s * 60;
  return null;
}
function durLabel(sec) {
  return Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
}

function makeDraft() {
  const defaultType = G.company.mainType;
  return {
    id: U.uid(),
    title: '',
    type: defaultType,
    episodeCount: 12,
    defaultDur: 23 * 60 + 40,
    episodes: buildEpisodes(12, 23 * 60 + 40),
    premiere: nextMonthDate(),
    tvId: 'fuji',
    platformIds: [],
    intervalDays: 7,
    budget: 'std',
    cast: [],
    songs: [],
    cost: 0,
    note: '',
  };
}
function nextMonthDate() {
  let y = G.date.y, m = G.date.m + 3;
  while (m > 12) { m -= 12; y++; }
  return { y: Math.min(2030, y), m, d: 1 };
}
function buildEpisodes(n, dur, old) {
  const arr = [];
  for (let i = 1; i <= n; i++) {
    const prev = old && old[i - 1];
    arr.push({ n: i, title: prev ? prev.title : `第 ${i} 话`, dur: prev ? prev.dur : dur });
  }
  return arr;
}

/* ---------- 主页 ---------- */
Views.production = function () {
  if (UI.production.draft) return renderDraft();
  return renderProductionHome();
};

function renderProductionHome() {
  const list = [];
  G.projects.forEach(p => list.push(projectCard(p)));
  G.works.slice().reverse().forEach(w => list.push(workCard(w)));

  const airing = G.works.filter(w => w.status === 'airing').length;
  const done = G.works.filter(w => w.status === 'done').length;

  return `
  <div class="page-head">
    <div>
      <div class="page-title">番剧制作<small>PRODUCTION</small></div>
      <div class="page-desc">从企划到播出。每一次立项都要考虑类型、档期、预算与团队。</div>
    </div>
    <button class="btn" data-action="newProject">＋ 新建企划</button>
  </div>
  <div class="grid-4 mb16">
    <div class="kpi"><div class="k">制作中</div><div class="v">${G.projects.length}</div><div class="d">等待完成</div></div>
    <div class="kpi"><div class="k">播出中</div><div class="v">${airing}</div><div class="d">正在更新</div></div>
    <div class="kpi"><div class="k">已完结</div><div class="v">${done}</div><div class="d">累计作品</div></div>
    <div class="kpi"><div class="k">已解锁类型</div><div class="v">${G.unlockedTypes.length}/${ANIME_TYPES.length}</div><div class="d">研究所可扩充</div></div>
  </div>
  <div class="grid-cards" id="projectList">
    ${list.length ? list.join('') : `<div class="card empty" style="grid-column:1/-1"><b>还没有任何作品</b>点击右上角「新建企划」，制作你的第一部番剧。</div>`}
  </div>`;
}

function projectCard(p) {
  const prog = Math.round((p.progress || 0) * 100);
  const st = p.status === 'ready' ? '制作完成 · 等待首映' : '制作中';
  return `
  <div class="card" style="padding:16px">
    <div class="flex" style="align-items:flex-start">
      <div class="poster">${U.initials(p.title)}</div>
      <div class="grow" style="min-width:0">
        <div style="font-weight:800;font-size:14.5px;line-height:1.4">${U.esc(p.title)}</div>
        <div class="tiny muted mt8">${typeName(p.type)} · ${p.episodes.length} 话</div>
        <div class="tiny muted">${p.premiere.y}.${String(p.premiere.m).padStart(2, '0')} 首映 · ${freqLabel(p.intervalDays)} · ${p.status === 'ready' ? '待播' : '制作中'}</div>
        <div class="bar mt12" data-prog="${p.id}"><i style="width:${prog}%"></i></div>
        <div class="tiny muted mt8">${st}　${prog}%</div>
      </div>
    </div>
  </div>`;
}
function workCard(w) {
  const tone = U.qualityTone(w.quality);
  return `
  <div class="card" style="padding:16px;cursor:pointer" data-action="viewWork" data-id="${w.id}">
    <div class="flex" style="align-items:flex-start">
      <div class="poster ${tone === 'blue' ? 'v2' : tone === 'green' ? 'v3' : tone === 'gold' ? 'v4' : ''}">${U.initials(w.title)}</div>
      <div class="grow" style="min-width:0">
        <div class="flex-between">
          <div style="font-weight:800;font-size:14.5px;line-height:1.4">${U.esc(w.title)}</div>
          <span class="pill ${w.status === 'airing' ? 'warn' : 'gray'}">${w.status === 'airing' ? '播出中' : '完结'}</span>
        </div>
        <div class="tiny muted mt8">${typeName(w.type)} · ${w.episodes.length} 话 · ${freqLabel(w.intervalDays)} · ${w.premiere.y}.${String(w.premiere.m).padStart(2, '0')}</div>
        <div class="flex mt8" style="gap:14px;flex-wrap:wrap">
          <span class="tiny">质量 <b>${w.quality.toFixed(1)}</b></span>
          <span class="tiny">收视 <b>${w.avgRating != null ? w.avgRating + '%' : (w.ratings && w.ratings.length ? (w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length).toFixed(1) + '%' : '—')}</b></span>
          ${w.avgScore ? `<span class="tiny">评分 <b>${w.avgScore}</b></span>` : ''}
          ${w.viewTotal ? `<span class="tiny">播放 <b>${U.fmtNum(w.viewTotal)}</b></span>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

function refreshProjectProgress() {
  G.projects.forEach(p => {
    const bar = U.$(`[data-prog="${p.id}"]`);
    if (bar) {
      const prog = Math.round((p.progress || 0) * 100);
      bar.querySelector('i').style.width = prog + '%';
    }
  });
}

/* ---------- 草稿编辑 ---------- */
function renderDraft() {
  const d = UI.production.draft;
  const step = UI.production.step;
  const steps = ['基本信息', '每集设定', '角色与声优', '主题曲与插曲', '预算与立项'];
  const stepHtml = steps.map((s, i) => `<div class="step ${i === step ? 'active' : ''}"><i>${i + 1}</i>${s}</div>`).join('');
  let body = '';
  if (step === 0) body = draftBasic(d);
  else if (step === 1) body = draftEpisodes(d);
  else if (step === 2) body = draftCast(d);
  else if (step === 3) body = draftSongs(d);
  else body = draftConfirm(d);
  return `
  <div class="page-head">
    <div><div class="page-title">新建企划<small>NEW PROJECT</small></div><div class="page-desc">${U.esc(d.title || '未命名企划')}</div></div>
    <button class="btn ghost" data-action="cancelDraft">放弃企划</button>
  </div>
  <div class="steps">${stepHtml}</div>
  <div class="card">${body}</div>
  <div class="flex-between mt16">
    <button class="btn ghost" data-action="prevStep" ${step === 0 ? 'disabled' : ''}>上一步</button>
    <div class="flex">
      <span class="small muted">预计成本 <b>${U.fmtMoney(estimateCost(d))}</b></span>
      ${step < 4
        ? `<button class="btn" data-action="nextStep">下一步</button>`
        : `<button class="btn" data-action="submitProject">提交立项</button>`}
    </div>
  </div>`;
}

function draftBasic(d) {
  const types = ANIME_TYPES.filter(t => hasType(t.id));
  const stations = TV_STATIONS.filter(s => s.since <= G.date.y);
  const platforms = STREAM_PLATFORMS.filter(p => p.since <= G.date.y);
  const canWeb = G.date.y >= RULES.streamingSince;
  return `
  <div class="form-grid">
    <div class="field full">
      <label>番剧名称</label>
      <input class="input" id="dTitle" maxlength="40" placeholder="例如：夏日的最后一班电车" value="${U.esc(d.title)}">
    </div>
    <div class="field">
      <label>番剧类型（已解锁 ${types.length} 种）</label>
      <select class="select" id="dType">
        ${types.map(t => `<option value="${t.id}" ${d.type === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
      </select>
      <div class="hint">未解锁的类型请前往「类型研究所」。</div>
    </div>
    <div class="field">
      <label>集数（1 – 65535）</label>
      <input class="input" id="dEpCount" type="number" min="1" max="65535" value="${d.episodeCount}">
      <div class="hint">默认 12 话。集数越多，工期与成本越高，质量也会略微被稀释。</div>
    </div>
    <div class="field">
      <label>首映日期</label>
      <div class="row" style="gap:8px">
        <input class="input" id="dYear" type="number" min="${G.date.y}" max="2030" value="${d.premiere.y}" style="min-width:0">
        <select class="select" id="dMonth" style="min-width:0">${Array.from({ length: 12 }, (_, i) => i + 1).map(m => `<option ${d.premiere.m === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
        <select class="select" id="dDay" style="min-width:0">${Array.from({ length: 28 }, (_, i) => i + 1).map(x => `<option ${d.premiere.d === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      </div>
    </div>
    <div class="field">
      <label>上映电视台</label>
      <select class="select" id="dStation">
        ${stations.map(s => `<option value="${s.id}" ${d.tvId === s.id ? 'selected' : ''}>${s.name}（规模 ${s.scale}）</option>`).join('')}
      </select>
      <div class="hint">电视台规模影响收视基本盘与 TV 展费。</div>
    </div>
    <div class="field full">
      <label>更新频率</label>
      <div class="chip-list" id="dFreq">
        ${FREQ_PRESETS.map(f => `<button class="chip ${d.intervalDays === f.days ? 'sel' : ''}" data-freq="${f.days}">${f.label}</button>`).join('')}
      </div>
      <div class="flex mt8">
        <span class="tiny muted">自定义</span>
        <input class="input" id="dInterval" type="number" min="1" max="365" value="${d.intervalDays}" style="width:92px;padding:7px 10px">
        <span class="tiny muted">天一话</span>
      </div>
      <div class="hint">决定开播后每隔多少天更新一集。每月一话的长篇需要更长时间才能播完。</div>
    </div>
    <div class="field full">
      <label>网络平台 ${canWeb ? '（可多选）' : '（2010 年前尚不存在网络平台）'}</label>
      ${canWeb ? `<div class="chip-list" id="dPlatforms">
        ${platforms.map(p => `<button class="chip ${d.platformIds.includes(p.id) ? 'sel' : ''}" data-pid="${p.id}">${p.name}<span class="tiny" style="opacity:.7">${Math.round(p.share * 100)}%</span></button>`).join('')}
      </div><div class="hint">可同时与电视台播出。网络平台会带来播放量分成，但会稀释电视收视。</div>`
      : `<div class="notice">1970–2009 年，番剧只能通过电视台播出。网络视频平台将在 2010 年出现。</div>`}
    </div>
  </div>`;
}

function draftEpisodes(d) {
  const shown = Math.min(d.episodeCount, 40);
  let rows = '';
  for (let i = 0; i < shown; i++) {
    const ep = d.episodes[i];
    rows += `<div class="ep-row">
      <div class="no">#${i + 1}</div>
      <input data-ep-title="${i}" value="${U.esc(ep.title)}" maxlength="40">
      <input data-ep-dur="${i}" value="${durLabel(ep.dur)}" placeholder="23:40">
      <button class="btn ghost xs" data-action="resetEp" data-i="${i}">↺</button>
    </div>`;
  }
  return `
  <div class="flex-between mb12">
    <div class="card-title">每集标题与时长</div>
    <div class="flex">
      <input class="input" id="dDefaultDur" value="${durLabel(d.defaultDur)}" style="width:88px;padding:7px 10px" title="默认时长">
      <button class="btn soft sm" data-action="applyDur">应用到全部</button>
    </div>
  </div>
  <div class="notice mb12">时长范围 1 分钟 – 256 分钟。默认 23 分 40 秒。${d.episodeCount > 40 ? `当前共 ${d.episodeCount} 话，仅显示前 40 话可单独编辑，其余使用默认标题与时长。` : ''}</div>
  <div style="max-height:52vh;overflow-y:auto;padding-right:4px">${rows}</div>`;
}

function draftCast(d) {
  const vas = staffOf('va');
  const chars = d.cast.length ? d.cast.map(c => {
    const va = G.employees.find(e => e.id === c.vaId);
    return `<div class="role-card mb12">
      <div class="flex-between">
        <div class="flex">
          <div class="avatar ${c.drawn ? '' : 'blue'}">${U.initials(c.charName)}</div>
          <div>
            <div class="val">${U.esc(c.charName || '未命名角色')}</div>
            <div class="tiny muted">${U.esc(c.desc || '没有设定')}</div>
          </div>
        </div>
        <div class="flex">
          ${c.drawn ? '<span class="pill ok">已绘制</span>' : '<span class="pill warn">未绘制</span>'}
          ${c.drawn ? '' : `<button class="btn soft xs" data-action="drawChar" data-id="${c.id}">绘制</button>`}
          <button class="btn ghost xs" data-action="removeChar" data-id="${c.id}">移除</button>
        </div>
      </div>
      <div class="flex mt12" style="gap:8px">
        <span class="tiny muted">声优</span>
        ${c.drawn
          ? (vas.length
            ? `<select class="select" style="padding:7px 10px;font-size:12.5px" data-va="${c.id}">
                 <option value="">— 未指派 —</option>
                 ${vas.map(v => `<option value="${v.id}" ${c.vaId === v.id ? 'selected' : ''}>${v.name}（技能 ${Math.round(v.skill)}${v.fame ? ' · 人气 ' + v.fame : ''}）</option>`).join('')}
               </select>`
            : `<span class="pill bad">没有可用的声优，请先到员工页招聘</span>`)
          : `<span class="tiny muted">请先绘制角色，才能指派声优。</span>`}
      </div>
    </div>`;
  }).join('') : '<div class="empty">还没有角色。点击下方按钮添加。</div>';

  return `
  <div class="flex-between mb12">
    <div><div class="card-title">出演角色与配音</div><div class="card-sub">角色需要先绘制（消耗美术人力与资金），之后才能指派声优。</div></div>
    <button class="btn soft sm" data-action="addChar">＋ 添加角色</button>
  </div>
  ${chars}
  <div class="notice mt12">已绘制 ${d.cast.filter(c => c.drawn).length} 个角色 · 已指派 ${d.cast.filter(c => c.vaId).length} 名声优。声优技能与人气会提升作品质量。</div>`;
}

function draftSongs(d) {
  const canMusic = hasRole('musicproducer');
  const opts = (sel) => ['op', 'ed', 'insert'].map(k => `<option value="${k}" ${sel === k ? 'selected' : ''}>${{ op: '片头曲 OP', ed: '片尾曲 ED', insert: '插曲 IN' }[k]}</option>`).join('');
  const rows = d.songs.length ? d.songs.map((s, i) => `
    <div class="song-row">
      <select data-song-kind="${i}">${opts(s.kind)}</select>
      <input data-song-title="${i}" value="${U.esc(s.title)}" placeholder="曲名" maxlength="40">
      <div class="ep-pick">
        <input data-song-ep="${i}" type="number" min="1" max="65535" value="${s.episode || 1}" placeholder="第几话" ${s.all ? 'disabled' : ''}>
        <button class="all-btn ${s.all ? 'on' : ''}" data-action="toggleSongAll" data-i="${i}" title="全部剧集都用这首歌">全</button>
      </div>
      <input data-song-time="${i}" value="${U.esc(s.time || '')}" placeholder="播放位置 0:00" maxlength="10">
      <input data-song-dur="${i}" value="${U.esc(s.dur ? durLabel(s.dur) : '')}" placeholder="时长 3:30">
      <input data-song-info="${i}" value="${U.esc(s.info || '')}" placeholder="演唱 / 作词作曲" maxlength="40">
      <button class="del" data-action="removeSong" data-i="${i}">✕</button>
    </div>`).join('') : '<div class="empty">还没有任何歌曲。</div>';

  return `
  <div class="flex-between mb12">
    <div><div class="card-title">片头曲 / 片尾曲 / 插曲</div><div class="card-sub">可自定义曲名、集数（可一键全选）、播放位置、时长与演唱信息。</div></div>
    <button class="btn soft sm" data-action="addSong" ${canMusic ? '' : 'disabled'}>＋ 添加歌曲</button>
  </div>
  ${!canMusic ? `<div class="notice mb12"><b>需要音乐制作人</b>　先去「员工」页招聘一位「音乐制作人」，才能制作 OP / ED / 插曲。没有音乐也能立项，但作品质量会低一些。</div>` : ''}
  <div class="song-scroll">
    <div class="song-row song-head">
      <span>类型</span><span>曲名</span><span>集数</span><span>播放位置</span><span>时长</span><span>演唱 / 信息</span><span></span>
    </div>
    ${rows}
  </div>
  <div class="notice mt12">点击「全」可让这首歌在每一话的同一时间播放；再点一次恢复单集。歌曲制作费已计入成本：每首约 ${U.fmtMoney(3500000 * Sim.inflation(G.date.y))}。已添加 ${d.songs.length} 首。</div>`;
}

function draftConfirm(d) {
  const crew = autoCrew();
  const missing = ['director', 'writer', 'animator', 'art', 'sound'].filter(r => !crew.some(id => (G.employees.find(e => e.id === id) || {}).role === r));
  const cost = estimateCost(d);
  const duration = estimateDuration(d);
  const castOk = d.cast.length > 0 && d.cast.filter(c => c.vaId).length === d.cast.length;
  return `
  <div class="grid-2" style="gap:16px">
    <div>
      <div class="card-title mb12">企划摘要</div>
      <div class="table-wrap"><table class="table">
        <tr><td>名称</td><td class="name">${U.esc(d.title || '未命名')}</td></tr>
        <tr><td>类型</td><td>${typeName(d.type)}</td></tr>
        <tr><td>集数 / 时长</td><td>${d.episodeCount} 话 · 平均 ${durLabel(Math.round(d.episodes.reduce((a, e) => a + e.dur, 0) / d.episodes.length))}</td></tr>
        <tr><td>首映</td><td>${d.premiere.y} 年 ${d.premiere.m} 月 ${d.premiere.d} 日</td></tr>
        <tr><td>更新频率</td><td>${freqLabel(d.intervalDays)}</td></tr>
        <tr><td>电视台</td><td>${Sim.station(d.tvId).name}</td></tr>
        <tr><td>网络平台</td><td>${d.platformIds.length ? d.platformIds.map(id => Sim.platform(id).name).join('、') : '—'}</td></tr>
        <tr><td>预算档位</td><td>${BUDGETS[d.budget].name}</td></tr>
        <tr><td>角色 / 声优</td><td>${d.cast.length} / ${d.cast.filter(c => c.vaId).length}</td></tr>
        <tr><td>歌曲</td><td>${d.songs.length} 首</td></tr>
        <tr><td>预计制作周期</td><td>约 ${duration} 天</td></tr>
        <tr><td>预计成本</td><td class="name money-neg">${U.fmtMoney(cost)}</td></tr>
      </table></div>
    </div>
    <div>
      <div class="card-title mb12">制作团队（自动编成）</div>
      ${crew.length ? crew.map(id => {
        const e = G.employees.find(x => x.id === id);
        return e ? `<div class="list-row" style="padding:7px 0"><div class="avatar" style="width:30px;height:30px;flex-basis:30px;font-size:12px">${U.initials(e.name)}</div><div class="grow"><div class="t" style="font-size:12.5px">${e.name}</div><div class="s">${roleName(e.role)} · 技能 ${Math.round(e.skill)}</div></div></div>` : '';
      }).join('') : '<div class="empty">公司没有员工，质量会很糟。</div>'}
      ${missing.length ? `<div class="notice mt12"><b>缺少岗位：</b>${missing.map(roleName).join('、')}。会明显拉低成品质量。</div>` : ''}
      <div class="field mt16">
        <label>预算档位</label>
        <div class="chip-list">
          ${Object.keys(BUDGETS).map(k => `<button class="chip ${d.budget === k ? 'sel' : ''}" data-action="setBudget" data-b="${k}">${BUDGETS[k].name} · ×${BUDGETS[k].mul}</button>`).join('')}
        </div>
        <div class="hint">${BUDGETS[d.budget].desc}</div>
      </div>
      ${!castOk ? `<div class="notice"><b>提示：</b>还有角色未绘制或未指派声优，作品质量会受影响。</div>` : ''}
    </div>
  </div>`;
}

function autoCrew() {
  const want = ['director', 'producer', 'writer', 'storyboard', 'art', 'color', 'animator', 'cg', 'sound', 'editor', 'manager', 'musicproducer'];
  const ids = [];
  want.forEach(r => {
    const list = staffOf(r).slice().sort((a, b) => b.skill - a.skill);
    if (list.length) ids.push(list[0].id);
  });
  return ids;
}
function estimateCost(d) {
  const inf = Sim.inflation(d.premiere.y);
  const typeMul = typeCostMul(d.type);
  const budgetMul = BUDGETS[d.budget].mul;
  let total = 0;
  d.episodes.forEach(e => {
    const durMul = U.clamp(e.dur / 1420, 0.35, 3.2);
    total += 2200000 * inf * typeMul * durMul * budgetMul;
  });
  total += d.songs.length * 3500000 * inf;
  total += d.cast.filter(c => c.drawn).length * 1500000 * inf;
  total *= (1 + d.cast.filter(c => c.vaId).length * 0.008);
  return Math.round(total / 10000) * 10000;
}
function estimateDuration(d) {
  const crew = autoCrew();
  const avg = crew.length ? crew.reduce((a, id) => { const e = G.employees.find(x => x.id === id); return a + (e ? e.skill : 50); }, 0) / crew.length : 45;
  const skillFactor = U.clamp(70 / avg, 0.65, 1.4);
  return Math.max(10, Math.round((30 + d.episodeCount * 4.2) * skillFactor));
}

/* ---------- 动作 ---------- */
Actions.newProject = function () {
  UI.production.draft = makeDraft();
  UI.production.step = 0;
  renderView();
};
Actions.cancelDraft = function () {
  const foot = U.els('div', { class: 'flex' });
  const keep = U.els('button', { class: 'btn ghost' }, '继续编辑');
  keep.onclick = () => Modal.close();
  const drop = U.els('button', { class: 'btn' }, '放弃企划');
  drop.onclick = () => {
    UI.production.draft = null;
    UI.production.step = 0;
    Modal.close();
    UI.view = 'production';
    U.$$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === 'production'));
    renderView();
    const v = U.$('#view');
    if (v) v.scrollTop = 0;
  };
  foot.appendChild(keep);
  foot.appendChild(drop);
  Modal.open({
    title: '放弃企划',
    body: '<div class="notice">当前编辑的内容不会保存，将返回番剧制作的初始页面。</div>',
    foot,
    maskClose: true,
  });
};
Actions.prevStep = function () {
  persistDraftInputs();
  UI.production.step = Math.max(0, UI.production.step - 1);
  renderView();
};
Actions.nextStep = function () {
  const d = UI.production.draft;
  if (UI.production.step === 0) {
    persistDraftInputs();
    if (!d.title.trim()) { toast('缺少名称', '先给这部番剧起个名字。', 'warn'); return; }
    if (!hasType(d.type)) { toast('类型未解锁', '该类型需要先在研究所解锁。', 'warn'); return; }
    if (!(d.episodeCount >= 1 && d.episodeCount <= 65535)) { toast('集数不合法', '范围 1 – 65535。', 'warn'); return; }
    if (U.cmpDate(d.premiere, G.date) < 0) { toast('首映日期过早', '首映日期不能早于今天。', 'warn'); return; }
  }
  UI.production.step = Math.min(4, UI.production.step + 1);
  renderView();
};
Actions.setBudget = function (ds) {
  const d = UI.production.draft;
  d.budget = ds.b;
  renderView();
};
Actions.applyDur = function () {
  const d = UI.production.draft;
  const v = parseDur(U.$('#dDefaultDur').value);
  if (v == null || v < RULES.minEpisodeSeconds || v > RULES.maxEpisodeSeconds) {
    toast('时长不合法', '范围 1 分钟 – 256 分钟。', 'warn'); return;
  }
  d.defaultDur = v;
  d.episodes.forEach(e => { e.dur = v; });
  renderView();
};
Actions.resetEp = function (ds) {
  const d = UI.production.draft;
  d.episodes[+ds.i].title = `第 ${+ds.i + 1} 话`;
  d.episodes[+ds.i].dur = d.defaultDur;
  renderView();
};
Actions.addChar = function () {
  const body = `
    <div class="field"><label>角色名</label><input class="input" id="cName" maxlength="20" placeholder="例如：雨宫 澪"></div>
    <div class="field"><label>角色设定</label><textarea class="textarea" id="cDesc" maxlength="120" placeholder="性格、身份、与故事的关系……"></textarea></div>
    <div class="notice">添加后需要点击「绘制」完成角色设计，才能指派声优。绘制需要美术 / 动画类员工。</div>`;
  Modal.open({
    title: '添加角色',
    body,
    footHtml: '<button class="btn ghost" onclick="Modal.close()">取消</button><button class="btn" id="cAdd">添加</button>',
    after: (box) => {
      U.$('#cAdd', box).onclick = () => {
        const name = U.$('#cName', box).value.trim();
        if (!name) { toast('缺少角色名', '', 'warn'); return; }
        UI.production.draft.cast.push({ id: U.uid(), charName: name, desc: U.$('#cDesc', box).value.trim(), drawn: false, vaId: null });
        Modal.close();
        renderView();
      };
    },
  });
};
Actions.drawChar = function (ds) {
  persistDraftInputs();
  const d = UI.production.draft;
  if (!d) return;
  const c = d.cast.find(x => x.id === ds.id);
  if (!c) return;
  const artists = staffGroup('art');
  if (!artists.length) {
    toast('缺少美术人员', '需要至少一名美术 / 动画 / CG 员工才能绘制角色。', 'bad');
    return;
  }
  const best = artists.slice().sort((a, b) => b.skill - a.skill)[0];
  const cost = Math.round(1500000 * Sim.inflation(G.date.y) * (1.2 - best.skill / 220));
  if (G.mode === 'real' && G.money < cost) { toast('资金不足', `绘制需要 ${U.fmtMoney(cost)}。`, 'bad'); return; }
  addMoney(-cost, 'production', `角色「${c.charName}」绘制`, true);
  c.drawn = true;
  c.artist = best.name;
  toast('角色完成', `「${c.charName}」由 ${best.name} 绘制，花费 ${U.fmtMoney(cost)}。`, 'ok');
  renderView();
};
Actions.removeChar = function (ds) {
  persistDraftInputs();
  const d = UI.production.draft;
  if (!d) return;
  d.cast = d.cast.filter(x => x.id !== ds.id);
  renderView();
};
Actions.addSong = function () {
  persistDraftInputs();
  const d = UI.production.draft;
  if (!d) return;
  if (!hasRole('musicproducer')) { toast('缺少音乐制作人', '先招聘音乐制作人。', 'warn'); return; }
  if (d.songs.length >= 24) { toast('数量上限', '一部作品最多 24 首歌曲。', 'warn'); return; }
  d.songs.push({ kind: d.songs.length === 0 ? 'op' : d.songs.length === 1 ? 'ed' : 'insert', title: '', time: '0:00', dur: 240, info: '', episode: 1, all: false });
  renderView();
};
Actions.removeSong = function (ds) {
  persistDraftInputs();
  if (!UI.production.draft) return;
  UI.production.draft.songs.splice(+ds.i, 1);
  renderView();
};
Actions.toggleSongAll = function (ds) {
  persistDraftInputs();
  const d = UI.production.draft;
  if (!d) return;
  const s = d.songs[+ds.i];
  if (!s) return;
  s.all = !s.all;
  renderView();
};
Actions.submitProject = function () {
  const d = UI.production.draft;
  persistDraftInputs();
  if (!d.title.trim()) { toast('缺少名称', '', 'warn'); return; }
  if (U.cmpDate(d.premiere, G.date) < 0) { toast('首映日期过早', '请调整首映日期。', 'warn'); return; }
  const cost = estimateCost(d);
  if (G.mode === 'real' && G.money < cost) {
    toast('资金不足', `制作需要 ${U.fmtMoney(cost)}，当前只有 ${U.fmtMoney(G.money)}。`, 'bad');
    return;
  }
  confirmDialog('确认立项', `《${d.title}》预计成本 ${U.fmtMoney(cost)}，周期约 ${estimateDuration(d)} 天。立项后立即扣除制作费用。`, '立项').then(ok => {
    if (!ok) return;
    addMoney(-cost, 'production', `《${d.title}》制作成本`, true);
    const crew = autoCrew();
    crew.forEach(id => { const e = G.employees.find(x => x.id === id); if (e) e.workedOn++; });
    const p = {
      ...U.deepCopy(d),
      owner: 'player',
      status: 'making',
      platform: { kind: d.platformIds.length ? 'web' : 'tv', tvId: d.tvId, platformIds: d.platformIds.slice() },
      progress: 0,
      elapsedDays: 0,
      durationDays: estimateDuration(d),
      crew,
      cost,
      quality: 0,
      revenue: 0,
      airedCount: 0,
      ratings: [],
      viewTotal: 0,
      startDate: { ...G.date },
      manga: null,
      createdAt: { ...G.date },
    };
    G.projects.push(p);
    UI.production.draft = null;
    UI.production.step = 0;
    toast('企划通过', `《${p.title}》正式进入制作。`, 'ok');
    logLine(`立项《${p.title}》，预算 ${U.fmtMoney(cost)}`);
    renderView();
    updateHUD();
    if (G.speed === 0) setSpeed(1);
  });
};

/* 输入持久化（切换步骤时） */
function persistDraftInputs() {
  const d = UI.production.draft;
  if (!d) return;
  const t = U.$('#dTitle'); if (t) d.title = t.value;
  const ty = U.$('#dType'); if (ty) d.type = ty.value;
  const ec = U.$('#dEpCount');
  if (ec) {
    const n = U.clamp(parseInt(ec.value) || 12, 1, 65535);
    if (n !== d.episodeCount) {
      d.episodeCount = n;
      d.episodes = buildEpisodes(n, d.defaultDur, d.episodes);
    }
  }
  const yy = U.$('#dYear'); if (yy) d.premiere.y = U.clamp(parseInt(yy.value) || G.date.y, G.date.y, 2030);
  const mm = U.$('#dMonth'); if (mm) d.premiere.m = parseInt(mm.value);
  const dd = U.$('#dDay'); if (dd) d.premiere.d = parseInt(dd.value);
  const st = U.$('#dStation'); if (st) d.tvId = st.value;
  const iv = U.$('#dInterval'); if (iv) d.intervalDays = U.clamp(parseInt(iv.value) || 7, 1, 365);
  // 单集
  U.$$('[data-ep-title]').forEach(inp => {
    const i = +inp.dataset.epTitle; if (d.episodes[i]) d.episodes[i].title = inp.value || `第 ${i + 1} 话`;
  });
  U.$$('[data-ep-dur]').forEach(inp => {
    const i = +inp.dataset.epDur; if (!d.episodes[i]) return;
    const v = parseDur(inp.value);
    if (v != null) d.episodes[i].dur = U.clamp(v, RULES.minEpisodeSeconds, RULES.maxEpisodeSeconds);
  });
  // 歌曲
  U.$$('[data-song-kind]').forEach(inp => { const i = +inp.dataset.songKind; if (d.songs[i]) d.songs[i].kind = inp.value; });
  U.$$('[data-song-title]').forEach(inp => { const i = +inp.dataset.songTitle; if (d.songs[i]) d.songs[i].title = inp.value; });
  U.$$('[data-song-time]').forEach(inp => { const i = +inp.dataset.songTime; if (d.songs[i]) d.songs[i].time = inp.value; });
  U.$$('[data-song-dur]').forEach(inp => { const i = +inp.dataset.songDur; if (!d.songs[i]) return; const v = parseDur(inp.value); if (v != null) d.songs[i].dur = U.clamp(v, 5, 3600); });
  U.$$('[data-song-info]').forEach(inp => { const i = +inp.dataset.songInfo; if (d.songs[i]) d.songs[i].info = inp.value; });
  U.$$('[data-song-ep]').forEach(inp => { const i = +inp.dataset.songEp; if (!d.songs[i] || d.songs[i].all) return; d.songs[i].episode = U.clamp(parseInt(inp.value) || 1, 1, d.episodeCount); });
  // 声优
  U.$$('[data-va]').forEach(sel => {
    const c = d.cast.find(x => x.id === sel.dataset.va);
    if (c) c.vaId = sel.value || null;
  });
}

/* 页面内交互绑定（切换 view 后执行） */
function bindProductionEvents() {
  const d = UI.production.draft;
  if (!d) return;
  const root = U.$('#view');
  U.$$('#dFreq .chip', root).forEach(ch => {
    ch.addEventListener('click', () => {
      d.intervalDays = +ch.dataset.freq;
      U.$$('#dFreq .chip', root).forEach(x => x.classList.toggle('sel', x === ch));
      const inp = U.$('#dInterval', root);
      if (inp) inp.value = d.intervalDays;
    });
  });
  const ivEl = U.$('#dInterval', root);
  if (ivEl) {
    ivEl.addEventListener('change', () => {
      d.intervalDays = U.clamp(parseInt(ivEl.value) || 7, 1, 365);
      U.$$('#dFreq .chip', root).forEach(x => x.classList.toggle('sel', +x.dataset.freq === d.intervalDays));
    });
  }
  U.$$('#dPlatforms .chip', root).forEach(ch => {
    ch.addEventListener('click', () => {
      const id = ch.dataset.pid;
      if (d.platformIds.includes(id)) d.platformIds = d.platformIds.filter(x => x !== id);
      else d.platformIds.push(id);
      ch.classList.toggle('sel');
    });
  });
  U.$$('[data-va]', root).forEach(sel => {
    sel.addEventListener('change', () => {
      const c = d.cast.find(x => x.id === sel.dataset.va);
      if (c) c.vaId = sel.value || null;
    });
  });
  U.$$('[data-ep-title],[data-ep-dur]', root).forEach(inp => {
    inp.addEventListener('change', () => {
      const i = +(inp.dataset.epTitle != null ? inp.dataset.epTitle : inp.dataset.epDur);
      if (!d.episodes[i]) return;
      if (inp.dataset.epTitle != null) d.episodes[i].title = inp.value;
      else {
        const v = parseDur(inp.value);
        if (v != null) d.episodes[i].dur = U.clamp(v, RULES.minEpisodeSeconds, RULES.maxEpisodeSeconds);
      }
    });
  });
}

/* 作品详情 */
Actions.viewWork = function (ds) {
  const w = G.works.find(x => x.id === ds.id);
  if (!w) return;
  const avgRating = w.ratings && w.ratings.length ? (w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length) : 0;
  const scoreHtml = w.scores ? `
    <div class="card-title mb12 mt16">10 家评分网站</div>
    <div class="review-sites">
      ${REVIEW_SITES.map((s, i) => `<div class="site-score"><div class="sn">${s.name}</div><div class="sv">${w.scores[i]}</div></div>`).join('')}
    </div>` : '';
  const chartMax = Math.max(1, ...(w.ratings || [1]));
  const chart = (w.ratings || []).slice(-40).map(r => `<div class="col" style="height:${Math.max(6, r / chartMax * 100)}%" title="${r}%"></div>`).join('');
  const body = `
    <div class="grid-4 mb16">
      <div class="kpi"><div class="k">质量</div><div class="v">${w.quality.toFixed(1)}</div><div class="d">${U.gradeLabel(w.quality)} 级</div></div>
      <div class="kpi"><div class="k">平均收视</div><div class="v">${avgRating ? avgRating.toFixed(2) + '%' : '—'}</div><div class="d">${(w.ratings || []).length} 话已播</div></div>
      <div class="kpi"><div class="k">综合评分</div><div class="v">${w.avgScore || '—'}</div><div class="d">10 站平均</div></div>
      <div class="kpi"><div class="k">总播放量</div><div class="v">${w.viewTotal ? U.fmtNum(w.viewTotal) : '—'}</div><div class="d">平台累计</div></div>
    </div>
    ${chart ? `<div class="card-title mb8">每集收视率</div><div class="chart" style="height:120px">${chart}</div>` : ''}
    ${scoreHtml}
    <div class="grid-2 mt16" style="gap:10px">
      <div class="kpi"><div class="k">制作成本</div><div class="v" style="font-size:15px">${U.fmtMoney(w.cost || 0)}</div></div>
      <div class="kpi"><div class="k">累计收入</div><div class="v" style="font-size:15px">${U.fmtMoney(w.revenue || 0)}</div></div>
    </div>
    <div class="mt16">
      <div class="card-title mb8">歌曲</div>
      ${(w.songs && w.songs.length) ? w.songs.map(s => `<div class="list-row"><span class="pill">${({ op: 'OP', ed: 'ED', insert: 'IN' })[s.kind]}</span><div class="grow"><div class="t">${U.esc(s.title || '未命名')}</div><div class="s">${s.all ? '全话' : '第 ' + s.episode + ' 话'} · ${U.esc(s.time || '')}${s.dur ? ' · ' + durLabel(s.dur) : ''}${s.info ? ' · ' + U.esc(s.info) : ''}</div></div></div>`).join('') : '<div class="muted small">没有歌曲。</div>'}
    </div>`;
  Modal.open({ title: w.title, sub: `${typeName(w.type)} · ${w.episodes.length} 话 · ${freqLabel(w.intervalDays)} · ${w.premiere.y} 年 ${w.premiere.m} 月`, body, wide: true });
};
