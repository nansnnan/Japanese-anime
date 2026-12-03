/* ===== 公司页面 ===== */
Views.company = function () {
  const lv = levelInfo();
  const nxt = nextLevel();
  const loc = LOC_MAP[G.company.location] || LOCATIONS[0];
  const type = TYPE_MAP[G.company.mainType];
  const salary = G.employees.reduce((a, e) => a + e.salary, 0);
  const upkeep = upkeepMonthly();
  const royalty = estimateRoyalty();
  const monthlyNet = royalty - salary - upkeep;

  const upgradeHtml = nxt ? `
    <div class="flex-between mb12">
      <div>
        <div class="card-title">升格为「${nxt.name}」</div>
        <div class="card-sub">员工上限 ${lv.cap} → ${nxt.cap} · 制作质量 +${lv.quality} → +${nxt.quality}</div>
      </div>
      <button class="btn sm" data-action="upgradeCompany" ${canUpgrade() ? '' : 'disabled'}>${canUpgrade() ? '立即升格' : '条件未满足'}</button>
    </div>
    <div class="grid-2" style="gap:10px">
      <div class="kpi"><div class="k">所需资金</div><div class="v" style="font-size:15px">${U.fmtMoney(nxt.money)}</div><div class="d ${G.money >= nxt.money ? 'money-pos' : 'money-neg'}">当前 ${U.fmtMoney(G.money)}</div></div>
      <div class="kpi"><div class="k">所需名气</div><div class="v" style="font-size:15px">${nxt.fame}</div><div class="d ${G.fame >= nxt.fame ? 'money-pos' : 'money-neg'}">当前 ${Math.round(G.fame)}</div></div>
    </div>
    <div class="hint mt8">${nxt.desc}</div>` : `<div class="empty">已经是最高等级「传奇殿堂」。</div>`;

  const notices = G.notices.slice(0, 8).map(n => `
    <div class="list-row">
      <div class="grow">
        <div class="t">${U.esc(n.title)}</div>
        <div class="s">${U.esc(n.body)}</div>
      </div>
      <div class="tiny muted nowrap">${n.date.y}.${String(n.date.m).padStart(2, '0')}.${String(n.date.d).padStart(2, '0')}</div>
    </div>`).join('') || '<div class="empty">还没有任何消息。慢慢来。</div>';

  const projects = G.projects.map(p => `
    <div class="list-row">
      <div class="avatar">${U.initials(p.title)}</div>
      <div class="grow">
        <div class="t">${U.esc(p.title)}</div>
        <div class="s">${typeName(p.type)} · ${p.episodes.length} 话 · ${p.status === 'ready' ? '等待首映' : '制作中'}</div>
        <div class="bar mt8"><i style="width:${Math.round((p.progress || 0) * 100)}%"></i></div>
      </div>
      <div class="tiny muted nowrap">${Math.round((p.progress || 0) * 100)}%</div>
    </div>`).join('') || '<div class="empty">暂无制作中的作品。去「番剧制作」立项吧。</div>';

  const levelList = COMPANY_LEVELS.map(l => `
    <div class="list-row" style="${l.lv === G.company.level ? 'background:var(--pink-50);border-radius:10px;padding-left:10px;padding-right:10px' : ''}">
      <div class="pill ${l.lv === G.company.level ? '' : 'gray'}">Lv.${l.lv}</div>
      <div class="grow">
        <div class="t">${l.name}</div>
        <div class="s">${l.desc}</div>
      </div>
      <div class="tiny muted nowrap">${l.cap} 人 · 质量 +${l.quality}</div>
    </div>`).join('');

  return `
  <div class="page-head">
    <div>
      <div class="page-title">${U.esc(G.company.name)}<small>COMPANY · ${lv.name}</small></div>
      <div class="page-desc">${loc.name}　主打「${type ? type.name : '—'}」　创立于 1970 年 1 月</div>
    </div>
    <div class="flex">
      <span class="pill">Lv.${G.company.level} / 8</span>
      <span class="pill ok">职工 ${G.employees.length}/${lv.cap}</span>
    </div>
  </div>

  <div class="grid-4 mb16">
    <div class="kpi"><div class="k">当前资金</div><div class="v">${G.mode === 'sandbox' ? '∞' : U.fmtMoney(G.money)}</div><div class="d">${G.mode === 'sandbox' ? '沙盒模式' : '现实模式'}</div></div>
    <div class="kpi"><div class="k">名气</div><div class="v">${Math.round(G.fame)}</div><div class="d">业界与观众的认知度</div></div>
    <div class="kpi"><div class="k">粉丝</div><div class="v">${U.fmtNum(G.fans)} 万</div><div class="d">会为你追番的人</div></div>
    <div class="kpi"><div class="k">已出版作品</div><div class="v">${G.totals.produced}</div><div class="d">累计 ${U.fmtInt(G.totals.episodes)} 话</div></div>
  </div>

  <div class="two-col">
    <div>
      <div class="card">
        <div class="card-head">
          <div><div class="card-title">经营概览</div><div class="card-sub">每月固定收支估算</div></div>
          <span class="pill ${monthlyNet >= 0 ? 'ok' : 'bad'}">${monthlyNet >= 0 ? '盈余' : '赤字'} ${U.fmtMoney(Math.abs(monthlyNet))}</span>
        </div>
        <div class="grid-2" style="gap:10px">
          <div class="kpi"><div class="k">预计月收入</div><div class="v" style="font-size:16px">${U.fmtMoney(royalty)}</div><div class="d">既有作品版权分成</div></div>
          <div class="kpi"><div class="k">预计月支出</div><div class="v" style="font-size:16px">${U.fmtMoney(salary + upkeep)}</div><div class="d">薪水 ${U.fmtMoney(salary)} · 维护 ${U.fmtMoney(upkeep)}</div></div>
        </div>
        <div class="hint mt12">新增收入还会来自播出中的 TV 展费与平台创作费。</div>
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">公司升格</div><span class="pill">Lv.${G.company.level}</span></div>
        ${upgradeHtml}
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">制作中的番剧</div><a class="btn ghost xs" data-action="goProduction">去立项</a></div>
        ${projects}
      </div>
    </div>

    <div>
      <div class="card">
        <div class="card-head"><div class="card-title">最新动态</div><span class="tiny muted">${G.notices.length} 条</span></div>
        ${notices}
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">公司等级</div><span class="tiny muted">8 级</span></div>
        ${levelList}
      </div>
    </div>
  </div>`;
};

function estimateRoyalty() {
  let royalty = 0;
  G.works.filter(w => w.status === 'done').forEach(w => {
    const age = Math.max(0, G.date.y - (w.finishedAt ? w.finishedAt.y : G.date.y));
    const decay = Math.pow(0.94, age * 12);
    royalty += (w.quality / 100) * 850000 * industryScale(G.date.y) * (1 + G.fame / 2500) * Math.max(0.12, decay);
  });
  return royalty;
}

Actions.upgradeCompany = function () {
  if (!canUpgrade()) {
    toast('条件不足', '资金或名气还未达到升格要求。', 'warn');
    return;
  }
  confirmDialog('确认升格', `升格后将提高员工上限与制作质量，同时每月维护费也会上升。`, '确认升格').then(ok => {
    if (!ok) return;
    if (upgradeCompany()) {
      renderView(); updateHUD();
    }
  });
};

Actions.goProduction = function () { switchView('production'); };
Actions.goStaff = function () { switchView('staff'); };
Actions.goLab = function () { switchView('lab'); };
Actions.goManga = function () { switchView('manga'); };
Actions.goRankings = function () { switchView('rankings'); };
