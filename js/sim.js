/* ===== 模拟引擎 ===== */
const Sim = {
  /* ---------- 基础公式 ---------- */
  eraTV(year) {
    return U.scalePop([[1970, 1.6], [1985, 1.35], [1995, 1.05], [2005, 0.85], [2015, 0.55], [2030, 0.42]], year);
  },
  inflation(year) {
    return U.scalePop([[1970, 1], [1985, 1.6], [1995, 2.6], [2005, 3.4], [2015, 6.5], [2025, 9.5], [2030, 10.5]], year);
  },
  audience(year) { return audienceScale(year); },
  station(id) { return TV_STATIONS.find(s => s.id === id) || TV_STATIONS[0]; },
  platform(id) { return STREAM_PLATFORMS.find(s => s.id === id) || STREAM_PLATFORMS[0]; },

  tvRating(q, year, type, stationScale, episodes) {
    const ep = episodes || 12;
    const fatigue = 1 - Math.min(0.3, Math.max(0, ep - 12) * 0.0022);
    let r = (3.2 + Math.pow(q / 100, 1.7) * 12.5)
      * this.eraTV(year)
      * (0.65 + typePop(type, year) * 0.35)
      * (0.75 + stationScale * 0.25)
      * fatigue;
    r *= U.rand(0.9, 1.1);
    return Math.max(0.15, r);
  },

  tvFeePerEpisode(rating, year, stationFeeMul) {
    return rating * this.audience(year) * 27000 * stationFeeMul * Math.pow(industryScale(year), 0.5);
  },

  episodeViews(q, year, platformId, type) {
    const p = this.platform(platformId);
    const base = this.audience(year) * 1e6 * p.share * Math.pow(q / 100, 2.1) * 0.35 * (0.8 + typePop(type, year) * 0.2);
    return Math.round(base * U.rand(0.85, 1.18));
  },

  scoreFor(q, year, type) {
    const popAdj = (typePop(type, year) - 1) * 0.25;
    return U.clamp(2.6 + Math.pow(q / 100, 1.5) * 7.2 + popAdj + U.rand(-0.25, 0.35), 1, 10);
  },
  siteScores(q, year, type) {
    const center = this.scoreFor(q, year, type);
    return REVIEW_SITES.map(s => U.clamp(center * s.strict + s.bias + U.rand(-0.15, 0.15), 1, 10));
  },

  /* ---------- 世界作品预处理 ---------- */
  enrichWorldWork(w) {
    if (w.avgScore != null && w.tvRating != null) return w;
    const ep = U.randInt(12, 26);
    w.episodes = ep;
    const st = this.station(U.pick(TV_STATIONS.filter(s => s.since <= w.year)).id);
    w.stationId = st.id;
    w.tvRating = +this.tvRating(w.quality, w.year, w.type, st.scale, ep).toFixed(2);
    w.viewCount = w.year >= RULES.streamingSince
      ? Math.round(this.episodeViews(w.quality, w.year, U.pick(STREAM_PLATFORMS.filter(p => p.since <= w.year)).id, w.type) * ep * 0.9)
      : 0;
    if (w.year >= RULES.reviewsSince) {
      w.scores = this.siteScores(w.quality, w.year, w.type).map(v => +v.toFixed(1));
      w.avgScore = +(w.scores.reduce((a, b) => a + b, 0) / w.scores.length).toFixed(2);
    } else {
      w.scores = null; w.avgScore = null;
    }
    return w;
  },

  /* ---------- 时间推进 ---------- */
  tick() {
    if (!G.started) return;
    G.date = U.addDays(G.date, 1);
    if (G.date.y > RULES.endYear) { endGame(); return; }

    // 制作中的项目
    G.projects.slice().forEach(p => this.tickProject(p));
    // 已完成、等待首映的项目
    G.projects.slice().forEach(p => { if (p.status === 'ready') this.readyToWork(p); });
    G.projects = G.projects.filter(p => p.status === 'making' || p.status === 'ready');

    // 播出中的作品
    G.works.filter(w => w.status === 'airing').forEach(w => this.tickAiring(w));

    if (G.date.d === 1) this.monthly();

    // 年度动画大赏：11/1 提名，12/15 颁奖
    if (G.date.y >= 2001) {
      if (G.date.m === 11 && G.date.d === 1 && typeof Awards !== 'undefined') Awards.nominate(G.date.y);
      if (G.date.m === 12 && G.date.d === 15 && typeof Awards !== 'undefined') Awards.announce(G.date.y);
    }
  },

  tickProject(p) {
    if (p.status !== 'making') return;
    p.elapsedDays = (p.elapsedDays || 0) + 1;
    const t = Math.min(1, p.elapsedDays / Math.max(1, p.durationDays));
    p.progress = t;
    if (p.elapsedDays >= p.durationDays) {
      p.status = 'ready';
      p.quality = this.calcQuality(p);
      p.progress = 1;
      pushNotice(`《${p.title}》制作完成`, `最终质量 ${p.quality.toFixed(1)} · 等待 ${p.premiere.y} 年 ${p.premiere.m} 月首映。`, 'ok');
      toast('制作完成', `《${p.title}》质量 ${p.quality.toFixed(1)}`, 'ok');
      this.readyToWork(p);
    }
  },

  readyToWork(p) {
    // 如果首映日已到，立即开播
    if (U.cmpDate(G.date, p.premiere) >= 0) {
      this.beginAiring(p);
    }
  },

  beginAiring(p) {
    p.status = 'airing';
    p.finishedAt = null;
    p.airedCount = 0;
    p.ratings = [];
    p.viewTotal = 0;
    p.nextAir = { ...p.premiere };
    if (!p.platform) p.platform = { kind: 'tv', tvId: p.tvId, platformIds: [] };
    G.works.push(p);
    G.projects = G.projects.filter(x => x.id !== p.id);
    pushNotice(`《${p.title}》开播`, `${p.premiere.y} 年 ${p.premiere.m} 月 · ${p.episodes.length} 话`, 'ok');
  },

  tickAiring(w) {
    if (w.airedCount >= w.episodes.length) { this.finishWork(w); return; }
    if (!w.nextAir) w.nextAir = { ...w.premiere };
    if (U.cmpDate(G.date, w.nextAir) < 0) return;

    const idx = w.airedCount;
    const ep = w.episodes[idx];
    const year = G.date.y;
    const epQuality = w.quality * U.rand(0.94, 1.04);
    let rating = this.tvRating(epQuality, year, w.type, this.station(w.platform.tvId || 'nhk').scale, w.episodes.length);

    // 电视台时段与平台加成
    if (w.platform.kind === 'web' && w.platform.platformIds && w.platform.platformIds.length) {
      rating *= 0.55; // 网络优先的作品电视收视较低
    }
    w.ratings.push(+rating.toFixed(2));
    w.airedCount++;

    // TV 展费
    if (w.platform.tvId) {
      const st = this.station(w.platform.tvId);
      const fee = this.tvFeePerEpisode(rating, year, st.feeMul);
      addMoney(fee, 'tvFee', `《${w.title}》第 ${idx + 1} 话 TV 展费`, true);
      w.revenue = (w.revenue || 0) + fee;
    }

    // 平台创作费
    if (year >= RULES.streamingSince && w.platform.platformIds && w.platform.platformIds.length) {
      let epViews = 0;
      w.platform.platformIds.forEach(pid => {
        epViews += this.episodeViews(epQuality, year, pid, w.type);
      });
      w.viewTotal += epViews;
      const fee = epViews * 1.8;
      addMoney(fee, 'platformFee', `《${w.title}》第 ${idx + 1} 话播放量结算`, true);
      w.revenue = (w.revenue || 0) + fee;
    }

    // 粉丝与名气
    const epFans = (w.quality / 100) * (w.platform.kind === 'web' ? 2.2 : 1.4) * Math.pow(this.audience(year) / 10, 0.55);
    G.fans += epFans;
    G.fame += (w.quality / 100) * 0.6 * (year >= 2010 ? 1.3 : 1);

    w.nextAir = U.addDays(w.nextAir, w.intervalDays || 7);
    if (w.airedCount >= w.episodes.length) this.finishWork(w);
  },

  finishWork(w) {
    if (w.status === 'done') return;
    w.status = 'done';
    w.finishedAt = { ...G.date };
    const year = G.date.y;

    // 一次性版权出售
    const license = (w.quality / 100) * w.episodes.length * 1500000 * industryScale(year) * (0.8 + G.fame / 4000);
    addMoney(license, 'license', `《${w.title}》动画版权出售`, true);
    const musicLicense = (w.quality / 100) * w.episodes.length * 260000 * industryScale(year) * (0.6 + G.fame / 5000);
    addMoney(musicLicense, 'music', `《${w.title}》音乐版权出售`, true);
    w.revenue = (w.revenue || 0) + license + musicLicense;

    // 评分
    if (year >= RULES.reviewsSince) {
      w.scores = this.siteScores(w.quality, year, w.type).map(v => +v.toFixed(1));
      w.avgScore = +(w.scores.reduce((a, b) => a + b, 0) / w.scores.length).toFixed(2);
      G.totals.bestScore = Math.max(G.totals.bestScore, w.avgScore);
    }
    const avgRating = w.ratings.length ? w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length : 0;
    w.avgRating = +avgRating.toFixed(2);
    G.totals.bestRating = Math.max(G.totals.bestRating, w.avgRating);
    G.totals.bestViews = Math.max(G.totals.bestViews, w.viewTotal || 0);
    G.totals.produced++;
    G.totals.episodes += w.episodes.length;

    // 名气、粉丝、口碑
    G.fame += w.quality * 0.6 * Math.pow(w.episodes.length, 0.28);
    if (w.quality >= 85) G.fans += w.quality * 0.5;
    if (w.quality >= 90) {
      G.totals.awards++;
      G.fame += 60;
      pushNotice(`《${w.title}》获得年度大奖`, '业界开始记住你们的名字。', 'ok');
    }

    // 漫画改编分成
    if (w.manga && w.manga.split > 0) {
      const share = (license + musicLicense) * w.manga.split;
      addMoney(-share, 'mangaShare', `《${w.title}》漫画原作分成`, true);
    }
    if (w.manga) {
      G.mangaArchive.push({
        title: w.manga.title, type: w.type, cost: w.manga.cost || 0,
        royalty: w.manga.split, workId: w.id,
      });
    }

    pushNotice(`《${w.title}》完结`, `平均收视 ${w.avgRating}%${w.avgScore ? ' · 综合评分 ' + w.avgScore : ''}${w.viewTotal ? ' · 播放 ' + U.fmtNum(w.viewTotal) : ''}`, 'ok');
    logLine(`《${w.title}》完结，收入合计 ${U.fmtMoney(w.revenue || 0)}`);
    if (typeof Achievements !== 'undefined') Achievements.check();
  },

  /* ---------- 制作质量 ---------- */
  calcQuality(p) {
    const skills = p.crew.map(id => {
      const e = G.employees.find(x => x.id === id);
      return e ? e.skill : 40;
    });
    const avg = skills.length ? skills.reduce((a, b) => a + b, 0) / skills.length : 40;
    let q = 34 + avg * 0.38;
    q += companyQualityBonus();

    // 关键岗位完备度
    const need = ['director', 'writer', 'animator', 'art', 'sound'];
    const have = p.crew.map(id => { const e = G.employees.find(x => x.id === id); return e && e.role; });
    let missing = 0;
    need.forEach(r => { if (!have.includes(r)) missing++; });
    q -= missing * 4.5;
    if (have.includes('musicproducer')) q += 3;
    if (have.some(r => r === 'va')) q -= 0;

    // 预算档位
    q += p.budget === 'high' ? 7 : p.budget === 'low' ? -7 : 0;

    // 主打类型加成
    if (p.type === G.company.mainType) q += 5;
    // 类型研究深度（研究越多越懂行）
    q += Math.min(4, G.researchCount * 0.5);

    // 声优匹配
    if (p.cast && p.cast.length) {
      const vaSkills = p.cast.map(c => {
        const e = G.employees.find(x => x.id === c.vaId);
        return e ? e.skill : 0;
      });
      const vaAvg = vaSkills.reduce((a, b) => a + b, 0) / vaSkills.length;
      q += (vaAvg - 55) * 0.12;
      const famous = p.cast.filter(c => { const e = G.employees.find(x => x.id === c.vaId); return e && e.fame > 40; }).length;
      q += Math.min(6, famous * 1.6);
    }
    // 歌曲
    if (p.songs && p.songs.length) {
      const withMusic = p.songs.filter(s => s.title).length;
      q += Math.min(6, withMusic * 1.2);
    }
    // 漫画原作
    if (p.manga) q += (p.manga.pop - 0.9) * 14;

    // 集数过长会稀释质量
    if (p.episodes.length > 26) q -= Math.min(10, (p.episodes.length - 26) * 0.25);
    // 时长极端
    const avgDur = p.episodes.reduce((a, e) => a + e.dur, 0) / p.episodes.length;
    if (avgDur < 300) q -= 2;

    return U.clamp(q + U.rand(-3.5, 3.5), 15, 99);
  },

  /* ---------- 月度结算 ---------- */
  monthly() {
    const y = G.date.y, m = G.date.m;
    const key = y * 100 + m;
    if (G.lastMonth === key) return;
    G.lastMonth = key;

    // 薪水
    const salary = G.employees.reduce((a, e) => a + e.salary, 0);
    if (salary > 0) addMoney(-salary, 'salary', `${G.employees.length} 名员工月薪`, true);

    // 设施维护
    const upkeep = upkeepMonthly();
    addMoney(-upkeep, 'upkeep', '事务所维护与设备折旧', true);

    // 老作品持续版权收入
    let royalty = 0;
    G.works.filter(w => w.status === 'done').forEach(w => {
      const fy = w.finishedAt ? w.finishedAt.y : y;
      const age = Math.max(0, y - fy);
      const decay = Math.pow(0.94, age * 12);
      royalty += (w.quality / 100) * 850000 * industryScale(y) * (1 + G.fame / 2500) * Math.max(0.12, decay);
    });
    if (royalty > 0) addMoney(royalty, 'license', '既有作品版权分成', true);

    // 自然粉丝增长 / 衰减
    const famePull = Math.pow(G.fame, 0.9) * 0.35 * (G.date.y >= 2010 ? 1.4 : 1);
    G.fans += famePull * U.rand(0.85, 1.15);
    if (G.employees.length === 0) G.fame *= 0.998;

    // 员工心情与流失
    G.employees.forEach(e => {
      e.mood = U.clamp(e.mood + (U.chance(0.6) ? 1 : -1), 55, 100);
    });
    const busy = new Set();
    G.projects.forEach(p => (p.crew || []).forEach(id => busy.add(id)));
    G.employees.forEach(e => {
      if (e.mood < 45 && !busy.has(e.id) && U.chance(0.02)) {
        toast('员工离职', `${e.name} 因不满离开了公司。`, 'bad');
        G.employees = G.employees.filter(x => x.id !== e.id);
      }
    });

    // 人才市场刷新
    if (G.jobMarket.length < 5 || U.chance(0.6)) refreshJobMarket();

    // 漫画提案
    this.maybeMangaOffer();

    if (typeof Achievements !== 'undefined') Achievements.check();

    // 现实模式破产
    if (G.mode === 'real' && G.money < -20000000 && !G.flags.bankrupt) {
      G.flags.bankrupt = true;
      G.started = false;
      G.speed = 0;
      pushNotice('资金链断裂', '公司已无法维持经营。银行冻结了账户。', 'bad');
      saveGame(true);
      showBankrupt();
    }

    saveGame(true);
  },

  maybeMangaOffer() {
    if (G.works.filter(w => w.status === 'done').length < 1) return;
    const fameChance = U.clamp(G.fame / 3000, 0, 0.55) * (G.date.y >= 1990 ? 1 : 0.6);
    if (!U.chance(fameChance * 0.35)) return;
    const used = new Set(G.mangaArchive.map(x => x.title));
    const pool = MANGA_POOL.filter(mg => !used.has(mg.title));
    if (!pool.length) return;
    const mg = U.pick(pool);
    const offer = {
      id: U.uid(), ...mg,
      quality: U.clamp(52 + mg.pop * 26 + U.rand(-6, 10), 40, 96),
      royalty: 0.12 + U.rand(0, 0.1),
      expires: U.addDays(G.date, 90),
      status: 'pending',
    };
    G.mangaOffers.push(offer);
    pushNotice('收到漫画改编提案', `《${mg.title}》的作者希望与贵司合作。`, '');
  },

  /* ---------- 排行榜数据 ---------- */
  allRanked() {
    const cur = G.date;
    const world = G.worldWorks.filter(w => {
      const d = { y: w.year, m: w.month || 1, d: 1 };
      return U.cmpDate(d, cur) <= 0;
    });
    const mine = G.works.filter(w =>
      w.premiere && U.cmpDate(w.premiere, cur) <= 0 && (w.status === 'airing' || w.status === 'done')
    );
    return world.concat(mine);
  },

  /* ---------- 存档后恢复播出 ---------- */
  resume() {
    G.works.filter(w => w.status === 'airing' && !w.nextAir).forEach(w => { w.nextAir = { ...w.premiere }; });
  },
};

/* ---------- 结束游戏 ---------- */
function endGame() {
  G.started = false;
  G.speed = 0;
  saveGame(true);
  showEnding();
}
