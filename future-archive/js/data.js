/* ============================================================
 * data.js —— 全部内容都在这里，改内容不用碰 HTML
 *
 * FADING：正在消失的职业（12 条）
 * BORN  ：刚刚诞生的职业（12 条）
 * OBJECTS：留下来的物（8 件，策展词为「2050 年博物馆」视角）
 *
 * 说明：条目为基于公开职业信息的定性推演，不含统计结论。
 * ============================================================ */

/* ---------------- 正在消失的 12 个职业 ---------------- */
const FADING = [
  {
    id: 'toll-collector',
    name: '高速收费员',
    industry: '交通',
    mark: '预计 2030 年前后基本消失',
    what: '坐在收费站窗口里，收现金、递卡、找零、抬杆。一辆车平均 40 秒。',
    why: '2020 年全国取消省界收费站，ETC 门架取代人工通道。部分省份人工车道占比已不足 10%。',
    goesTo: 'etc-maintainer',
    goesToName: 'ETC 门架运维员',
    objectId: 'paper-card'
  },
  {
    id: 'nucleic-sampler',
    name: '核酸采样员',
    industry: '公共卫生',
    mark: '2023 年初起全场景撤除',
    what: '穿防护服坐在采样点，隔窗用棉签探入咽部取样，一天几百到上千人。',
    why: '大流行结束后，采样网络整体撤除。不是因为技术落后，是因为不再需要。',
    goesTo: 'health-manager',
    goesToName: '社区健康管理师',
    objectId: 'nucleic-booth'
  },
  {
    id: 'bus-conductor',
    name: '公交售票员',
    industry: '交通',
    mark: '一线城市 2010 年代中期绝迹',
    what: '在车厢里来回走动，收钱、撕票、找零、报站。',
    why: '交通卡与扫码支付普及。一个售票员一天要完成 800 次收钱找零的动作，被一次刷卡替代。',
    goesTo: 'bus-dispatcher',
    goesToName: '公交智能调度员',
    objectId: 'ticket-clip'
  },
  {
    id: 'bank-teller',
    name: '银行柜台柜员',
    industry: '金融',
    mark: '网点数量连续十年下降',
    what: '在玻璃窗后办理存取款、转账、开卡、补登存折。',
    why: '手机银行承接了 90% 以上的常规业务，剩下的被智能柜台（VTM）接走。',
    goesTo: 'vtm-agent',
    goesToName: '远程视频柜员',
    objectId: 'passbook'
  },
  {
    id: 'newsstand-keeper',
    name: '报刊亭摊主',
    industry: '零售',
    mark: '多城市已停止新设审批',
    what: '凌晨四点去发行站取报，回来按版面摆好，守一整天。',
    why: '纸媒发行量断崖式下滑。一个三线城市的路边亭，日均卖 40 份报纸、20 本杂志。',
    goesTo: 'content-editor',
    goesToName: '内容运营编辑',
    objectId: 'newsrack'
  },
  {
    id: 'film-developer',
    name: '胶片冲洗师',
    industry: '影像',
    mark: '2012 年起行业性萎缩',
    what: '在暗房里显影、定影、放大、裁切，一卷要等三天。',
    why: '数码相机与手机摄像头普及。2012 年，最后一家主要彩色胶卷厂商申请破产保护。',
    goesTo: 'retoucher',
    goesToName: '数字修图师',
    objectId: 'film-canister'
  },
  {
    id: 'paging-operator',
    name: '寻呼台话务员',
    industry: '通信',
    mark: '2007 年前后全面关停',
    what: '接听来电，把留言打成代码，发到用户的 BP 机上。全程 30 秒。',
    why: '手机短信普及，且免费。一个中等城市的寻呼台曾有 200 名话务员三班倒。',
    goesTo: 'call-center',
    goesToName: '客服中心坐席',
    objectId: 'pager'
  },
  {
    id: 'switchboard-operator',
    name: '电话接线员',
    industry: '通信',
    mark: '1980 年代起被程控交换机取代',
    what: '戴耳机守在机架前，接到呼叫后把跳线插进对方线路的圆孔。',
    why: '程控交换机实现自动接续。一个接线员一天 300 次插拔，被一行代码替代。',
    goesTo: 'network-engineer',
    goesToName: '网络运维工程师',
    objectId: 'switchboard'
  },
  {
    id: 'typist',
    name: '打字员 / 速录员',
    industry: '办公',
    mark: '会议速录需求持续萎缩',
    what: '听写、誊抄、油印。一场两小时的会议，整理成文稿要一天。',
    why: '电脑排版与语音识别。录音转写把「记录」从几小时压到几分钟。',
    goesTo: 'transcript-proofreader',
    goesToName: '语音转写校对员',
    objectId: null
  },
  {
    id: 'elevator-operator',
    name: '电梯操作员',
    industry: '服务业',
    mark: '1990 年代后逐步取消',
    what: '站在电梯里，问客人去几楼，手动按按钮，到层报一声。',
    why: '自动电梯与自助按钮。人的角色从「操作」变成「被操作」。',
    goesTo: 'elevator-technician',
    goesToName: '电梯维保技术员',
    objectId: null
  },
  {
    id: 'grain-inspector',
    name: '粮站验质员',
    industry: '农业',
    mark: '收储环节自动化推进中',
    what: '用铁钎插进麻袋取样，看水分、杂质、饱满度，定等级、定价。',
    why: '近红外在线检测设备进场。同样一袋粮，机器 3 秒出结果，不靠手感。',
    goesTo: 'grain-qc-operator',
    goesToName: '粮食质检设备操作员',
    objectId: null
  },
  {
    id: 'film-runner',
    name: '电影院跑片员',
    industry: '娱乐',
    mark: '2010 年前后随数字化完成消失',
    what: '骑摩托在几个影院之间跑，把胶片盘从上家送到下家，赶下一场。',
    why: '数字放映普及。一部电影的拷贝从「几十公斤的铁盘」变成一个文件。',
    goesTo: 'projectionist',
    goesToName: '影院数字放映技术员',
    objectId: null
  }
];

/* ---------------- 刚刚诞生的 12 个职业 ---------------- */
const BORN = [
  {
    id: 'etc-maintainer',
    name: 'ETC 门架运维员',
    industry: '交通',
    mark: '全国 2 万余套门架持续需要维护',
    what: '巡检门架上的天线、摄像头、补光灯，处理识别失败、扣费异常。',
    why: '取消省界收费站后，收费动作从「人」转移到「设备」，设备需要人守。',
    fromJob: 'toll-collector'
  },
  {
    id: 'health-manager',
    name: '社区健康管理师',
    industry: '公共卫生',
    mark: '基层健康服务网络扩建中',
    what: '慢病随访、健康档案维护、疫苗提醒、体检报告解读。',
    why: '采样网络撤除后，部分人员与场地转入常态化健康服务。',
    fromJob: 'nucleic-sampler'
  },
  {
    id: 'bus-dispatcher',
    name: '公交智能调度员',
    industry: '交通',
    mark: '大中城市公交系统标配',
    what: '盯着大屏上的实时客流与车辆位置，临时调整发车间隔。',
    why: '车载 GPS 与客流统计上线，调度从「按时刻表」变成「按实际情况」。',
    fromJob: 'bus-conductor'
  },
  {
    id: 'vtm-agent',
    name: '远程视频柜员',
    industry: '金融',
    mark: '智能柜台铺开中',
    what: '在后台通过视频帮客户办业务，一人同时服务多个网点的设备。',
    why: 'VTM 设备把「柜台」拆成「终端 + 后台」，人力被集中使用。',
    fromJob: 'bank-teller'
  },
  {
    id: 'content-editor',
    name: '内容运营编辑',
    industry: '媒体',
    mark: '平台化分发后的主流岗位',
    what: '选题、排版、发布、看数据、改标题。',
    why: '分发渠道从线下摊位转到平台，内容的生产者和管理者分开了。',
    fromJob: 'newsstand-keeper'
  },
  {
    id: 'retoucher',
    name: '数字修图师',
    industry: '影像',
    mark: '商业摄影与电商标配',
    what: '调色、抠图、合成、批量处理。',
    why: '摄影全面数字化后，「冲洗」消失了，但「让照片好看」的需求没有消失。',
    fromJob: 'film-developer'
  },
  {
    id: 'call-center',
    name: '客服中心坐席',
    industry: '服务',
    mark: '随电商与服务量增长',
    what: '接电话、处理工单、解释规则、安抚情绪。',
    why: '服务量随电商规模增长，且短期内难以完全自动化。',
    fromJob: 'paging-operator'
  },
  {
    id: 'transcript-proofreader',
    name: '语音转写校对员',
    industry: '办公',
    mark: 'AI 转写普及后的配套岗位',
    what: '校对机器转写的文字，修正同音字、人名、专业术语。',
    why: '转写准确率到 95% 左右就上不去了，剩下 5% 必须有人看。',
    fromJob: 'typist'
  },
  {
    id: 'network-engineer',
    name: '网络运维工程师',
    industry: 'IT',
    mark: '随网络规模持续增长',
    what: '维护交换机、路由器、链路，处理故障、扩容、策略变更。',
    why: '电话接续自动化后，网络本身的复杂度反而上升了。',
    fromJob: 'switchboard-operator'
  },
  {
    id: 'elevator-technician',
    name: '电梯维保技术员',
    industry: '服务业',
    mark: '保有量与法规双重驱动',
    what: '定期检修、困人救援、更换易损件。',
    why: '电梯保有量持续增长，法规强制维保。操作员没了，修的人不能少。',
    fromJob: 'elevator-operator'
  },
  {
    id: 'grain-qc-operator',
    name: '粮食质检设备操作员',
    industry: '农业',
    mark: '收储环节自动化配套',
    what: '操作近红外检测仪、维护探头、出质检报告。',
    why: '检测仪器化后，人的角色从「凭手感判断」变成「保证仪器准」。',
    fromJob: 'grain-inspector'
  },
  {
    id: 'projectionist',
    name: '影院数字放映技术员',
    industry: '娱乐',
    mark: '随数字化改造完成',
    what: '管理放映服务器、密钥、亮度校准、故障排除。',
    why: '胶片变成文件后，跑片员消失了，但放映这件事还在。',
    fromJob: 'film-runner'
  }
];

/* ---------------- 留下来的 8 件物 ----------------
 * 策展词为「2050 年博物馆」视角，四句结构：
 *   1. 这是什么（陌生化描述）
 *   2. 一个具体数字
 *   3. 它怎么没的（不是技术淘汰，是场景消失）
 *   4. 一句留白
 * -------------------------------------------------- */
const OBJECTS = [
  {
    id: 'paper-card',
    name: '纸质通行卡',
    years: '1990s — 2020s',
    shape: 'obj-paper-card',
    ownerJob: 'toll-collector',
    curator: [
      '一张 85×54 毫米的硬纸片，正面印着入口站名，背面是一道黑色磁条。车辆驶入时由窗口里的人递出，驶出时交回，据此算里程、算钱。',
      '一张卡的平均寿命是 40 次。全国每年消耗约 3 亿张。',
      '它消失的那年，很多收费站把剩下的卡整箱退回了印制厂——不是因为卡不好用，是因为不再需要有人坐在那个窗口里。',
      '策展备注：这张卡上记录的最后一次通行，发生在某个省界收费站拆除前 6 小时。'
    ]
  },
  {
    id: 'nucleic-booth',
    name: '核酸亭',
    years: '2020 — 2023',
    shape: 'obj-booth',
    ownerJob: 'nucleic-sampler',
    curator: [
      '铝合金框架，四面亚克力板，可拆卸，可整体吊装移动。亭内一人，隔窗伸出一根细长棉签，探入另一人的口腔。',
      '这个动作在三年的记录里重复了上百亿次。',
      '它不是因为技术落后才被拆走的——很多拆下来时还是新的，钢架上的保护膜都没撕。',
      '策展备注：我们至今没找到合适的词，来形容那三年。'
    ]
  },
  {
    id: 'ticket-clip',
    name: '车票夹',
    years: '1950s — 2010s',
    shape: 'obj-ticket-clip',
    ownerJob: 'bus-conductor',
    curator: [
      '一块木板，夹着一沓印好号码的薄纸，边缘有一圈橡皮筋防止散落。售票员把它挂在腰间，撕一张，收一次钱，找一次零。',
      '一个熟练的售票员一天要完成 800 次这样的动作。',
      '它退场不是因为没人愿意干，是因为后来的人上车时，手里已经有了一张卡或一个二维码。',
      '策展备注：票夹上的橡皮筋，多数是售票员自己从家里带来的。'
    ]
  },
  {
    id: 'passbook',
    name: '存折',
    years: '1980s — 今（存量）',
    shape: 'obj-passbook',
    ownerJob: 'bank-teller',
    curator: [
      '一本小册子，封面印着银行名称和账号，内页是针式打印机打出来的明细，每一行都有日期、摘要、发生额、余额。',
      '补登一次存折，要排一次队。柜台里的人把册子塞进打印机，机器响 30 秒。',
      '它没有被废止，只是越来越少人拿出来用——很多年轻人第一次见到它，是在长辈的抽屉里。',
      '策展备注：有银行至今仍保留补登业务。柜员说，来的多是老人。'
    ]
  },
  {
    id: 'newsrack',
    name: '报刊架',
    years: '1980s — 2010s',
    shape: 'obj-newsrack',
    ownerJob: 'newsstand-keeper',
    curator: [
      '一个铁架，分七八层，每层压一根细铁条防止被风吹散。摊主每天凌晨四点去发行站取报，回来按版面顺序摆好。',
      '一个三线城市的路边报刊亭，日均卖出 40 份报纸、20 本杂志。',
      '它消失不是因为没人读书，是因为读的人换了地方，而亭子还得交租金。',
      '策展备注：很多城市已不再受理报刊亭的新设申请。'
    ]
  },
  {
    id: 'film-canister',
    name: '胶卷盒',
    years: '1930s — 2010s',
    shape: 'obj-film',
    ownerJob: 'film-developer',
    curator: [
      '一个黑色塑料小圆筒，盖子上贴着纸质标签，写着感光度、张数、冲洗日期。拍完的胶卷装回筒里，攒够十几卷一起送去冲洗店。',
      '一卷 36 张。冲洗要等三天，取片时附一张 4 寸样片和一袋底片。',
      '它退场不是因为拍得不好，是因为后来的人拍完立刻就能看见。',
      '策展备注：2012 年，最后一家生产彩色胶卷的主要厂商申请破产保护。'
    ]
  },
  {
    id: 'pager',
    name: 'BP 机',
    years: '1984 — 2007',
    shape: 'obj-pager',
    ownerJob: 'paging-operator',
    curator: [
      '一个巴掌大的塑料盒子，别在腰上，液晶屏显示一行数字或短句，收到消息时震动。',
      '打一个寻呼台号码，报出对方机号，话务员把话打成代码发出去，全程 30 秒。',
      '它消失那年，手机短信已经能免费发了。',
      '策展备注：有些人至今保留着最后一条寻呼记录，没有删。'
    ]
  },
  {
    id: 'switchboard',
    name: '交换机插孔板',
    years: '1900s — 1980s',
    shape: 'obj-switchboard',
    ownerJob: 'switchboard-operator',
    curator: [
      '一块两米高的机架，密布几百个圆形插孔，每个孔对应一条用户线路。话务员戴着耳机，接到呼叫后把一根跳线插进对方的孔里。',
      '接通一通电话平均需要 30 秒。一位接线员一天要完成 300 次插拔。',
      '它被程控交换机取代后，很多机架被拆成废铁——不是因为不好用，是因为再也不用有人守在那里了。',
      '策展备注：有些老机房的墙上，还留着当年用粉笔写的分机号。'
    ]
  }
];

/* ---------------- 方法说明页的文案 ---------------- */
const METHOD = {
  why: [
    '「展望未来」这个题目，最容易做成两样东西：技术清单，或者口号。',
    '这份作业想避开这两个坑，办法是把问题问小——不问「未来有什么」，问「今天有人在干的活，十年后还在不在」。',
    '职业是最好用的尺子。它具体、可验证、有人在里面过日子。一个职业的消失，能同时说明技术、政策和社会的变化。'
  ],
  basis: [
    { t: '可替代程度', d: '一项工作如果主要是「接收信息 → 按规则处理 → 输出结果」，且中间不需要判断和交涉，它就处在被替代的边缘。' },
    { t: '已经出现的替代品', d: '不看预测看现货。ETC 门架、智能柜台、AI 转写——这些东西已经跑起来了，职业的变化是它们的后果，不是猜测。' },
    { t: '政策与基础设施', d: '取消省界收费站、停止报刊亭审批、程控交换机换代，都是已发生的行政与技术动作，不是推测。' }
  ],
  caveat: [
    '本文所有条目为定性推演，不含统计结论，数字仅用于说明量级。',
    '「预计消失时间」为基于现有趋势的判断，不是预测。',
    '职业的消失不等于人的消失——多数情况是人转移到相邻岗位，这也是每条都写「它去哪了」的原因。'
  ],
  sources: [
    '人力资源和社会保障部《中华人民共和国职业分类大典》（公开目录）',
    '交通运输部关于取消高速公路省界收费站的相关公告',
    '国家新闻出版署历年报纸出版统计',
    '公开报道中关于柯达破产、寻呼业务关停、电影数字化改造的记录'
  ]
};
