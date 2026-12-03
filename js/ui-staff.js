/* ===== 员工页面 ===== */
UI.staff = { tab: 'basic' };

Views.staff = function () {
  const tab = UI.staff.tab;
  const cap = staffCap();
  const totalSalary = G.employees.reduce((a, e) => a + e.salary, 0);

  const tabs = [{ id: 'all', name: '全部' }].concat(ROLE_GROUPS).map(g =>
    `<button class="tab ${tab === g.id ? 'active' : ''}" data-action="staffTab" data-t="${g.id}">${g.name}</button>`).join('');

  let staff = G.employees;
  if (tab !== 'all') staff = G.employees.filter(e => ROLES[e.role].group === tab);
  staff = staff.slice().sort((a, b) => ROLES[a.role].group.localeCompare(ROLES[b.role].group) || b.skill - a.skill);

  const staffRows = staff.map(e => employeeCard(e, false)).join('') || '<div class="empty">这个分组还没有员工。</div>';

  const market = G.jobMarket.map(e => employeeCard(e, true)).join('') || '<div class="empty">人才市场暂时没有合适的人选，下个月再来看看。</div>';

  const groupStats = ROLE_GROUPS.map(g => {
    const list = G.employees.filter(e => ROLES[e.role].group === g.id);
    return `<div class="kpi"><div class="k">${g.name}</div><div class="v" style="font-size:16px">${list.length} 人</div><div class="d">均薪 ${U.fmtMoney(list.length ? list.reduce((a, e) => a + e.salary, 0) / list.length : 0)}</div></div>`;
  }).join('');

  return `
  <div class="page-head">
    <div><div class="page-title">员工<small>STAFF</small></div><div class="page-desc">制作团队决定了作品的下限。招聘、培养、留住他们。</div></div>
    <div class="flex">
      <span class="pill ${G.employees.length >= cap ? 'bad' : 'ok'}">${G.employees.length} / ${cap} 人</span>
      <span class="pill gray">月薪 ${U.fmtMoney(totalSalary)}</span>
    </div>
  </div>

  <div class="grid-4 mb16">${groupStats}<div class="kpi"><div class="k">月薪总额</div><div class="v" style="font-size:16px">${U.fmtMoney(totalSalary)}</div><div class="d">每月 1 日结算</div></div></div>

  <div class="tabs">${tabs}</div>

  <div class="two-col">
    <div class="card">
      <div class="card-head"><div class="card-title">在职员工</div><span class="tiny muted">${staff.length} 人</span></div>
      ${staffRows}
    </div>
    <div class="card">
      <div class="card-head">
        <div class="card-title">人才市场</div>
        <button class="btn ghost xs" data-action="refreshMarket">刷新</button>
      </div>
      <div class="hint mb12">签约费一次性支付，月薪每月结算。人才池每月自然刷新。</div>
      ${market}
    </div>
  </div>`;
};

function employeeCard(e, market) {
  const def = ROLES[e.role];
  const tone = e.skill >= 80 ? 'gold' : e.skill >= 65 ? '' : e.skill >= 50 ? 'blue' : 'green';
  return `
  <div class="list-row">
    <div class="avatar ${tone}">${U.initials(e.name)}</div>
    <div class="grow">
      <div class="t">${U.esc(e.name)} <span class="tiny muted">${e.gender === 'f' ? '♀' : '♂'} ${e.age} 岁</span></div>
      <div class="s">${roleName(e.role)} · Lv.${e.level} · 技能 ${Math.round(e.skill)}${e.fame ? ' · 人气 ' + e.fame : ''}</div>
      <div class="bar mt8" style="width:70%"><i style="width:${e.skill}%"></i></div>
    </div>
    <div class="right">
      <div class="small">${market ? '签约 ' + U.fmtMoney(e.hireFee) : '月薪 ' + U.fmtMoney(e.salary)}</div>
      ${market
        ? `<button class="btn soft xs mt8" data-action="hire" data-id="${e.id}">签约</button>`
        : `<button class="btn ghost xs mt8" data-action="fire" data-id="${e.id}">解雇</button>`}
    </div>
  </div>`;
}

Actions.staffTab = function (ds) { UI.staff.tab = ds.t; renderView(); };
Actions.hire = function (ds) {
  const r = hireEmployee(ds.id);
  if (!r.ok) toast('无法签约', r.msg, 'warn');
  else updateHUD();
  renderView();
};
Actions.fire = async function (ds) {
  const e = G.employees.find(x => x.id === ds.id);
  if (!e) return;
  if (await confirmDialog('解雇员工', `确定解雇 ${e.name}（${roleName(e.role)}）吗？`, '解雇')) {
    const r = fireEmployee(ds.id);
    if (r && !r.ok) toast('无法解雇', r.msg, 'warn');
    renderView();
  }
};
Actions.refreshMarket = function () {
  refreshJobMarket();
  renderView();
  toast('已刷新', '人才市场补充了新的应聘者。', 'ok');
};
