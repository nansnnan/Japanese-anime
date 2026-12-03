/* ===== 世界设定数据 ===== */

/* 电视台（1970 起） */
const TV_STATIONS = [
  { id: 'nhk',     name: 'NHK 综合',      scale: 1.5,  feeMul: 1.25, since: 1970, desc: '覆盖全国的公共频道，收视基本盘最大。' },
  { id: 'nhk-edu', name: 'NHK 教育',      scale: 0.78, feeMul: 0.85, since: 1970, desc: '面向家庭与教育，时段温和。' },
  { id: 'ntv',     name: '日本电视台',     scale: 1.3,  feeMul: 1.1,  since: 1970, desc: '老牌综合台，综艺与动画并重。' },
  { id: 'tbs',     name: 'TBS',           scale: 1.28, feeMul: 1.1,  since: 1970, desc: '叙事型作品的传统阵地。' },
  { id: 'fuji',    name: '富士电视台',     scale: 1.38, feeMul: 1.15, since: 1970, desc: '青春与潮流的代名词。' },
  { id: 'asahi',   name: '朝日电视台',     scale: 1.18, feeMul: 1.0,  since: 1970, desc: '长篇系列与国民番剧的摇篮。' },
  { id: 'tx',      name: '东京电视台',     scale: 0.86, feeMul: 0.82, since: 1970, desc: '深夜档的试验场，敢播别人不敢播的。' },
  { id: 'bs',      name: 'BS 卫星放送',    scale: 0.62, feeMul: 0.7,  since: 1984, desc: '卫星频道，覆盖小众但忠诚的观众。' },
  { id: 'cs',      name: 'CS 动画专门台',  scale: 0.5,  feeMul: 0.6,  since: 1992, desc: '24 小时循环播放动画，核心粉丝聚集。' },
];

/* 视频平台（2010 起） */
const STREAM_PLATFORMS = [
  { id: 'danmaku', name: '弹幕视频站', scale: 1.42, since: 2010, share: 0.34, desc: '弹幕文化发源地，二创传播极快。' },
  { id: 'liuying', name: '流影',       scale: 1.28, since: 2012, share: 0.24, desc: '会员制综合流媒体，画质口碑好。' },
  { id: 'animecast', name: 'AnimeCast', scale: 1.12, since: 2014, share: 0.14, desc: '海外同步播出的窗口。' },
  { id: 'box',     name: '动画盒子',    scale: 1.2,  since: 2016, share: 0.12, desc: '移动端为主，年轻观众多。' },
  { id: 'moe',     name: '萌音',        scale: 1.32, since: 2018, share: 0.09, desc: '以音乐与偶像内容见长。' },
  { id: 'tokyoplay', name: 'TokyoPlay', scale: 1.15, since: 2021, share: 0.07, desc: '老牌电视台联手打造的订阅平台。' },
];

/* 评分网站（2000 起，共 10 家） */
const REVIEW_SITES = [
  { id: 'anirank',  name: '动画排行',       bias: 0.22,  strict: 0.95 },
  { id: 'bangumi',  name: '番组评价所',     bias: 0.0,   strict: 1.0 },
  { id: 'hoshikuzu',name: '星屑评分',       bias: -0.28, strict: 1.05 },
  { id: 'late',     name: '深夜动画研究所', bias: 0.3,   strict: 1.02 },
  { id: 'otaku',    name: 'Otaku Meter',    bias: 0.12,  strict: 1.06 },
  { id: 'critic',   name: '动画批评空间',   bias: -0.45, strict: 1.08 },
  { id: 'sakura',   name: 'Sakura Score',   bias: 0.16,  strict: 0.96 },
  { id: 'animedb',  name: 'AnimeDB',        bias: 0.0,   strict: 0.98 },
  { id: 'observer', name: '二次元观察',     bias: 0.31,  strict: 1.0 },
  { id: 'mylist',   name: 'MYLIST 评分',    bias: -0.1,  strict: 1.03 },
];

/* 公司选址 */
const LOCATIONS = [
  { id: 'suginami', name: '东京·杉并',  rent: 1.3, talent: 1.3, cost: 1.15, desc: '动画公司密度最高的街区，人才与房租一样贵。' },
  { id: 'nerima',   name: '东京·练马',  rent: 1.1, talent: 1.15, cost: 1.05, desc: '老牌制作会社聚集，通勤方便。' },
  { id: 'musashino',name: '东京·武藏野', rent: 1.0, talent: 1.1, cost: 1.0,  desc: '安静的住宅区，适合专注创作。' },
  { id: 'kyoto',    name: '京都',       rent: 0.7, talent: 0.95, cost: 0.85, desc: '传统动画之城，成本低但节奏慢。' },
  { id: 'osaka',    name: '大阪',       rent: 0.75, talent: 0.88, cost: 0.9, desc: '关西的喜剧与商业土壤。' },
  { id: 'sapporo',  name: '札幌',       rent: 0.5, talent: 0.65, cost: 0.75, desc: '租金极低，但招人困难。' },
  { id: 'fukuoka',  name: '福冈',       rent: 0.55, talent: 0.72, cost: 0.8, desc: '新兴的动画外包基地。' },
];
const LOC_MAP = {}; LOCATIONS.forEach(l => LOC_MAP[l.id] = l);

/* 员工职位 */
const ROLES = {
  director:      { name: '导演',       group: 'basic', base: 320000, weight: 1.3 },
  producer:      { name: '制片人',     group: 'basic', base: 300000, weight: 1.15 },
  writer:        { name: '编剧',       group: 'basic', base: 260000, weight: 1.2 },
  storyboard:    { name: '分镜师',     group: 'basic', base: 240000, weight: 1.0 },
  art:           { name: '美术监督',   group: 'art',   base: 230000, weight: 1.0 },
  color:         { name: '色彩设计',   group: 'art',   base: 200000, weight: 0.7 },
  animator:      { name: '动画师',     group: 'art',   base: 210000, weight: 1.15 },
  cg:            { name: 'CG 设计师',  group: 'art',   base: 230000, weight: 0.9 },
  musicproducer: { name: '音乐制作人', group: 'music', base: 280000, weight: 1.0, special: 'music' },
  composer:      { name: '作曲',       group: 'music', base: 250000, weight: 0.9 },
  lyricist:      { name: '作词',       group: 'music', base: 210000, weight: 0.6 },
  arranger:      { name: '编曲',       group: 'music', base: 220000, weight: 0.6 },
  singer:        { name: '歌手',       group: 'music', base: 240000, weight: 0.8 },
  va:            { name: '声优',       group: 'va',    base: 180000, weight: 1.0, special: 'va' },
  sound:         { name: '音响监督',   group: 'other', base: 230000, weight: 0.8 },
  editor:        { name: '编辑',       group: 'other', base: 190000, weight: 0.5 },
  publicity:     { name: '宣传',       group: 'other', base: 180000, weight: 0.6 },
  manager:       { name: '制作进行',   group: 'other', base: 170000, weight: 0.5 },
};
const ROLE_GROUPS = [
  { id: 'basic',  name: '基本制作' },
  { id: 'art',    name: '美术 / CG / 动画' },
  { id: 'music',  name: '音乐制作' },
  { id: 'va',     name: '配音' },
  { id: 'other',  name: '其他工作人员' },
];

/* 姓名池 */
const SURNAMES = ['佐藤','铃木','高桥','田中','伊藤','渡边','山本','中村','小林','加藤','吉田','山田','佐々木','山口','松本','井上','木村','林','清水','山崎','森','池田','桥本','石川','前田','藤田','小川','冈田','后藤','长谷川','村上','近藤','石井','坂本','远藤','青木','藤井','西村','福田','太田','三浦','冈本','松田','中川','中野','原田','小野','竹内','金子','和田','中山','石田','上田','森田','柴田','酒井','工藤','横山','宫崎','宫本','内田','高木','安藤','谷口','大野','丸山','今井','河野','藤本','村田','武田','上野','杉山','増田','小岛','田村','平野','大塚','千叶','久保','松井','岩崎','樱井','木下','野口','松尾','菊地','野村','新井','渡部','佐野','杉本','大西','古川','浜田','市川','小松','高野','水野','吉川','山内','西田','西川','菊池','北村','五十岚','福岛','安田','中岛','平田','川口','川崎','饭田','东','本田','泽田','久保田','吉村','中西','岩田','服部','大川','松冈','樋口','早川','永井','中西','三宅','川上','大岛','野田','宫下','小池','筱原','冈崎','小山','石原','西','樱田','足立','村井','长田','荒木','小泽','土屋','中山','小森','大城'];
const GIVEN_M = ['翔太','大辉','健太','悠斗','莲','飒太','拓海','直树','修','和也','亮','诚','达也','慎一','浩司','隆','武','勇','明','彻','龙之介','光','隼人','大地','海斗','优真','奏太','阳一','圭介','裕太','淳','智也','宏','博','学','进','实','守','清','正人','信也','幸雄','喜一','千寻','一郎','二郎','三郎','健一','雄大','航','瑛太','悠人','朝阳','凛太郎','葵','凑','树','新','陆','苍','悠','响'];
const GIVEN_F = ['美咲','结衣','爱','阳菜','葵','凛','芽依','澪','紬','枫','千夏','诗织','由美','真由美','惠','香织','直子','绫','桃子','花子','百合子','幸子','智子','久美子','知世','沙耶','茜','美穗','理香','凉子','希','遥','未来','光','樱','梅','铃','琴音','澪','日向','优花','心春','萌','花音','小春','杏','美月','七海','莉子','真央','千寻','纱季','里奈','由奈','美羽','咲良','爱莉','结菜','心爱','红叶','柚','芹','樟','碧','环','灯','誉','奏','凛音','雫','芙美'];

/* 虚构漫画库（用于改编） */
const MANGA_POOL = [
  { title: '夏日尽头的水族馆', type: 'youth', pop: 1.15, cost: 9000000, episodes: 12 },
  { title: '铁与盐的王国', type: 'fantasy', pop: 1.3, cost: 14000000, episodes: 24 },
  { title: '放学后的天文台', type: 'campus', pop: 1.0, cost: 7000000, episodes: 12 },
  { title: '不会唱歌的主唱', type: 'band', pop: 1.12, cost: 8500000, episodes: 12 },
  { title: '深夜便利店物语', type: 'slice', pop: 0.95, cost: 6000000, episodes: 12 },
  { title: '第七码头', type: 'mystery', pop: 1.2, cost: 12000000, episodes: 24 },
  { title: '剑客的最后一餐', type: 'samurai', pop: 1.05, cost: 11000000, episodes: 12 },
  { title: '宇宙邮差', type: 'scifi', pop: 1.18, cost: 13000000, episodes: 24 },
  { title: '猫与旧书店', type: 'healing', pop: 0.9, cost: 5500000, episodes: 12 },
  { title: '机甲少年不会梦见海', type: 'mecha', pop: 1.25, cost: 16000000, episodes: 26 },
  { title: '妖怪公寓的租客', type: 'yokai', pop: 1.05, cost: 8000000, episodes: 12 },
  { title: '恋爱要在毕业前', type: 'romance', pop: 1.08, cost: 7500000, episodes: 12 },
  { title: '荒野的食谱', type: 'gourmet', pop: 1.0, cost: 7000000, episodes: 12 },
  { title: '魔法少女不加班', type: 'magical', pop: 1.1, cost: 9000000, episodes: 12 },
  { title: '异世界开局送拖拉机', type: 'isekai', pop: 1.35, cost: 10000000, episodes: 12 },
  { title: '拳台上的十四秒', type: 'sports', pop: 1.15, cost: 9500000, episodes: 24 },
  { title: '两个女孩的天气预报', type: 'yuri', pop: 0.88, cost: 6500000, episodes: 12 },
  { title: '帝国最后的电报', type: 'war', pop: 0.9, cost: 14000000, episodes: 12 },
  { title: '赛博和尚', type: 'cyberpunk', pop: 1.1, cost: 15000000, episodes: 12 },
  { title: '偶像的第二个名字', type: 'idol', pop: 1.22, cost: 10000000, episodes: 24 },
  { title: '彩虹尽头的杂货店', type: 'family', pop: 0.85, cost: 6000000, episodes: 12 },
  { title: '超能力者的补习班', type: 'esper', pop: 1.02, cost: 8500000, episodes: 12 },
  { title: '海边的推理社', type: 'detective', pop: 1.0, cost: 8000000, episodes: 12 },
  { title: '末日之后的早餐', type: 'apocalypse', pop: 1.12, cost: 11500000, episodes: 12 },
];

/* 公司等级 */
const COMPANY_LEVELS = [
  { lv: 1, name: '个人工作室', cap: 6,  upkeep: 400000,  quality: 0,   money: 0,         fame: 0,     desc: '几张桌子、几台赛璐珞，你和梦想。' },
  { lv: 2, name: '小型制作会社', cap: 10, upkeep: 900000,  quality: 2,   money: 60000000,  fame: 60,    desc: '有了正式办公室，能接下转包订单。' },
  { lv: 3, name: '独立动画公司', cap: 15, upkeep: 1800000, quality: 4,   money: 180000000, fame: 180,   desc: '能独立完成一整季作品。' },
  { lv: 4, name: '知名动画工作室', cap: 22, upkeep: 3600000, quality: 6,   money: 500000000, fame: 400,   desc: '名字出现在片头，观众会多看一眼。' },
  { lv: 5, name: '一线制作公司', cap: 32, upkeep: 7000000, quality: 8,   money: 1200000000,fame: 800,   desc: '电视台主动上门谈档期。' },
  { lv: 6, name: '业界中坚',     cap: 45, upkeep: 13000000,quality: 10,  money: 3000000000,fame: 1500,  desc: '一季多开，产能与口碑并重。' },
  { lv: 7, name: '动画帝国',     cap: 64, upkeep: 26000000,quality: 12,  money: 8000000000,fame: 2800,  desc: '旗下作品占据黄金档与榜单。' },
  { lv: 8, name: '传奇殿堂',     cap: 90, upkeep: 50000000,quality: 15,  money: 20000000000,fame: 5000, desc: '名字本身，就是一部作品的质量保证。' },
];

/* 时代限制 */
const RULES = {
  reviewsSince: 2000,
  streamingSince: 2010,
  minEpisodes: 1,
  maxEpisodes: 65535,
  defaultEpisodeMinutes: 23,
  defaultEpisodeSeconds: 40,
  minEpisodeSeconds: 60,
  maxEpisodeSeconds: 256 * 60,
  startYear: 1970,
  endYear: 2030,
};
