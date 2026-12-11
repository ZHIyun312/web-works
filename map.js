/* ============================================================
   中国历史 · 交互地图数据与逻辑
   依赖：china-geo.js（省界，本地内嵌）
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 区域划分（用于归属描述） ---------- */
  var AREA_OF = {
    '北京': '华北', '天津': '华北', '河北': '华北', '山西': '华北', '内蒙古': '塞北',
    '辽宁': '东北', '吉林': '东北', '黑龙江': '东北',
    '上海': '华东', '江苏': '华东', '浙江': '华东', '安徽': '华东', '福建': '华东',
    '江西': '华东', '山东': '华东',
    '河南': '中原', '陕西': '关中',
    '湖北': '荆楚', '湖南': '荆楚',
    '广东': '华南', '广西': '华南', '海南': '华南', '香港': '华南', '澳门': '华南', '台湾': '台湾',
    '重庆': '西南', '四川': '西南', '贵州': '西南', '云南': '西南',
    '甘肃': '陇右', '宁夏': '朔方', '青海': '河湟', '新疆': '西域', '西藏': '青藏'
  };

  /* ---------- 13 个时期 ---------- */
  var DYNASTIES = [
    {
      id: 'xia', name: '夏', range: '约前 2070 — 前 1600 年',
      color: '#8a9a6a', ink: '#efe9d8',
      capital: { name: '阳城（今河南登封一带）', prov: '河南' },
      note: '夏的绝对年代与都邑仍有争议，二里头遗址常被视为夏代晚期文化。',
      areas: {
        '中原': '夏后氏中心区（豫西、晋南）', '关中': '有扈氏等部族', '华北': '各部族杂居',
        '东北': '不在夏的直接控制内', '华东': '东夷诸部', '荆楚': '三苗等部族',
        '华南': '百越诸部', '西南': '巴蜀先民', '陇右': '西羌诸部', '朔方': '游牧部族',
        '河湟': '羌人活动区', '西域': '未纳入', '青藏': '未纳入', '台湾': '未纳入', '塞北': '游牧部族'
      },
      notes: {
        '河南': '二里头遗址（约前 1750—前 1530 年）常被视为夏代晚期都邑。',
        '山西': '晋南陶寺遗址早于夏，常被讨论为「尧都」候选。',
        '山东': '东夷集团活动区，夏与东夷反复和战。'
      },
      span: {'中原': 1, '关中': 2, '华北': 2, '华东': 2, '荆楚': 2},
      events: [['约前 2070', '禹建立夏（传统纪年，学界有争议）'], ['约前 1600', '商汤灭夏']],
      chapter: 'xianqin.html#ch3'
    },
    {
      id: 'shang', name: '商', range: '约前 1600 — 前 1046 年',
      color: '#9a7a52', ink: '#efe9d8',
      capital: { name: '殷（今河南安阳）', prov: '河南' },
      note: '商代晚期都城殷墟出土甲骨文，是汉字最早的成熟形态之一。',
      areas: {
        '中原': '王畿与商都', '关中': '周人崛起于岐山一带', '华北': '商属方国',
        '东北': '孤竹等方国', '华东': '东夷方国', '荆楚': '南方方国',
        '华南': '百越', '西南': '巴蜀', '陇右': '羌方', '朔方': '土方、鬼方',
        '河湟': '羌人', '西域': '未纳入', '青藏': '未纳入', '台湾': '未纳入', '塞北': '鬼方等'
      },
      notes: {
        '河南': '殷墟（今安阳）是商代晚期都城，甲骨文与青铜器的主要出土地。',
        '陕西': '周人活动于岐山、周原一带，受商册封。',
        '山东': '商末对东夷大规模用兵，国力消耗。'
      },
      span: {'中原': 1, '华北': 1, '华东': 2, '关中': 2, '荆楚': 2, '东北': 2},
      events: [['约前 1300', '盘庚迁殷'], ['前 1046', '牧野之战，商亡']],
      chapter: 'xianqin.html#ch3'
    },
    {
      id: 'westernzhou', name: '西周', range: '前 1046 — 前 771 年',
      color: '#9c8458', ink: '#efe9d8',
      capital: { name: '镐京（今陕西西安）', prov: '陕西' },
      note: '西周行分封制与宗法制，青铜器铭文是研究当时制度的核心材料。',
      areas: {
        '中原': '成周洛邑与王畿', '关中': '宗周镐京', '华北': '燕、晋等封国',
        '东北': '燕国北境', '华东': '齐、鲁、宋等封国', '荆楚': '楚、随等国',
        '华南': '百越', '西南': '巴蜀', '陇右': '秦人西陲', '朔方': '猃狁',
        '河湟': '羌人', '西域': '未纳入', '青藏': '未纳入', '台湾': '未纳入', '塞北': '猃狁、犬戎'
      },
      notes: {
        '陕西': '镐京为西周都城，周原出土大量青铜器窖藏。',
        '河南': '成周洛邑（今洛阳）是东都。',
        '山东': '齐国（临淄）、鲁国（曲阜）在此分封。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 2, '荆楚': 2, '陇右': 2},
      events: [['前 1046', '武王伐纣，西周建立'], ['前 771', '犬戎攻破镐京，西周结束']],
      chapter: 'xianqin.html#ch4'
    },
    {
      id: 'chunqiu', name: '春秋战国', range: '前 770 — 前 221 年',
      color: '#a07a4c', ink: '#efe9d8',
      capital: { name: '洛邑（东周王城，今河南洛阳）', prov: '河南' },
      note: '春秋五霸、战国七雄，百家争鸣；前 221 年秦统一。',
      areas: {
        '中原': '周王室与韩、魏、赵交界', '关中': '秦国', '华北': '燕、赵、中山',
        '东北': '燕国北境', '华东': '齐、鲁、吴、越', '荆楚': '楚国',
        '华南': '百越', '西南': '巴、蜀', '陇右': '秦人西陲', '朔方': '匈奴',
        '河湟': '羌人', '西域': '未纳入', '青藏': '未纳入', '台湾': '未纳入', '塞北': '匈奴'
      },
      notes: {
        '山东': '齐都临淄、鲁都曲阜；孔子（前 551—前 479）生于鲁国。',
        '湖北': '楚国郢都（今荆州）一带。',
        '陕西': '秦以关中为基，商鞅变法（前 356 年起）。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '西南': 2, '华南': 2, '陇右': 2},
      events: [['前 770', '平王东迁，东周开始'], ['前 356', '商鞅变法'], ['前 221', '秦灭六国']],
      chapter: 'xianqin.html#ch5'
    },
    {
      id: 'qin', name: '秦', range: '前 221 — 前 207 年',
      color: '#a0603a', ink: '#f2ece0',
      capital: { name: '咸阳（今陕西咸阳）', prov: '陕西' },
      note: '秦统一后推行郡县制，统一文字、度量衡与货币。',
      areas: {
        '中原': '三川郡、颍川郡', '关中': '内史（京师）', '华北': '邯郸郡、巨鹿郡',
        '东北': '辽东郡', '华东': '薛郡、琅琊郡、会稽郡', '荆楚': '南郡、长沙郡',
        '华南': '南海郡、桂林郡、象郡', '西南': '蜀郡、巴郡', '陇右': '陇西郡',
        '朔方': '九原郡（部分）', '河湟': '未设郡', '西域': '未纳入', '青藏': '未纳入',
        '台湾': '未纳入', '塞北': '九原郡北界'
      },
      notes: {
        '陕西': '咸阳为秦都；秦始皇陵与兵马俑在今西安临潼。',
        '河南': '三川郡治洛阳，颍川郡治阳翟。',
        '广东': '秦置南海郡，赵佗后建南越国。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '东北': 1, '塞北': 2, '朔方': 2},
      events: [['前 221', '统一六国，废分封、行郡县'], ['前 213', '焚书'], ['前 210', '秦始皇死，陈胜吴广起义（前 209）']],
      chapter: 'diguo.html#ch1'
    },
    {
      id: 'han', name: '汉', range: '前 202 — 220 年',
      color: '#a8763e', ink: '#f2ece0',
      capital: { name: '长安（西汉）· 洛阳（东汉）', prov: '陕西' },
      note: '汉承秦制，武帝时张骞通西域，丝绸之路开通；东汉蔡伦改进造纸术。',
      areas: {
        '中原': '司隶·河南尹', '关中': '司隶·京兆尹', '华北': '冀州、幽州',
        '东北': '辽东郡、玄菟郡', '华东': '青州、徐州、扬州', '荆楚': '荆州',
        '华南': '交州（含今越南北部）', '西南': '益州', '陇右': '凉州',
        '朔方': '朔方郡、五原郡', '河湟': '金城郡', '西域': '西域都护府（前 60 年起）',
        '青藏': '未纳入', '台湾': '未纳入', '塞北': '匈奴、鲜卑'
      },
      notes: {
        '陕西': '西汉都长安；东汉迁都洛阳。',
        '河南': '东汉都城洛阳；张衡、蔡伦在此活动。',
        '新疆': '前 60 年设西域都护府，西域正式纳入中央管辖。',
        '甘肃': '河西四郡（武威、张掖、酒泉、敦煌）设于武帝时。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '朔方': 1, '河湟': 2, '西域': 2, '东北': 2},
      events: [['前 138', '张骞首次出使西域'], ['前 60', '设西域都护府'], ['105', '蔡伦改进造纸术']],
      chapter: 'diguo.html#ch1'
    },
    {
      id: 'weijin', name: '魏晋南北朝', range: '220 — 589 年',
      color: '#7a7a8a', ink: '#eee9e0',
      capital: { name: '洛阳 · 建康（今南京）', prov: '河南' },
      note: '三国鼎立、五胡入华、南北对峙；民族大融合与佛教传播。',
      areas: {
        '中原': '魏·司州', '关中': '魏·雍州', '华北': '魏、后赵、前燕等',
        '东北': '慕容燕、高句丽', '华东': '吴、东晋、宋齐梁陈', '荆楚': '荆州',
        '华南': '交州、广州', '西南': '蜀汉、成汉', '陇右': '凉州诸国',
        '朔方': '北魏六镇', '河湟': '吐谷浑', '西域': '高昌、龟兹等', '青藏': '吐谷浑、吐蕃未兴',
        '台湾': '未纳入', '塞北': '柔然、北魏'
      },
      notes: {
        '江苏': '东晋与南朝宋齐梁陈均都建康（今南京）。',
        '河南': '曹魏、西晋、北魏先后都洛阳。',
        '山西': '北魏初都平城（今大同），云冈石窟开凿于 5 世纪。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '朔方': 1, '河湟': 2, '西域': 2, '东北': 2, '塞北': 2},
      events: [['220', '曹丕代汉，三国开始'], ['316', '西晋灭亡，衣冠南渡'], ['494', '北魏孝文帝迁都洛阳']],
      chapter: 'diguo.html#ch2'
    },
    {
      id: 'suitang', name: '隋唐', range: '581 — 907 年',
      color: '#b8873c', ink: '#f4eee2',
      capital: { name: '长安（今西安）', prov: '陕西' },
      note: '隋统一南北、开凿大运河；唐贞观之治、开元盛世，长安为国际都会。',
      areas: {
        '中原': '河南道', '关中': '京畿道', '华北': '河北道、河东道',
        '东北': '安东都护府（部分）', '华东': '河南道东部、江南东道', '荆楚': '山南东道、江南西道',
        '华南': '岭南道', '西南': '剑南道、黔中道', '陇右': '陇右道',
        '朔方': '关内道北部', '河湟': '鄯州、廓州', '西域': '安西都护府、北庭都护府',
        '青藏': '吐蕃', '台湾': '未纳入', '塞北': '突厥、回鹘'
      },
      notes: {
        '陕西': '隋唐均都长安；大明宫、大雁塔在此。',
        '河南': '洛阳为东都，武则天时称神都。',
        '江苏': '扬州是运河枢纽与对外贸易港口。',
        '新疆': '唐设安西都护府（640 年起），一度控制西域。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '朔方': 1, '河湟': 2, '西域': 2, '东北': 2, '塞北': 2},
      events: [['589', '隋灭陈，南北统一'], ['605', '开凿大运河'], ['755', '安史之乱爆发']],
      chapter: 'diguo.html#ch3'
    },
    {
      id: 'songyuan', name: '宋辽金元', range: '960 — 1368 年',
      color: '#6f8a9a', ink: '#eef0f2',
      capital: { name: '开封（北宋）· 临安（南宋）· 大都（元）', prov: '河南' },
      note: '宋与辽、西夏、金并立；活字印刷、指南针、火药广泛应用；元行省制。',
      areas: {
        '中原': '北宋·京畿路', '关中': '宋·永兴军路', '华北': '辽·南京道、金·中都路',
        '东北': '辽、金故地', '华东': '宋·两浙路、江南东路', '荆楚': '宋·荆湖北路',
        '华南': '宋·广南东路、广西西路', '西南': '宋·成都府路、大理国', '陇右': '宋·秦凤路、西夏',
        '朔方': '西夏', '河湟': '宋·熙河路', '西域': '西辽、察合台汗国',
        '青藏': '吐蕃诸部', '台湾': '未纳入', '塞北': '辽、金、蒙古'
      },
      notes: {
        '河南': '北宋都城开封（东京汴梁）。',
        '浙江': '南宋都城临安（今杭州）；活字印刷术（毕昇，约 1040 年代）。',
        '北京': '金中都、元大都均在此，元设中书省。',
        '西藏': '元设宣政院，西藏纳入中央行政管辖。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 2, '朔方': 2, '河湟': 2, '西域': 2, '东北': 1, '塞北': 1, '青藏': 1},
      events: [['960', '北宋建立'], ['1127', '靖康之变，南宋建立'], ['1271', '忽必烈建元'], ['1279', '元灭南宋']],
      chapter: 'diguo.html#ch4'
    },
    {
      id: 'ming', name: '明', range: '1368 — 1644 年',
      color: '#8a6a8a', ink: '#f2eef2',
      capital: { name: '南京 → 北京', prov: '江苏' },
      note: '明初定都南京，永乐迁都北京；郑和七下西洋（1405—1433）。',
      areas: {
        '中原': '河南布政使司', '关中': '陕西布政使司', '华北': '北直隶',
        '东北': '辽东都司', '华东': '南直隶、浙江、山东', '荆楚': '湖广布政使司',
        '华南': '广东、广西布政使司', '西南': '四川、云南、贵州', '陇右': '陕西行都司',
        '朔方': '宁夏卫', '河湟': '西宁卫', '西域': '哈密卫（后废）', '青藏': '乌思藏都司',
        '台湾': '未纳入', '塞北': '蒙古诸部'
      },
      notes: {
        '江苏': '明初都城南京；郑和船队从太仓刘家港出海。',
        '北京': '永乐十九年（1421）迁都北京。',
        '福建': '月港在明中后期成为民间海外贸易中心。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '朔方': 1, '河湟': 2, '西域': 2, '东北': 2, '青藏': 2, '塞北': 2},
      events: [['1368', '朱元璋建明'], ['1405', '郑和首次下西洋'], ['1644', '李自成攻入北京，明亡']],
      chapter: 'diguo.html#ch5'
    },
    {
      id: 'qing', name: '清', range: '1644 — 1912 年',
      color: '#7a5a3a', ink: '#f2ece2',
      capital: { name: '北京', prov: '北京' },
      note: '康雍乾时期疆域奠定，晚清面临列强冲击；1912 年清帝退位。',
      areas: {
        '中原': '河南省', '关中': '陕西省', '华北': '直隶省',
        '东北': '奉天、吉林、黑龙江', '华东': '江苏、浙江、山东等省', '荆楚': '湖北、湖南',
        '华南': '广东、广西', '西南': '四川、云南、贵州', '陇右': '甘肃省',
        '朔方': '宁夏府', '河湟': '西宁府', '西域': '新疆省（1884 年建省）',
        '青藏': '驻藏大臣辖区', '台湾': '台湾府（1684 年设，1885 年建省）', '塞北': '蒙古盟旗'
      },
      notes: {
        '北京': '清代都城；紫禁城、圆明园。',
        '新疆': '乾隆平定准噶尔后设伊犁将军；1884 年建新疆省。',
        '台湾': '1684 年设台湾府，隶属福建省；1885 年建省。',
        '西藏': '设驻藏大臣，与达赖、班禅共同管理。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '朔方': 1, '河湟': 1, '西域': 1, '青藏': 1, '塞北': 1, '东北': 1, '台湾': 1},
      events: [['1662', '郑成功收复台湾'], ['1689', '《尼布楚条约》'], ['1840', '鸦片战争爆发'], ['1912', '清帝退位']],
      chapter: 'xiandai.html#ch1'
    },
    {
      id: 'minguo', name: '民国', range: '1912 — 1949 年',
      color: '#5a7a8a', ink: '#eef2f4',
      capital: { name: '南京（1927—1949）', prov: '江苏' },
      note: '北洋政府与南京国民政府先后执政；抗日战争（1931—1945）后内战。',
      areas: {
        '中原': '河南省', '关中': '陕西省', '华北': '河北、山西、绥远等省',
        '东北': '辽宁、吉林、黑龙江（1931 年后沦陷）', '华东': '江苏、浙江、山东等省', '荆楚': '湖北、湖南',
        '华南': '广东、广西、福建', '西南': '四川、云南、贵州', '陇右': '甘肃、宁夏',
        '朔方': '宁夏', '河湟': '青海', '西域': '新疆省', '青藏': '西藏地方',
        '台湾': '1895 年后被日本占据，1945 年光复', '塞北': '蒙古'
      },
      notes: {
        '江苏': '1927 年南京国民政府成立，定都南京。',
        '重庆': '1937 年国民政府迁都重庆，成为战时陪都。',
        '北京': '1912—1928 年为北洋政府首都（时称北京）。',
        '台湾': '1895 年《马关条约》割让日本，1945 年抗战胜利后光复。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '朔方': 1, '河湟': 1, '西域': 1, '青藏': 1, '塞北': 1, '东北': 1},
      events: [['1911', '辛亥革命'], ['1919', '五四运动'], ['1937', '全面抗战爆发'], ['1945', '抗战胜利']],
      chapter: 'xiandai.html#ch2'
    },
    {
      id: 'dangdai', name: '当代', range: '1949 年 — 今',
      color: '#8a9a8a', ink: '#eef2ee',
      capital: { name: '北京', prov: '北京' },
      note: '1949 年中华人民共和国成立；1978 年改革开放；今日省级行政区划。',
      areas: {
        '中原': '河南省', '关中': '陕西省', '华北': '北京、天津、河北、山西',
        '东北': '辽宁、吉林、黑龙江', '华东': '上海、江苏、浙江、安徽、福建、江西、山东',
        '荆楚': '湖北、湖南', '华南': '广东、广西、海南', '西南': '重庆、四川、贵州、云南',
        '陇右': '甘肃', '朔方': '宁夏', '河湟': '青海', '西域': '新疆',
        '青藏': '西藏', '台湾': '台湾省', '塞北': '内蒙古'
      },
      notes: {
        '北京': '中华人民共和国首都。',
        '广东': '深圳、珠海、汕头、厦门（福建）1980 年设经济特区。',
        '香港': '1997 年 7 月 1 日回归，设特别行政区。',
        '澳门': '1999 年 12 月 20 日回归，设特别行政区。',
        '上海': '1990 年浦东开发开放。'
      },
      span: {'中原': 1, '关中': 1, '华北': 1, '华东': 1, '荆楚': 1, '华南': 1, '西南': 1, '陇右': 1, '朔方': 1, '河湟': 1, '西域': 1, '青藏': 1, '塞北': 1, '东北': 1, '台湾': 1},
      events: [['1949', '中华人民共和国成立'], ['1978', '十一届三中全会，改革开放'], ['1997 / 1999', '香港、澳门回归']],
      chapter: 'xiandai.html#ch3'
    }
  ];

  function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  var state = { dynasty: 0, prov: '河南', view: 'overview' };

  var svg = document.getElementById('map-svg');
  var timeline = document.getElementById('timeline');
  var side = document.getElementById('side');
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- 绘制省界 ---------- */
  var provinceEls = {};
  CHINA_GEO.provinces.forEach(function (p) {
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'prov');
    g.setAttribute('data-name', p.name);
    p.rings.forEach(function (ring) {
      var d = 'M';
      for (var i = 0; i < ring.length; i += 2) {
        d += (i === 0 ? '' : 'L') + ring[i] + ' ' + ring[i + 1];
      }
      d += 'Z';
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      g.appendChild(path);
    });
    g.addEventListener('click', function () { selectProvince(p.name); });
    svg.appendChild(g);
    provinceEls[p.name] = g;
  });

  /* ---------- 省名标签 ---------- */
  var LABEL_SHIFT = {
    '北京': [-46, -32], '天津': [42, -12], '河北': [-2, -40],
    '上海': [34, 22], '江苏': [10, 2], '浙江': [10, 8],
    '安徽': [2, 2], '福建': [4, 8], '江西': [2, 6],
    '香港': [-2, 36], '澳门': [-42, 40], '广东': [4, 14],
    '宁夏': [-12, -6], '陕西': [4, 10], '海南': [0, 18], '台湾': [10, 2]
  };
  var labelEls = {};
  CHINA_GEO.provinces.forEach(function (p) {
    var sh = LABEL_SHIFT[p.name] || [0, 0];
    var tx = document.createElementNS(NS, 'text');
    tx.setAttribute('x', p.label[0] + sh[0]);
    tx.setAttribute('y', p.label[1] + sh[1]);
    tx.setAttribute('text-anchor', 'middle');
    tx.setAttribute('class', 'prov-label');
    tx.textContent = p.name;
    tx.addEventListener('click', function () { selectProvince(p.name); });
    svg.appendChild(tx);
    labelEls[p.name] = tx;
  });

  /* ---------- 时间轴 ---------- */
  DYNASTIES.forEach(function (d, i) {
    var b = document.createElement('button');
    b.className = 'tl-item';
    b.textContent = d.name;
    b.title = d.range;
    b.addEventListener('click', function () { setDynasty(i); });
    timeline.appendChild(b);
  });

  var AREA_ORDER = ['中原','关中','华北','华东','荆楚','华南','西南','陇右','朔方','河湟','西域','青藏','塞北','东北','台湾'];

  function spanOf(d, prov) {
    var area = AREA_OF[prov] || '中原';
    if (d.spanProv && d.spanProv[prov]) return d.spanProv[prov];
    return (d.span && d.span[area]) || 3;
  }

  function applyRange(d) {
    CHINA_GEO.provinces.forEach(function (p) {
      var g = provinceEls[p.name];
      if (!g) return;
      var lvl = spanOf(d, p.name);
      var fill = lvl === 1 ? hexA(d.color, 0.30) : lvl === 2 ? hexA(d.color, 0.13) : 'rgba(130,120,105,0.045)';
      var stroke = lvl === 1 ? hexA(d.color, 0.72) : lvl === 2 ? hexA(d.color, 0.38) : 'rgba(160,150,135,0.16)';
      g.style.setProperty('--pf', fill);
      g.style.setProperty('--ps', stroke);
      g.classList.toggle('outside', lvl === 3);
    });
  }

  function setDynasty(i) {
    state.dynasty = i;
    state.view = 'overview';
    var d = DYNASTIES[i];
    document.body.style.setProperty('--map-accent', d.color);
    document.body.setAttribute('data-dynasty', d.id);
    svg.style.setProperty('--prov-hover', hexA(d.color, 0.45));
    svg.style.setProperty('--prov-sel', hexA(d.color, 0.58));
    Array.prototype.forEach.call(timeline.children, function (b, k) {
      b.classList.toggle('on', k === i);
    });
    applyRange(d);
    var cap = provinceEls[d.capital.prov];
    if (cap) {
      var bb = cap.getBBox();
      var cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
      var marker = document.getElementById('capital-mark');
      marker.setAttribute('cx', cx);
      marker.setAttribute('cy', cy);
      marker.setAttribute('r', 5);
      marker.style.display = '';
      svg.appendChild(marker); // 提到最上层，别被标签盖住
    }
    renderSide();
  }

  function selectProvince(name) {
    state.prov = name;
    state.view = 'province';
    Object.keys(provinceEls).forEach(function (k) {
      provinceEls[k].classList.toggle('sel', k === name);
    });
    Object.keys(labelEls).forEach(function (k) {
      labelEls[k].classList.toggle('sel', k === name);
    });
    renderSide();
  }

  function renderSide() {
    if (state.view === 'province') renderProvince();
    else renderOverview();
  }

  function renderOverview() {
    var d = DYNASTIES[state.dynasty];
    var core = [], infl = [], out = [];
    AREA_ORDER.forEach(function (a) {
      var lvl = (d.span && d.span[a]) || 3;
      if (lvl === 1) core.push(a);
      else if (lvl === 2) infl.push(a);
      else out.push(a);
    });

    var html = '';
    html += '<div class="side-kicker">' + d.name + ' · ' + d.range + '</div>';
    html += '<h2>' + d.name + '</h2>';
    html += '<div class="side-capital">都城：' + d.capital.name + '</div>';
    html += '<div class="side-sub">疆域（按现代省界示意，非疆界线）</div>';
    html += '<ul class="side-range">';
    html += '<li><i class="dot core"></i><span>中央辖区：' + (core.join('、') || '—') + '</span></li>';
    html += '<li><i class="dot infl"></i><span>羁縻／间接：' + (infl.join('、') || '—') + '</span></li>';
    html += '<li><i class="dot out"></i><span>范围外：' + (out.join('、') || '—') + '</span></li>';
    html += '</ul>';
    html += '<div class="side-sub">此时大事</div><ul class="side-events">';
    d.events.forEach(function (e) {
      html += '<li><b>' + e[0] + '</b>' + e[1] + '</li>';
    });
    html += '</ul>';
    if (d.note) html += '<p class="side-tip">' + d.note + '</p>';
    html += '<p class="side-hint">点地图上任一省份，查看它在这一时期的归属、名称与大事。</p>';
    html += '<a class="side-link" href="' + d.chapter + '">去读这一时期的正文 →</a>';

    side.innerHTML = html;
  }

  function renderProvince() {
    var d = DYNASTIES[state.dynasty];
    var prov = state.prov;
    var area = AREA_OF[prov] || '中原';
    var areaName = (d.areas && d.areas[area]) || '归属待考';
    var note = (d.notes && d.notes[prov]) || '';
    var lvl = spanOf(d, prov);
    var lvlText = lvl === 1 ? '中央辖区' : (lvl === 2 ? '羁縻／间接管辖' : '不在范围内');
    var lvlCls = lvl === 1 ? 's1' : (lvl === 2 ? 's2' : 's3');

    var html = '';
    html += '<button class="side-back" id="side-back">← 返回' + d.name + '概览</button>';
    html += '<div class="side-kicker">' + d.name + ' · ' + d.range + '</div>';
    html += '<h2>' + prov + '</h2>';
    html += '<div class="side-area">' + area + '：' + areaName + '</div>';
    html += '<div class="side-status ' + lvlCls + '">' + lvlText + '</div>';
    if (note) html += '<p class="side-note">' + note + '</p>';
    html += '<div class="side-sub">此时大事</div><ul class="side-events">';
    d.events.forEach(function (e) {
      html += '<li><b>' + e[0] + '</b>' + e[1] + '</li>';
    });
    html += '</ul>';
    html += '<a class="side-link" href="' + d.chapter + '">去读这一时期的正文 →</a>';

    side.innerHTML = html;
    var back = document.getElementById('side-back');
    if (back) {
      back.addEventListener('click', function () {
        state.view = 'overview';
        renderSide();
      });
    }
  }

  var hash = (location.hash || '').replace('#', '');
  var startIdx = 0;
  for (var i = 0; i < DYNASTIES.length; i++) {
    if (DYNASTIES[i].id === hash) startIdx = i;
  }
  setDynasty(startIdx);
  state.prov = '河南';
})();