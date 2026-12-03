/* ===== 年度动画大赏（2001 年起） ===== */
const AWARDS = [
  { id: 'grand',    name: '年度最佳作品', desc: '一年中最具综合水准的番剧。', mult: 1.6, fameWin: 600, fameNom: 45, prefers: [] },
  { id: 'director', name: '最佳导演',     desc: '以整体调度与演出见长。',     mult: 1.2, fameWin: 380, fameNom: 35, prefers: [] },
  { id: 'writer',   name: '最佳编剧',     desc: '故事与结构最扎实的作品。',   mult: 1.1, fameWin: 340, fameNom: 32, prefers: ['mystery', 'detective', 'romance', 'youth', 'history'] },
  { id: 'art',      name: '最佳美术',     desc: '画面与世界观最惊艳。',       mult: 1.1, fameWin: 320, fameNom: 30, prefers: ['fantasy', 'scifi', 'cyberpunk', 'myth'] },
  { id: 'music',    name: '最佳音乐',     desc: '配乐与氛围最出色的作品。',   mult: 1.1, fameWin: 320, fameNom: 30, prefers: ['band', 'music', 'idol', 'healing'] },
  { id: 'voice',    name: '最佳配音',     desc: '声音表演最动人的作品。',     mult: 1.0, fameWin: 300, fameNom: 28, prefers: ['campus', 'romance', 'bl', 'yuri'] },
  { id: 'song',     name: '最佳主题曲',   desc: '年度最洗脑或最动人的歌曲。', mult: 1.1, fameWin: 320, fameNom: 30, prefers: ['band', 'music', 'idol'] },
  { id: 'newcomer', name: '最佳新作',     desc: '当年最亮眼的新企划。',       mult: 0.9, fameWin: 280, fameNom: 26, prefers: [] },
  { id: 'long',     name: '最佳长篇',     desc: '24 话以上的长篇叙事。',      mult: 1.2, fameWin: 360, fameNom: 34, prefers: [] },
  { id: 'short',    name: '最佳短篇',     desc: '13 话以内的紧凑之作。',      mult: 0.9, fameWin: 280, fameNom: 26, prefers: [] },
];

const AWARD_MAP = {};
AWARDS.forEach(a => { AWARD_MAP[a.id] = a; });

function awardHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}
function awardYearOf(w) {
  return w.year || (w.premiere && w.premiere.y) || 0;
}
function awardEpisodes(w) {
  if (w.episodes && w.episodes.length) return w.episodes.length;
  return w.episodes || 12;
}
function awardRating(w) {
  if (w.avgRating != null) return w.avgRating;
  if (w.ratings && w.ratings.length) return w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length;
  return w.tvRating || 0;
}
function awardViews(w) { return w.viewTotal != null ? w.viewTotal : (w.viewCount || 0); }

function awardSnapshot(w) {
  return {
    id: w.id, title: w.title, owner: w.owner || 'world', type: w.type,
    quality: w.quality, episodes: awardEpisodes(w), year: awardYearOf(w),
    avgScore: w.avgScore || null, avgRating: w.avgRating || null, tvRating: w.tvRating || 0,
    viewTotal: w.viewTotal || 0, viewCount: w.viewCount || 0,
    songCount: w.owner === 'player' ? (w.songs || []).length : 1,
  };
}

const Awards = {
  season(year) {
    if (!G.awards) G.awards = {};
    return G.awards[year] || null;
  },
  candidates(year) {
    const world = G.worldWorks.filter(w => w.year === year);
    const player = G.works.filter(w => w.premiere && w.premiere.y === year);
    return world.concat(player);
  },
  eligible(award, w) {
    const ep = awardEpisodes(w);
    if (award.id === 'long') return ep >= 24;
    if (award.id === 'short') return ep <= 13;
    if (award.id === 'song') return w.owner === 'player' ? (w.songs && w.songs.length > 0) : true;
    return true;
  },
  score(award, w, year, phase) {
    let s = w.quality;
    const pop = typePop(w.type, year);
    s += (pop - 1) * 4;
    if (award.prefers && award.prefers.includes(w.type)) s += 6;
    if (award.id === 'long') s += Math.min(6, awardEpisodes(w) * 0.12);
    if (award.id === 'short') s += awardEpisodes(w) <= 12 ? 3 : 0;
    if (award.id === 'song') s += Math.min(5, (w.songCount != null ? w.songCount : (w.songs ? w.songs.length : 1)) * 1.2);
    s += Math.min(6, awardRating(w) * 0.25);
    s += Math.min(6, Math.log10(awardViews(w) + 10));
    s += awardHash(phase + w.id + award.id + year) * 7;
    return s;
  },

  nominate(year) {
    if (year < 2001) return;
    if (!G.awards) G.awards = {};
    if (G.awards[year]) return;
    const cands = this.candidates(year);
    if (cands.length < 3) return;

    const season = { year, stage: 'nominated', nominations: {}, winners: {}, nominatedAt: { ...G.date } };
    let playerNoms = 0;
    AWARDS.forEach(a => {
      const pool = cands.filter(w => this.eligible(a, w))
        .map(w => ({ w, s: this.score(a, w, year, 'nom') }))
        .sort((x, y) => y.s - x.s)
        .slice(0, 5);
      season.nominations[a.id] = pool.map(x => awardSnapshot(x.w));
      playerNoms += pool.filter(x => (x.w.owner || 'world') === 'player').length;
    });
    G.awards[year] = season;

    if (playerNoms > 0) {
      const fameGain = playerNoms * 32;
      G.fame += fameGain;
      G.fans += fameGain * 0.35;
      pushNotice(`第 ${year - 2000} 届动画大赏 · 提名公布`, `你的作品共获得 ${playerNoms} 项提名，知名度 +${fameGain}。`, 'ok');
      toast('提名公布', `你的作品获得 ${playerNoms} 项提名！`, 'ok', 5200);
    } else {
      pushNotice(`第 ${year - 2000} 届动画大赏 · 提名公布`, `本届提名已公布，你的公司暂无入围作品。`, '');
    }
    logLine(`第 ${year - 2000} 届动画大赏提名公布，玩家获得 ${playerNoms} 项提名`);
    saveGame(true);
  },

  announce(year) {
    const season = this.season(year);
    if (!season || season.stage === 'announced') return;
    let playerWins = 0;
    season.winners = {};
    AWARDS.forEach(a => {
      const noms = season.nominations[a.id] || [];
      if (!noms.length) return;
      const winner = noms.slice().sort((x, y) =>
        this.score(a, y, year, 'win') - this.score(a, x, year, 'win')
      )[0];
      season.winners[a.id] = winner;
      if (winner.owner === 'player') {
        playerWins++;
        this.applyWin(winner, a, year);
      }
    });
    season.stage = 'announced';
    season.announcedAt = { ...G.date };

    const titles = AWARDS.filter(a => season.winners[a.id])
      .map(a => `${a.name}《${season.winners[a.id].title}》`);
    pushNotice(`第 ${year - 2000} 届动画大赏 · 颁奖结果`,
      playerWins > 0 ? `你的公司斩获 ${playerWins} 个奖项！${titles.join('；')}` : `本届获奖名单已出炉。${titles.slice(0, 3).join('；')}`,
      playerWins > 0 ? 'ok' : '');
    if (playerWins > 0) toast('颁奖典礼', `斩获 ${playerWins} 个奖项！`, 'ok', 6000);
    logLine(`第 ${year - 2000} 届动画大赏颁奖，玩家获得 ${playerWins} 个奖项`);
    saveGame(true);
  },

  applyWin(snap, award, year) {
    const work = G.works.find(w => w.id === snap.id);
    const prize = Math.round(3000000 * Sim.inflation(year) * award.mult);
    G.fame += award.fameWin;
    G.fans += award.fameWin * 0.5;
    addMoney(prize, 'award', `「${award.name}」奖金 ·《${snap.title}》`, true);
    if (work) {
      work.awardCount = (work.awardCount || 0) + 1;
      work.awards = (work.awards || []).concat(award.name);
      if (work.ratings && work.ratings.length) {
        work.ratings = work.ratings.map(r => +(r * 1.05).toFixed(2));
        work.avgRating = +(work.ratings.reduce((a, b) => a + b, 0) / work.ratings.length).toFixed(2);
        G.totals.bestRating = Math.max(G.totals.bestRating, work.avgRating);
      }
      if (work.avgScore) {
        work.scores = (work.scores || []).map(s => Math.min(10, +(s + 0.2).toFixed(1)));
        work.avgScore = +(work.scores.reduce((a, b) => a + b, 0) / work.scores.length).toFixed(2);
        G.totals.bestScore = Math.max(G.totals.bestScore, work.avgScore);
      }
      if (work.viewTotal) {
        work.viewTotal = Math.round(work.viewTotal * 1.08);
        G.totals.bestViews = Math.max(G.totals.bestViews, work.viewTotal);
      }
      if (work.viewCount) work.viewCount = Math.round(work.viewCount * 1.08);
    }
    pushNotice(`获奖 · ${award.name}`, `《${snap.title}》获得${award.name}，奖金 ${U.fmtMoney(prize)}，知名度 +${award.fameWin}。`, 'ok');
  },

  seasonLabel(year) { return `第 ${year - 2000} 届`; },
  latestYear() {
    const years = Object.keys(G.awards || {}).map(Number);
    if (!years.length) return null;
    return Math.max(...years);
  },
};
