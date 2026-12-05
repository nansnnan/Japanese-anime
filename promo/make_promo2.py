# -*- coding: utf-8 -*-
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1920, 1080
FPS = 24
FONT_R = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FONT_B = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
SC = 2

DATA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'game-data.json'), encoding='utf-8'))
TYPES = DATA['types']
WORKS = sorted(DATA['works'], key=lambda w: (w['year'], w['month']))
AWARDS = DATA['awards']
ACH = DATA['achievements']
LEVELS = DATA['levels']
LOCS = DATA['locations']
ROLES = DATA['roles']
GROUPS = {g['id']: g['name'] for g in DATA['groups']}
STATIONS = DATA['stations']
PLATFORMS = DATA['platforms']
SITES = DATA['sites']
MANGA = DATA['manga']
TYPE_NAME = {t['id']: t['name'] for t in TYPES}

PINK = (255, 143, 184); PINK_D = (219, 77, 136)
WHITE = (255, 255, 255); GRAY = (176, 158, 168)
GOLD = (232, 161, 60); BLUE = (124, 158, 232)
BG_T = (24, 16, 22); BG_B = (46, 27, 38)

FC = {}
def F(size, bold=True):
    k = (size, bold)
    if k not in FC:
        FC[k] = ImageFont.truetype(FONT_B if bold else FONT_R, size, index=SC)
    return FC[k]
def clamp01(x): return 0.0 if x < 0 else 1.0 if x > 1 else x
def ease(t): return 1 - (1 - clamp01(t)) ** 3
def seg(t, a, b): return clamp01((t - a) / (b - a)) if b > a else (1.0 if t >= b else 0.0)
def rgba(c, a=255): return (c[0], c[1], c[2], int(max(0, min(255, a))))

class C:
    def __init__(self, base):
        self.img = base.copy()
        self.layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.layer)
    def text(self, xy, s, size, color, bold=True, anchor='la'):
        self.d.text(xy, s, font=F(size, bold), fill=color, anchor=anchor)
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
    gd.ellipse([-420, -520, 1000, 760], fill=(130, 32, 78, 85))
    gd.ellipse([W-760, H-560, W+380, H+420], fill=(96, 34, 88, 65))
    glow = glow.filter(ImageFilter.GaussianBlur(170))
    return Image.alpha_composite(img, glow)

BASE = make_bg()
import random
random.seed(11)
PARTICLES = [(random.uniform(0,W), random.uniform(0,H), random.uniform(1.2,3.6), random.uniform(5,18), random.uniform(0.4,1.0)) for _ in range(55)]
def draw_particles(c, t, alpha=1.0):
    for x,y,r,sp,ph in PARTICLES:
        yy=(y - t*sp) % (H+60) - 30
        xx=x + math.sin(t*0.6+ph*6)*12
        c.d.ellipse((xx-r, yy-r, xx+r, yy+r), fill=rgba((255,190,216), 22*alpha))

ROW_W, ROW_H = 1660, 48
ROW_CACHE = {}
def row_image(chapter, idx, highlight, cells, size=21):
    key = (chapter, idx, highlight)
    if key in ROW_CACHE: return ROW_CACHE[key]
    im = Image.new('RGBA', (ROW_W, ROW_H), (0,0,0,0))
    d = ImageDraw.Draw(im)
    if highlight:
        d.rounded_rectangle((0,0,ROW_W,ROW_H), radius=10, fill=(255,143,184,52), outline=(255,143,184,95), width=1)
        d.rounded_rectangle((0,10,6,ROW_H-10), radius=3, fill=(255,143,184,220))
    x = 18
    for text, w, align, color, bold in cells:
        text = str(text)
        f = F(size + (1 if bold else 0), bold)
        if align == 'r': d.text((x+w-10, ROW_H/2), text, font=f, fill=color, anchor='rm')
        elif align == 'c': d.text((x+w/2, ROW_H/2), text, font=f, fill=color, anchor='mm')
        else: d.text((x, ROW_H/2), text, font=f, fill=color, anchor='lm')
        x += w
    ROW_CACHE[key] = im
    if len(ROW_CACHE) > 100:
        for k in list(ROW_CACHE)[:30]: ROW_CACHE.pop(k, None)
    return im

def scene_list(c, t, chapter, title, subtitle, items, speed, cells_fn, info_fn=None):
    n = len(items)
    idx = min(n-1, max(0, int(t * speed)))
    start = max(0, min(idx - 7, max(0, n - 15)))
    # 标题
    c.text((120, 96), title, 46, rgba(WHITE, 240), True)
    c.text((122, 158), subtitle, 17, rgba(PINK, 200), True)
    c.text((1800, 104), f'{idx+1} / {n}', 30, rgba(PINK, 220), True, 'ra')
    if info_fn:
        info_fn(c, items[idx])
    y0 = 262
    for k in range(15):
        i = start + k
        if i >= n: break
        hl = (i == idx)
        img = row_image(chapter, i, hl, cells_fn(items[i]))
        c.layer.paste(img, (120, y0 + k * ROW_H), img)
    # 进度
    c.d.rounded_rectangle((120, 1012, 1800, 1018), radius=3, fill=(255,255,255,20))
    if n > 0:
        pw = 1680 * (idx+1) / n
        c.d.rounded_rectangle((120, 1012, 120+pw, 1018), radius=3, fill=rgba(PINK, 210))
    return c.compose()

# 结尾/标题
def scene_title(c, t):
    draw_particles(c, t, 1.0)
    al = ease(seg(t, 0.2, 1.2))
    c.text((W/2, 300), 'ANIME PRODUCTION SIMULATOR', 22, rgba(PINK, al*255), True, 'ma')
    c.text((W/2, 380), '游戏数据详解', 120, rgba(WHITE, al*255), True, 'ma')
    lw = ease(seg(t, 1.2, 2.2)) * 560
    if lw > 1:
        c.d.line([(W/2-lw/2, 560), (W/2+lw/2, 560)], fill=rgba(PINK_D, 220), width=3)
    c.text((W/2, 600), 'PROMO FILM 02   ·   DATA EDITION', 26, rgba(GRAY, ease(seg(t,1.6,2.4))*255), False, 'ma')
    stats = [('40','类型'),('603','作品'),('10','奖项'),('45','成就'),('8','公司等级')]
    x = 520
    for i,(num,label) in enumerate(stats):
        a = ease(seg(t, 2.0+i*0.12, 2.7+i*0.12))
        if a <= 0: continue
        c.text((x + i*190, 760), num, 54, rgba(PINK, a*255), True, 'ma')
        c.text((x + i*190, 830), label, 18, rgba(GRAY, a*255), False, 'ma')
    return c.compose()

def scene_types(c, t):
    def info(cc, item):
        pass
    rows = lambda it: [
        (it['name'], 220, 'l', WHITE, True),
        (it['desc'][:34] + ('…' if len(it['desc'])>34 else ''), 1180, 'l', GRAY, False),
        (f"成本 ×{it['cost']:.2f}", 220, 'r', PINK, False),
    ]
    return scene_list(c, t, 'types', '番剧类型', 'TYPES   ·   40', TYPES, 4.0, rows)

def scene_works(c, t):
    def info(cc, item):
        decade = (item['year']//10)*10
        cc.text((1500, 158), f"{decade} — {decade+9}" if decade < 2030 else '2030', 26, rgba(PINK, 200), True, 'ra')
    rows = lambda it: [
        (str(it['year']), 100, 'l', PINK, True),
        (f"{it['month']} 月", 90, 'l', GRAY, False),
        (it['title'][:26] + ('…' if len(it['title'])>26 else ''), 780, 'l', WHITE, True),
        (TYPE_NAME.get(it['type'], it['type']), 240, 'l', (200,180,190), False),
        (str(it['quality']), 110, 'r', PINK, True),
    ]
    return scene_list(c, t, 'works', '番剧作品库', 'WORKS   ·   1970 — 2030', WORKS, 7.2, rows, info)

def scene_awards(c, t):
    rows = lambda it: [
        (it['name'], 260, 'l', GOLD, True),
        (it['desc'], 820, 'l', GRAY, False),
        (f"×{it['mult']}", 120, 'r', WHITE, False),
        (f"+{it['fameWin']}", 150, 'r', PINK, False),
    ]
    return scene_list(c, t, 'awards', '年度动画大赏', 'AWARDS   ·   SINCE 2001', AWARDS, 2.2, rows)

def scene_ach(c, t):
    tier_cn = {'common':'普通','rare':'稀有','legend':'传说'}
    tier_col = {'common':PINK,'rare':BLUE,'legend':GOLD}
    rows = lambda it: [
        (tier_cn[it['tier']], 90, 'l', tier_col[it['tier']], True),
        (it['name'], 240, 'l', WHITE, True),
        (it['desc'][:40] + ('…' if len(it['desc'])>40 else ''), 1180, 'l', GRAY, False),
        ({'common':10,'rare':30,'legend':100}[it['tier']], 100, 'r', tier_col[it['tier']], False),
    ]
    return scene_list(c, t, 'ach', '成就', 'ACHIEVEMENTS   ·   45', ACH, 2.8, rows)

def scene_levels(c, t):
    rows = lambda it: [
        (f"Lv.{it['lv']}", 90, 'l', PINK, True),
        (it['name'], 280, 'l', WHITE, True),
        (f"{it['cap']} 人", 140, 'r', GRAY, False),
        (f"+{it['quality']}", 120, 'r', PINK, False),
        (it['desc'][:34] + ('…' if len(it['desc'])>34 else ''), 900, 'l', GRAY, False),
    ]
    return scene_list(c, t, 'levels', '公司等级', 'COMPANY LEVELS   ·   8', LEVELS, 2.2, rows)

def scene_locs(c, t):
    rows = lambda it: [
        (it['name'], 260, 'l', WHITE, True),
        (f"房租 ×{it['rent']}", 180, 'r', GRAY, False),
        (f"人才 ×{it['talent']}", 180, 'r', GRAY, False),
        (it['desc'][:40] + ('…' if len(it['desc'])>40 else ''), 900, 'l', GRAY, False),
    ]
    return scene_list(c, t, 'locs', '公司选址', 'LOCATIONS   ·   7', LOCS, 2.2, rows)

def scene_roles(c, t):
    rows = lambda it: [
        (it['name'], 260, 'l', WHITE, True),
        (GROUPS.get(it['group'], it['group']), 320, 'l', GRAY, False),
        (f"{int(it['base']):,} 日元", 240, 'r', PINK, False),
    ]
    return scene_list(c, t, 'roles', '员工职位', 'STAFF ROLES   ·   18', ROLES, 2.4, rows)

def scene_stations(c, t):
    rows = lambda it: [
        (it['name'], 320, 'l', WHITE, True),
        (f"规模 {it['scale']:.2f}", 180, 'r', GRAY, False),
        (f"展费 ×{it['feeMul']}", 180, 'r', PINK, False),
        (f"{it['since']} 年", 140, 'r', GRAY, False),
        (it['desc'][:38] + ('…' if len(it['desc'])>38 else ''), 720, 'l', GRAY, False),
    ]
    return scene_list(c, t, 'stations', '电视台', 'TV STATIONS   ·   9', STATIONS, 2.3, rows)

def scene_platforms(c, t):
    rows = lambda it: [
        (it['name'], 320, 'l', WHITE, True),
        (f"份额 {it['share']*100:.0f}%", 180, 'r', GRAY, False),
        (f"规模 {it['scale']:.2f}", 180, 'r', PINK, False),
        (f"{it['since']} 年", 140, 'r', GRAY, False),
        (it['desc'][:38] + ('…' if len(it['desc'])>38 else ''), 720, 'l', GRAY, False),
    ]
    return scene_list(c, t, 'platforms', '视频平台', 'STREAMING   ·   6', PLATFORMS, 2.3, rows)

def scene_sites(c, t):
    def bias(b):
        return '偏宽容' if b > 0.1 else '偏严格' if b < -0.1 else '中立'
    rows = lambda it: [
        (it['name'], 420, 'l', WHITE, True),
        (bias(it['bias']), 320, 'l', GRAY, False),
        (f"权重 {it['strict']:.2f}", 240, 'r', PINK, False),
    ]
    return scene_list(c, t, 'sites', '评分网站', 'REVIEW SITES   ·   10', SITES, 2.4, rows)

def scene_manga(c, t):
    rows = lambda it: [
        (it['title'], 520, 'l', WHITE, True),
        (TYPE_NAME.get(it['type'], it['type']), 280, 'l', GRAY, False),
        (f"人气 {it['pop']:.2f}", 180, 'r', PINK, False),
        (f"{it['episodes']} 话", 120, 'r', GRAY, False),
    ]
    return scene_list(c, t, 'manga', '漫画库', 'MANGA   ·   24', MANGA, 2.5, rows)

def scene_ending(c, t):
    draw_particles(c, t, 0.8)
    al = ease(seg(t, 0.2, 1.2))
    c.text((W/2, 400), '数据，即是世界', 96, rgba(WHITE, al*255), True, 'ma')
    c.text((W/2, 560), '40 类型 · 603 作品 · 45 成就 · 10 奖项 · 8 级公司', 26, rgba(GRAY, ease(seg(t,1.0,1.9))*255), False, 'ma')
    c.text((W/2, 720), '日本番剧制作   ·   PROMO FILM 02', 20, rgba(PINK, ease(seg(t,1.5,2.3))*255), True, 'ma')
    return c.compose()

SCENE_DEFS = [
    (5.0, scene_title, 'title'),
    (12.0, scene_types, 'types'),
    (85.0, scene_works, 'works'),
    (8.0, scene_awards, 'awards'),
    (18.0, scene_ach, 'ach'),
    (7.0, scene_levels, 'levels'),
    (6.0, scene_locs, 'locs'),
    (11.0, scene_roles, 'roles'),
    (7.0, scene_stations, 'stations'),
    (6.0, scene_platforms, 'platforms'),
    (7.0, scene_sites, 'sites'),
    (12.0, scene_manga, 'manga'),
    (6.0, scene_ending, 'ending'),
]
SCENES = []
_acc = 0.0
for dur, fn, name in SCENE_DEFS:
    SCENES.append((_acc, _acc + dur, fn))
    _acc += dur
TOTAL = _acc

def render(t):
    for a, b, fn in SCENES:
        if a <= t < b:
            c = C(BASE)
            img = fn(c, t - a)
            local = t - a; dur = b - a
            fade = 0.35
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
        os.makedirs('/tmp/promo2_preview', exist_ok=True)
        marks = [2.5, 10, 30, 60, 92, 105, 125, 145, 160, 175, 186]
        for t in marks:
            render(t).save(f'/tmp/promo2_preview/f{t:06.1f}.png')
            print('saved', t)
    else:
        out = sys.argv[1] if len(sys.argv) > 1 else '/root/workspace/promo/日本番剧制作-宣传片02-数据详解.mp4'
        os.makedirs(os.path.dirname(out), exist_ok=True)
        total = int(TOTAL * FPS)
        print('total seconds', TOTAL, 'frames', total, flush=True)
        proc = subprocess.Popen(['ffmpeg','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}',
                                 '-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','20',
                                 '-pix_fmt','yuv420p','-movflags','+faststart',out],
                                stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for i in range(total):
            proc.stdin.write(render(i/FPS).tobytes())
            if i % 500 == 0: print(i, '/', total, flush=True)
        proc.stdin.close(); proc.wait()
        print('done', out)
