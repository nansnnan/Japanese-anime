# -*- coding: utf-8 -*-
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1920, 1080
FPS = 30
FONT_R = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FONT_B = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
SC = 2

import os as _os
D = json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'game-data.json'), encoding='utf-8'))
ACH = D['achievements']
AWARDS = D['awards']

PINK = (255, 143, 184)
PINK2 = (247, 106, 161)
PINK_D = (219, 77, 136)
WHITE = (255, 255, 255)
GRAY = (176, 158, 168)
DIM = (120, 100, 110)
GOLD = (232, 161, 60)
BLUE = (124, 158, 232)
BG_T = (24, 16, 22)
BG_B = (46, 27, 38)

FC = {}
def F(size, bold=True):
    k = (size, bold)
    if k not in FC:
        FC[k] = ImageFont.truetype(FONT_B if bold else FONT_R, size, index=SC)
    return FC[k]

def clamp01(x): return 0.0 if x < 0 else 1.0 if x > 1 else x
def ease(t): return 1 - (1 - clamp01(t)) ** 3
def seg(t, a, b): return clamp01((t - a) / (b - a)) if b > a else (1.0 if t >= b else 0.0)
def lerp(a, b, t): return a + (b - a) * t
def rgba(c, a=255): return (c[0], c[1], c[2], int(max(0, min(255, a))))
def a_in(t, start, dur=0.6): return ease(seg(t, start, start + dur)) * 255

class C:
    def __init__(self, base):
        self.img = base.copy()
        self.layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.layer)
    def text(self, xy, s, size, color, bold=True, anchor='la', spacing=0):
        f = F(size, bold)
        if spacing <= 0:
            self.d.text(xy, s, font=f, fill=color, anchor=anchor)
            return
        total = sum(self.d.textlength(ch, font=f) for ch in s) + spacing * (len(s) - 1)
        x, y = xy
        if anchor[0] == 'm': x -= total / 2
        elif anchor[0] == 'r': x -= total
        for ch in s:
            self.d.text((x, y), ch, font=f, fill=color, anchor='l' + anchor[1])
            x += self.d.textlength(ch, font=f) + spacing
    def card(self, box, fill=(255,255,255,10), outline=(255,255,255,34), radius=18, width=2, shadow=True):
        x0, y0, x1, y1 = box
        if shadow:
            self.d.rounded_rectangle((x0+7, y0+11, x1+7, y1+11), radius=radius, fill=(0,0,0,55))
        self.d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)
    def rect(self, box, fill=None, outline=None, radius=0, width=2):
        if radius:
            self.d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)
        else:
            self.d.rectangle(box, fill=fill, outline=outline, width=width)
    def compose(self):
        return Image.alpha_composite(self.img, self.layer)

def make_bg():
    img = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        c = tuple(int(BG_T[i] + (BG_B[i] - BG_T[i]) * t) for i in range(3))
        d.line([(0, y), (W, y)], fill=c + (255,))
    glow = Image.new('RGBA', (W, H), (0,0,0,0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-420, -520, 1000, 760], fill=(130, 32, 78, 95))
    gd.ellipse([W-760, H-560, W+380, H+420], fill=(96, 34, 88, 75))
    gd.ellipse([W//2-300, -300, W//2+300, 260], fill=(120, 40, 80, 45))
    glow = glow.filter(ImageFilter.GaussianBlur(170))
    return Image.alpha_composite(img, glow)

BASE = make_bg()

# 粒子
PARTICLES = []
import random
random.seed(7)
for _ in range(70):
    PARTICLES.append((random.uniform(0, W), random.uniform(0, H), random.uniform(1.2, 4.2),
                      random.uniform(6, 22), random.uniform(0.4, 1.0)))

def draw_particles(c, t, alpha=1.0):
    for x, y, r, sp, ph in PARTICLES:
        yy = (y - t * sp) % (H + 60) - 30
        xx = x + math.sin(t * 0.7 + ph * 6) * 14
        c.d.ellipse((xx - r, yy - r, xx + r, yy + r), fill=rgba((255, 190, 216), 26 * alpha))

SCENES = []

# ================= 标题 =================
def scene_title(c, t):
    draw_particles(c, t, 1.0)
    al = a_in(t, 0.3, 1.2)
    c.text((W/2, 300), 'ANIME PRODUCTION SIMULATOR', 24, rgba(PINK, al), True, 'ma', 9)
    al2 = a_in(t, 0.8, 1.1)
    c.text((W/2, 400 + (1 - ease(seg(t, 0.8, 2.0))) * 28), '日本番剧制作', 150, rgba(WHITE, al2), True, 'ma', 10)
    # 横线
    lw = ease(seg(t, 2.0, 3.0)) * 560
    if lw > 1:
        c.d.line([(W/2 - lw/2, 640), (W/2 + lw/2, 640)], fill=rgba(PINK2, 230), width=3)
    al3 = a_in(t, 2.5, 0.8)
    c.text((W/2, 690), '从一间工作室，到一代传奇', 38, rgba((235, 215, 225), al3), False, 'ma', 4)
    al4 = a_in(t, 3.4, 0.7)
    c.text((W/2, 960), 'PROMO FILM 01   ·   1970 — 2030', 20, rgba(GRAY, al4), False, 'ma', 6)
    return c.compose()

# ================= 时间线 =================
def scene_timeline(c, t):
    draw_particles(c, t, 0.5)
    al = a_in(t, 0.2, 0.7)
    c.text((140, 120), '60 年，观众从 600 万到 2 亿', 58, rgba(WHITE, al), True, 'la', 2)
    c.text((142, 196), 'AUDIENCE GROWTH   ·   1970 — 2030', 18, rgba(PINK, a_in(t, 0.5, 0.6)), True, 'la', 5)

    data = [(1970, 6), (1980, 15), (1990, 20), (2000, 27), (2010, 52), (2015, 78), (2020, 132), (2030, 205)]
    x0, x1 = 250, 1690
    yb, yt = 810, 430
    maxv = 205
    prog = ease(seg(t, 1.0, 5.0))
    # 网格
    for gy in range(4):
        yy = yt + (yb - yt) * gy / 3
        c.d.line([(x0, yy), (x1, yy)], fill=rgba((255,255,255), 16), width=1)
    # 计算点
    pts = []
    for i, (yr, v) in enumerate(data):
        x = x0 + (x1 - x0) * (yr - 1970) / 60
        y = yb - (yb - yt) * (v / maxv) ** 0.62
        pts.append((x, y, yr, v))
    # 折线到 prog
    cur = 1970 + 60 * prog
    draw_pts = []
    for (x, y, yr, v) in pts:
        if yr <= cur:
            draw_pts.append((x, y))
        else:
            # 插值最后一个
            prev = draw_pts[-1] if draw_pts else (x0, yb)
            t2 = (cur - (pts[pts.index((x,y,yr,v))-1][2] if pts.index((x,y,yr,v))>0 else 1970)) / max(1e-6, (yr - (pts[pts.index((x,y,yr,v))-1][2] if pts.index((x,y,yr,v))>0 else 1970)))
            draw_pts.append((lerp(prev[0], x, t2), lerp(prev[1], y, t2)))
            break
    if len(draw_pts) > 1:
        c.d.line(draw_pts, fill=rgba(PINK, 235), width=5, joint='curve')
    # 点与标签
    for (x, y, yr, v) in pts:
        if yr <= cur + 0.01:
            c.d.ellipse((x-9, y-9, x+9, y+9), fill=rgba(PINK_D, 255), outline=rgba(WHITE, 220), width=2)
            c.text((x, yb + 24), str(yr), 20, rgba(GRAY, 210), False, 'ma')
            c.text((x, y - 34), f'{v}M', 18, rgba(PINK, 210), False, 'ma')
    # 当前观众大数字
    c.text((140, 300), f'{int(lerp(6,205,prog))}M', 84, rgba(WHITE, 235), True)
    c.text((142, 396), '潜在观众规模', 20, rgba(GRAY, 200), False)
    al2 = a_in(t, 4.2, 0.8)
    marks = [(1978, '观众开始增多'), (2002, '进入快速增长'), (2020, '爆炸式增长')]
    for i, (yr, label) in enumerate(marks):
        x = x0 + (x1 - x0) * (yr - 1970) / 60
        c.d.line([(x, yt-40), (x, yb)], fill=rgba(GOLD, 70 * al2 / 255), width=1)
        c.text((x, yt - 66), label, 18, rgba(GOLD, al2), True, 'ma')
    return c.compose()

# ================= 公司 =================
def scene_company(c, t):
    draw_particles(c, t, 0.4)
    c.text((140, 120), '经营你的动画公司', 58, rgba(WHITE, a_in(t,0.2,0.7)), True, 'la', 2)
    c.text((142, 196), 'COMPANY   ·   8 LEVELS', 18, rgba(PINK, a_in(t,0.4,0.6)), True, 'la', 5)
    lv = [(1,'个人工作室'),(2,'小型制作会社'),(3,'独立动画公司'),(4,'知名动画工作室'),
          (5,'一线制作公司'),(6,'业界中坚'),(7,'动画帝国'),(8,'传奇殿堂')]
    bw, bh, gap = 400, 156, 30
    x0 = (W - (4*bw + 3*gap)) / 2
    y0 = 290
    for i, (n, name) in enumerate(lv):
        st = 0.7 + i * 0.18
        p = ease(seg(t, st, st + 0.55))
        if p <= 0: continue
        col = i // 4; row = i % 4
        x = x0 + row * (bw + gap)
        y = y0 + col * (bh + 34) + (1 - p) * 26
        c.card((x, y, x + bw, y + bh), fill=rgba((255,255,255), int(12*p)), outline=rgba(PINK, int(90*p)), radius=16)
        c.text((x + 28, y + 32), f'Lv.{n}', 26, rgba(PINK, 220*p), True)
        c.text((x + 28, y + 78), name, 28, rgba(WHITE, 240*p), True)
        # 进度点
        for k in range(n):
            c.d.ellipse((x + bw - 34 - k*16, y + 36, x + bw - 24 - k*16, y + 46), fill=rgba(PINK, 200*p))
    al = a_in(t, 2.6, 0.9)
    c.text((W/2, 760), '7 处选址   ·   18 类职位   ·   现实 / 沙盒 双模式', 26, rgba((235,215,225), al), False, 'ma', 3)
    al2 = a_in(t, 3.2, 0.9)
    c.text((W/2, 810), '员工上限、制作质量、维护费随等级提升', 20, rgba(GRAY, al2), False, 'ma', 2)
    return c.compose()

# ================= 制作 =================
def scene_production(c, t):
    draw_particles(c, t, 0.35)
    c.text((140, 110), '从企划到播出', 58, rgba(WHITE, a_in(t,0.2,0.7)), True, 'la', 2)
    c.text((142, 186), 'PRODUCTION PIPELINE', 18, rgba(PINK, a_in(t,0.4,0.6)), True, 'la', 5)
    steps = [
        ('01', '企划', ['片名 / 类型', '首映日期', '电视台 / 平台', '更新频率']),
        ('02', '每集设定', ['集数 1–65535', '每集 1–256 分钟', '逐集标题与时长', '每日 / 每周 / 每月']),
        ('03', '角色与声优', ['角色绘制', '美术人力', '声优指派', '人气加成']),
        ('04', '音乐', ['OP / ED / 插曲', '时长与演唱信息', '全剧集播放', '音乐制作人']),
        ('05', '播出', ['周更 / 月更', '收视率', '评分与播放量', '版权与分成']),
    ]
    bw, bh, gap = 320, 430, 26
    x0 = (W - (5*bw + 4*gap)) / 2
    y0 = 280
    active = int(t / 2.1)
    for i, (num, name, items) in enumerate(steps):
        p = ease(seg(t, 0.5 + i*0.22, 1.05 + i*0.22))
        if p <= 0: continue
        x = x0 + i * (bw + gap)
        on = (i == active)
        c.card((x, y0 + (1-p)*24, x + bw, y0 + bh + (1-p)*24),
               fill=rgba((255,255,255), int((26 if on else 10) * p)),
               outline=rgba(PINK if on else (255,255,255), int((160 if on else 40)*p)),
               radius=18, width=3 if on else 2)
        c.text((x + 26, y0 + 26), num, 22, rgba(PINK, 230*p), True)
        c.text((x + 26, y0 + 62), name, 34, rgba(WHITE, 245*p), True)
        for j, it in enumerate(items):
            yy = y0 + 140 + j * 48
            c.d.ellipse((x + 28, yy + 11, x + 36, yy + 19), fill=rgba(PINK, 190*p))
            c.text((x + 50, yy), it, 19, rgba((226,210,220), 230*p), False)
        if i < 4:
            c.d.line([(x + bw + 4, y0 + bh/2), (x + bw + gap - 4, y0 + bh/2)], fill=rgba(PINK, int(90*p)), width=2)
    al = a_in(t, 3.0, 0.9)
    c.text((W/2, 1010), '18 类职位　·　8 级公司　·　40 种类型　·　10 项大奖', 19, rgba(GRAY, al), False, 'ma', 3)
    return c.compose()

# ================= 世界 =================
def scene_world(c, t):
    draw_particles(c, t, 0.4)
    c.text((140, 110), '一个完整的动画世界', 58, rgba(WHITE, a_in(t,0.2,0.7)), True, 'la', 2)
    c.text((142, 186), 'WORLD   ·   TELEVISION / REVIEWS / STREAMING', 18, rgba(PINK, a_in(t,0.4,0.6)), True, 'la', 4)
    cards = [
        ('9', '家电视台', '规模与展费决定收视基本盘'),
        ('10', '家评分网站', '2000 年起，10 站综合评分'),
        ('6', '个视频平台', '2010 年起，播放量分成'),
        ('3', '大排行榜', '收视 / 评分 / 播放量'),
    ]
    bw, bh, gap = 720, 210, 40
    x0 = 180
    y0 = 270
    for i, (num, label, desc) in enumerate(cards):
        p = ease(seg(t, 0.6 + i*0.25, 1.2 + i*0.25))
        if p <= 0: continue
        col = i // 2; row = i % 2
        x = x0 + row * (bw + gap)
        y = y0 + col * (bh + 34) + (1-p)*22
        c.card((x, y, x + bw, y + bh), fill=rgba((255,255,255), int(16*p)), outline=rgba(PINK, int(80*p)), radius=18)
        c.text((x + 40, y + 44), num, 72, rgba(PINK, 235*p), True)
        nw = c.d.textlength(num, font=F(72, True))
        c.text((x + 40 + nw + 18, y + 52), label, 30, rgba(WHITE, 240*p), True)
        c.text((x + 40, y + 140), desc, 20, rgba(GRAY, 220*p), False)
    al = a_in(t, 2.6, 0.9)
    tags = ['类型研究所 40 种', '收支账本', '漫画改编', '存档导入导出']
    tx = 180
    for s in tags:
        wdt = c.d.textlength(s, font=F(20, True))
        c.d.rounded_rectangle((tx, 790, tx + wdt + 44, 840), radius=25, fill=rgba((255,255,255), int(12*al/255)), outline=rgba(PINK, int(90*al/255)), width=1)
        c.text((tx + 22, 803), s, 20, rgba((235,215,225), al), True)
        tx += wdt + 62
    al2 = a_in(t, 3.2, 0.8)
    c.text((180, 880), '收入：动画版权 · 音乐版权 · TV 展费 · 平台创作费　　支出：薪水 · 维护费 · 制作成本', 19, rgba(GRAY, al2), False)
    return c.compose()

# ================= 颁奖 =================
def scene_awards(c, t):
    draw_particles(c, t, 0.4)
    c.text((140, 100), '年度动画大赏', 58, rgba(WHITE, a_in(t,0.2,0.7)), True, 'la', 2)
    c.text((142, 176), 'ANNUAL AWARDS   ·   SINCE 2001', 18, rgba(GOLD, a_in(t,0.4,0.6)), True, 'la', 5)
    p = ease(seg(t, 0.5, 1.4))
    # 奖杯
    cx, cy = 1580, 200
    c.d.ellipse((cx-70, cy-70, cx+70, cy+70), outline=rgba(GOLD, 220*p), width=6)
    c.d.polygon([(cx-42, cy-30), (cx+42, cy-30), (cx+28, cy+34), (cx-28, cy+34)], outline=rgba(GOLD, 220*p), width=5)
    c.d.rectangle((cx-8, cy+34, cx+8, cy+70), fill=rgba(GOLD, 200*p))
    c.d.rectangle((cx-38, cy+74, cx+38, cy+84), fill=rgba(GOLD, 200*p))
    c.text((cx, cy+120), 'AWARD', 18, rgba(GOLD, 230*p), True, 'ma', 6)
    # 奖项
    aw = [a['name'] for a in AWARDS]
    bw, bh, gap = 330, 82, 26
    x0 = 160
    y0 = 350
    for i, name in enumerate(aw):
        p2 = ease(seg(t, 1.0 + i*0.16, 1.45 + i*0.16))
        if p2 <= 0: continue
        col = i // 5; row = i % 5
        x = x0 + row * (bw + gap)
        y = y0 + col * (bh + gap) + (1-p2)*18
        c.card((x, y, x + bw, y + bh), fill=rgba((255,255,255), int(12*p2)), outline=rgba(GOLD if i < 2 else PINK, int(90*p2)), radius=14, width=2)
        c.d.ellipse((x+24, y+bh/2-5, x+34, y+bh/2+5), fill=rgba(GOLD if i < 2 else PINK, 220*p2))
        c.text((x + 48, y + 27), name, 23, rgba(WHITE, 240*p2), True)
    al = a_in(t, 3.4, 0.9)
    c.text((160, 720), '11 月 1 日提名　·　12 月 15 日颁奖', 30, rgba(GOLD, al), True)
    c.text((160, 786), '提名提升知名度　·　获奖提升知名度、收视、评分与播放量，并发放奖金', 20, rgba((230,215,220), al), False)
    c.text((160, 846), '玩家作品与世界作品同台竞争', 20, rgba(GRAY, al), False)
    return c.compose()

# ================= 成就 =================
TIER_COL = {'common': PINK, 'rare': BLUE, 'legend': GOLD}
TIER_CN = {'common': '普通', 'rare': '稀有', 'legend': '传说'}
ach_sorted = [a for a in ACH if a['tier'] == 'common'] + [a for a in ACH if a['tier'] == 'rare'] + [a for a in ACH if a['tier'] == 'legend']

def scene_achievements(c, t):
    draw_particles(c, t, 0.3)
    total = len(ach_sorted)
    dur = 16.0
    shot = min(2, int(t / (dur / 3)))
    local = t - shot * (dur / 3)
    page = ach_sorted[shot*15:(shot+1)*15]
    # 标题
    c.text((120, 92), '45 个成就', 52, rgba(WHITE, 235), True, 'la', 2)
    labels = ['普通成就 ①', '普通成就 ②', '稀有 10  ·  传说 5']
    c.text((122, 158), labels[shot] + '　·　ACHIEVEMENTS', 18, rgba(PINK, 210), True, 'la', 4)
    # 进度
    revealed = shot * 15 + sum(1 for i in range(15) if local >= 0.35 + i * 0.14)
    revealed = min(revealed, total)
    c.text((1800, 96), f'{revealed} / {total}', 44, rgba(PINK, 235), True, 'ra')
    c.d.rounded_rectangle((120, 200, 1800, 210), radius=5, fill=rgba((255,255,255), 22))
    if revealed > 0:
        c.d.rounded_rectangle((120, 200, 120 + 1680 * revealed / total, 210), radius=5, fill=rgba(PINK, 220))
    # 卡片
    bw, bh, gap = 330, 112, 22
    x0 = (W - (5*bw + 4*gap)) / 2
    y0 = 270
    for i in range(15):
        col = i % 5; row = i // 5
        x = x0 + col * (bw + gap)
        y = y0 + row * (bh + 30)
        c.d.rounded_rectangle((x, y, x + bw, y + bh), radius=14,
                              fill=(255, 255, 255, 5), outline=(255, 255, 255, 24), width=1)
    for i, a in enumerate(page):
        p = ease(seg(local, 0.35 + i*0.14, 0.57 + i*0.14))
        if p <= 0: continue
        col = i % 5; row = i // 5
        x = x0 + col * (bw + gap)
        y = y0 + row * (bh + 30) + (1-p)*20
        tc = TIER_COL[a['tier']]
        c.card((x, y, x + bw, y + bh), fill=rgba((255,255,255), int(10*p)),
               outline=rgba(tc, int(150*p)), radius=14, width=2)
        c.d.rounded_rectangle((x, y, x + 6, y + bh), radius=3, fill=rgba(tc, 230*p))
        c.text((x + 26, y + 24), a['name'], 26, rgba(WHITE, 245*p), True)
        c.text((x + 26, y + 70), f"{TIER_CN[a['tier']]}成就 · 已解锁", 15, rgba(tc, 210*p), False)
    # 页脚提示
    c.text((W/2, 1010), '从初出茅庐，到流芳百世', 18, rgba(GRAY, 150), False, 'ma', 3)
    return c.compose()

# ================= 结尾 =================
def scene_ending(c, t):
    draw_particles(c, t, 0.8)
    al = a_in(t, 0.3, 1.0)
    c.text((W/2, 360), '名垂青史', 120, rgba(WHITE, al), True, 'ma', 12)
    lw = ease(seg(t, 1.0, 1.9)) * 420
    if lw > 1:
        c.d.line([(W/2-lw/2, 540), (W/2+lw/2, 540)], fill=rgba(PINK2, 220), width=3)
    al2 = a_in(t, 1.4, 0.9)
    c.text((W/2, 600), '从 1970 到 2030，写下属于你的动画史', 34, rgba((235,215,225), al2), False, 'ma', 3)
    al3 = a_in(t, 2.2, 0.9)
    c.text((W/2, 800), '40 种类型　·　603 部作品　·　45 个成就　·　10 项大奖', 24, rgba(GRAY, al3), False, 'ma', 3)
    al4 = a_in(t, 2.8, 0.9)
    c.text((W/2, 900), 'ANIME PRODUCTION SIMULATOR   ·   v1.0.12', 18, rgba(PINK, al4), True, 'ma', 5)
    return c.compose()

SCENE_LIST = [
    (0.0, 6.0, scene_title),
    (6.0, 15.0, scene_timeline),
    (15.0, 24.0, scene_company),
    (24.0, 36.0, scene_production),
    (36.0, 46.0, scene_world),
    (46.0, 56.0, scene_awards),
    (56.0, 72.0, scene_achievements),
    (72.0, 80.0, scene_ending),
]
TOTAL = SCENE_LIST[-1][1]

def render(t):
    for (a, b, fn) in SCENE_LIST:
        if a <= t < b:
            c = C(BASE)
            img = fn(c, t - a)
            local = t - a
            dur = b - a
            fade = 0.45
            al = 1.0
            if local < fade: al = local / fade
            elif local > dur - fade: al = (dur - local) / fade
            al = clamp01(al)
            if al < 0.999:
                black = Image.new('RGBA', (W, H), (10, 6, 9, 255))
                img = Image.blend(black, img, al)
            return img.convert('RGB')
    return Image.new('RGB', (W, H), (10, 6, 9))

if __name__ == '__main__':
    if '--preview' in sys.argv:
        os.makedirs('/tmp/promo_preview', exist_ok=True)
        for t in [2.6, 11, 20, 30, 41, 51, 60, 68, 76]:
            img = render(t)
            img.save(f'/tmp/promo_preview/frame_{t:05.1f}.png')
            print('saved', t)
    else:
        out = sys.argv[1] if len(sys.argv) > 1 else '/root/workspace/promo/日本番剧制作-宣传片01.mp4'
        os.makedirs(os.path.dirname(out), exist_ok=True)
        total = int(TOTAL * FPS)
        proc = subprocess.Popen(['ffmpeg', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                                 '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                                 '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
                                 '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
                                stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for i in range(total):
            t = i / FPS
            img = render(t)
            proc.stdin.write(img.tobytes())
            if i % 300 == 0:
                print(f'{i}/{total}', flush=True)
        proc.stdin.close()
        proc.wait()
        print('done', out)
