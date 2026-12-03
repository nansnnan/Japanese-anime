/* ===== 通用工具 ===== */
const U = {
  $: (sel, root) => (root || document).querySelector(sel),
  $$: (sel, root) => Array.from((root || document).querySelectorAll(sel)),

  els(tag, attrs, children) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.startsWith('on') && typeof attrs[k] === 'function') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    }
    if (children != null) {
      if (Array.isArray(children)) children.forEach(c => c != null && n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
      else if (typeof children === 'string') n.innerHTML = children;
      else n.appendChild(children);
    }
    return n;
  },

  rand(a, b) { return a + Math.random() * (b - a); },
  randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  picks(arr, n) { return U.shuffle(arr.slice()).slice(0, n); },
  chance(p) { return Math.random() < p; },
  shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
  lerp(a, b, t) { return a + (b - a) * t; },
  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); },

  esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  fmtMoney(v, opts) {
    const sign = v < 0 ? '-' : '';
    const a = Math.abs(v);
    if (a >= 1e12) return sign + (a / 1e12).toFixed(2) + ' 兆';
    if (a >= 1e8) return sign + (a / 1e8).toFixed(2) + ' 億';
    if (a >= 1e4) return sign + (a / 1e4).toFixed(a >= 1e7 ? 0 : 1) + ' 万';
    return sign + Math.round(a).toLocaleString();
  },
  fmtMoneyFull(v) { return (v < 0 ? '-' : '') + '¥' + Math.abs(Math.round(v)).toLocaleString(); },
  fmtNum(v) {
    if (v >= 1e8) return (v / 1e8).toFixed(2) + ' 億';
    if (v >= 1e4) return (v / 1e4).toFixed(1) + ' 万';
    return Math.round(v).toLocaleString();
  },
  fmtInt(v) { return Math.round(v).toLocaleString(); },
  pct(v, d) { return (v * 100).toFixed(d == null ? 1 : d) + '%'; },

  clamp01(v) { return U.clamp(v, 0, 1); },

  era(y) {
    if (y < 1989) return '昭和 ' + (y - 1925) + ' 年';
    if (y < 2019) return '平成 ' + (y - 1988) + ' 年';
    return '令和 ' + (y - 2018) + ' 年';
  },
  dateLabel(d) { return `${d.y} 年 ${d.m} 月 ${d.d} 日`; },

  weekday(d) { return ['日', '一', '二', '三', '四', '五', '六'][new Date(d.y, d.m - 1, d.d).getDay()]; },

  daysInMonth(y, m) { return new Date(y, m, 0).getDate(); },

  addDays(d, n) {
    const dt = new Date(d.y, d.m - 1, d.d);
    dt.setDate(dt.getDate() + n);
    return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() };
  },
  cmpDate(a, b) {
    return a.y !== b.y ? a.y - b.y : a.m !== b.m ? a.m - b.m : a.d - b.d;
  },
  daysBetween(a, b) {
    const da = new Date(a.y, a.m - 1, a.d), db = new Date(b.y, b.m - 1, b.d);
    return Math.round((db - da) / 86400000);
  },
  ymKey(d) { return d.y * 100 + d.m; },

  scalePop(points, year) {
    // points: [[year,val], ...] 升序
    if (year <= points[0][0]) return points[0][1];
    for (let i = 0; i < points.length - 1; i++) {
      const [y0, v0] = points[i], [y1, v1] = points[i + 1];
      if (year >= y0 && year <= y1) {
        const t = (year - y0) / (y1 - y0);
        return U.lerp(v0, v1, t);
      }
    }
    return points[points.length - 1][1];
  },

  initials(name) {
    if (!name) return '?';
    const s = String(name).trim();
    return /[\u4e00-\u9fa5]/.test(s) ? s.slice(0, 1) : s.slice(0, 2).toUpperCase();
  },

  // 颜色根据质量：低→灰粉，高→金
  qualityTone(q) {
    if (q >= 88) return 'gold';
    if (q >= 75) return '';
    if (q >= 60) return 'blue';
    return 'green';
  },
  gradeLabel(q) {
    if (q >= 92) return 'S';
    if (q >= 84) return 'A';
    if (q >= 74) return 'B';
    if (q >= 62) return 'C';
    if (q >= 50) return 'D';
    return 'E';
  },

  deepCopy(o) { return JSON.parse(JSON.stringify(o)); },
};
