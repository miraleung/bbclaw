(() => {
  // Original examples use simplified characters and everyday school vocabulary.
  const lessons = [
    [
      "量词",
      "几只小兔？",
      "🐇🐇🐇",
      [
        ["三｜只｜兔子", "动物常用量词“只”。"],
        ["两｜本｜书", "一本书，两本书。"],
        ["一｜杯｜水", "杯是装水的容器，也能表示水的量。"],
        ["四｜张｜纸", "平平的物品常用“张”。"],
        ["两｜条｜鱼", "长条形的东西常用“条”。"],
      ],
    ],
    [
      "时间和地点",
      "把时间和地点放进句子。",
      "☀️🏫",
      [
        [
          "我｜今天｜在家｜画画",
          "“今天”告诉我们什么时候，“在家”告诉我们在哪里。",
        ],
        ["我们｜明天｜去｜图书馆", "“明天”放在动作“去”前面。"],
        ["小猫｜晚上｜在窗边｜睡觉", "先说谁，再说时间、地点和动作。"],
        ["弟弟｜下午｜在学校｜踢球", "“在学校”说明踢球的地点。"],
      ],
    ],
    [
      "方向和位置",
      "说说图里的位置。",
      "🐱📦",
      [
        ["小猫｜在｜箱子｜里面", "“里面”指箱子围住的空间。"],
        ["窗户｜在｜桌子｜上方", "“上方”可以有一段距离。"],
        ["鞋子｜在｜床｜下面", "“在……下面”说明东西的位置。"],
        ["公交车｜停在｜学校｜门口", "“停在”既说明动作，又告诉我们位置。"],
      ],
    ],
    [
      "先后顺序",
      "把图里的动作按顺序说出来。",
      "🫘💧🌱",
      [
        ["先｜种下种子｜再｜给它浇水", "“先……再……”说明两个动作的顺序。"],
        ["先｜剥开香蕉皮｜再｜吃香蕉", "剥皮发生在吃香蕉以前。"],
        ["先｜穿袜子｜再｜穿鞋", "先做的事跟在“先”后面。"],
        ["先｜听同学说完｜再｜回答", "做完第一件事，再做第二件事。"],
      ],
    ],
    [
      "原因和结果",
      "哪件事是原因？哪件事是结果？",
      "🌧️☂️",
      [
        ["因为｜下雨了｜所以｜我带了伞", "下雨是原因，带伞是结果。"],
        ["因为｜地面结冰｜所以｜走路要慢一点", "先说明为什么，再说怎么办。"],
        ["因为｜停电了｜所以｜教室的灯不亮", "“因为”和“所以”把两件事连起来。"],
        ["因为｜天气太热｜所以｜我开了风扇", "“所以”后面接由原因带来的行动。"],
      ],
    ],
    [
      "比较大小",
      "用“比”说出两个事物的不同。",
      "🐘🐁",
      [
        ["大象｜比｜老鼠｜重", "“比”前后是要比较的对象。"],
        ["长铅笔｜比｜短铅笔｜长", "末尾说比较的是长度。"],
        ["山顶｜比｜山脚｜高", "高是这里要比较的特点。"],
        ["一小时｜比｜一分钟｜长", "比较时间也能用“长”和“短”。"],
      ],
    ],
    [
      "条件和计划",
      "如果发生这件事，下一步怎么办？",
      "🌦️",
      [
        ["如果｜下雨｜我们就｜在家玩", "下雨是条件，在家玩是计划。"],
        ["如果｜你找不到书｜就｜问老师", "“如果”后面说可能出现的情况。"],
        ["如果｜水开了｜就｜关火", "看到条件满足，再做相应的事。"],
        ["如果｜还有时间｜我们就｜读一页书", "可能有时间，也可能没有。"],
      ],
    ],
    [
      "把字句",
      "把东西放到图里合适的地方。",
      "📕🧺",
      [
        ["我把｜书｜放进｜书包", "先说要移动的东西，再说它去了哪里。"],
        ["请把｜灯｜关掉", "“关掉”表示灯的状态变了。"],
        ["她把｜苹果｜切成｜四小块", "“切成”说出了切完的样子。"],
        ["请把｜窗户｜打开", "要改变的东西跟在“把”后面。"],
      ],
    ],
    [
      "正在做什么",
      "说出此刻正在发生的事。",
      "🧑‍🍳",
      [
        ["奶奶｜正在｜做饭", "“正在”说明动作此刻还在进行。"],
        ["弟弟｜正在｜洗手", "“正在洗手”和“洗完了”表示不同的阶段。"],
        ["同学们｜正在｜读课文", "“正在”放在动作“读”前面。"],
        ["外面｜正在｜下雪", "自然现象也能用“正在”描述。"],
      ],
    ],
    [
      "转折和意外",
      "先说本来的情况，再说意外的结果。",
      "🌧️🌷",
      [
        ["虽然｜下雨了｜但是｜花还是开了", "“但是”后面的话和原来的预料不同。"],
        ["虽然｜题目很难｜但是｜她还是做出来了", "两件事都是真的。"],
        ["虽然｜路有点远｜但是｜我们准时到了", "路远没有阻止大家准时到。"],
        [
          "虽然｜天冷｜但是｜池塘还没有结冰",
          "“虽然……但是……”连接有转折关系的两个分句。",
        ],
      ],
    ],
    [
      "礼貌地提问",
      "选一选，怎么问？",
      "🙋",
      [
        ["请问｜图书馆｜在哪里", "问地点可以用“在哪里”。"],
        ["请问｜现在｜几点", "“几点”是问钟表上的时间。"],
        ["你｜能不能｜帮我｜开门", "“能不能”用来询问对方是否能帮忙。"],
        ["请问｜这本书｜是谁的", "“谁的”是问物品属于谁。"],
      ],
    ],
    [
      "观察和推测",
      "分清你看到了什么和你猜到了什么。",
      "🔍",
      [
        ["我看到｜地上有水｜我猜｜昨晚下雨了", "有水是观察。昨晚下雨是推测。"],
        ["我看到｜叶子变黄了｜我猜｜天气变冷了", "推测还要用更多观察来检验。"],
        [
          "我看到｜窗户开着｜我猜｜有人打开了它",
          "用“我猜”提醒听的人，这不是你亲眼看到的动作。",
        ],
        [
          "我看到｜盒子空了｜我猜｜苹果被吃掉了",
          "还有别的可能，例如苹果被拿走了。",
        ],
      ],
    ],
    [
      "给故事排顺序",
      "排出一段有起点、变化和结果的小故事。",
      "📖",
      [
        [
          "乌云来了｜雨点落下来｜孩子撑开了伞",
          "先有天气变化，再有孩子的反应。",
        ],
        [
          "小猫看见纸球｜它用爪子一推｜纸球滚进了床底",
          "动作改变了纸球的位置。",
        ],
        [
          "种子裂开了｜一根小芽钻出来｜小芽长出了叶子",
          "这三个片段按生长的先后排列。",
        ],
        [
          "杯子倒了｜水流到了桌面｜大家拿布来擦",
          "看出原因，再找结果和应对办法。",
        ],
      ],
    ],
    [
      "成语故事（一）",
      "拼出常见的四字成语和它的意思。",
      "🐸🕳️",
      [
        ["井底之蛙｜比喻｜眼界很窄｜见识很少", "出自《庄子·秋水》，提醒我们多看多学。"],
        ["画蛇添足｜比喻｜做了多余的事｜反而不好", "画完蛇又多画脚，结果输掉了比赛。"],
        ["掩耳盗铃｜比喻｜自己骗自己｜以为别人不知道", "捂住自己的耳朵，钟声依然会响。"],
        ["拔苗助长｜比喻｜太心急｜反而坏了事", "事物成长需要耐心和规律。"],
      ],
    ],
    [
      "成语故事（二）",
      "用成语把道理说清楚。",
      "🏔️⛏️",
      [
        ["愚公移山｜比喻｜只要坚持不懈｜就能克服困难", "每天挖一点，坚持到底终会成功。"],
        ["刻舟求剑｜比喻｜死板不知变通｜忽略了环境变化", "船已经向前走了，剑还在原来的水底。"],
        ["守株待兔｜比喻｜不主动努力｜只想碰运气", "偶然的事不能当作天天都会发生。"],
        ["狐假虎威｜比喻｜借着别人的力量｜吓唬大家", "百兽真正害怕的是后面的老虎。"],
      ],
    ],
    [
      "自然科学小发现",
      "把科学观察连成完整的句子。",
      "🔬☀️",
      [
        ["植物的绿叶｜吸收阳光｜把水和空气｜变成养分", "这就是光合作用的基本过程。"],
        ["水受热以后｜变成水蒸气｜升到高空｜凝结成云", "水在自然界里不断循环。"],
        ["地球绕着地轴｜不停地自转｜所以才有了｜白天和黑夜", "地球自转一周大约是二十四小时。"],
        ["把石头放进水里｜水面升高了｜因为石头｜占据了空间", "曹冲称象和乌鸦喝水都用到了排水原理。"],
      ],
    ],
    [
      "比喻句",
      "用“像”把画面写得更生动。",
      "🌙🛶",
      [
        ["弯弯的月亮｜像｜一只小船｜挂在夜空", "把月亮比作小船，形状很形象。"],
        ["洁白的雪花｜像｜轻柔的羽毛｜飘落下来", "比喻句抓住两个事物的相似点。"],
        ["翠绿的荷叶｜像｜一把把大伞｜撑在池塘上", "圆圆的荷叶和大伞形状相似。"],
        ["闪亮的星星｜像｜无数颗宝石｜撒在天空", "比喻让句子更有画面感。"],
      ],
    ],
    [
      "关联词进阶",
      "用关联词表达递进和选择关系。",
      "🧩✨",
      [
        ["她不但｜喜欢画画｜而且｜很擅长弹钢琴", "“不但……而且……”表示更进一层。"],
        ["周末我们｜或者去博物馆｜或者｜去植物园", "“或者……或者……”表示两种选择。"],
        ["无论｜天气多冷｜邮递员都｜按时送信", "“无论……都……”表示在任何条件下结果不变。"],
        ["只有｜认真观察｜才能｜发现细微的规律", "“只有……才……”说明必要条件。"],
      ],
    ],
    [
      "数学与推理",
      "用清晰的话说出数学思路。",
      "📐🔢",
      [
        ["先算出｜每盒有几支铅笔｜再乘以｜一共的盒数", "两步应用题要先找中间量。"],
        ["把十二块饼干｜平均分给｜四个小朋友｜每人三块", "平均分可以用除法来计算。"],
        ["长方形的周长｜等于｜长加宽的和｜再乘以二", "四条边的长度加起来就是周长。"],
        ["三角形｜比四边形｜更稳固｜不容易变形", "桥梁和屋顶常用三角形结构。"],
      ],
    ],
  ];

  // Rich supplemental pool of progressive measure-word, tone, and sentence-building items
  // so every Mandarin lesson delivers 50 distinct, meaningful exercises.
  const EXTRA_BY_THEME = [
    ["一｜棵｜大树", "植物树木常用量词“棵”。"],
    ["五｜朵｜红花", "花朵常用量词“朵”。"],
    ["两｜辆｜汽车", "有轮子的车辆常用“辆”。"],
    ["一｜座｜石桥", "大型建筑或山峰常用“座”。"],
    ["一｜双｜筷子", "成对使用的东西常用“双”。"],
    ["三｜块｜面包", "块状的食物或物体常用“块”。"],
    ["两｜片｜树叶", "薄薄的叶子常用“片”。"],
    ["一｜位｜老师", "对人表示尊敬时常用量词“位”。"],
    ["一｜把｜雨伞", "有把手的东西常用“把”。"],
    ["两｜顶｜帽子", "戴在头上的帽子常用“顶”。"],
    ["妈｜妈｜买｜马", "声调练习：mā (一声) · mǎ (三声)，声调不同意思就变！"],
    ["汤｜圆｜甜｜又｜圆", "声调对比：tāng (平) · yuán (升) · tián (升)。"],
    ["小｜猫｜爬｜高｜树", "声调组合：xiǎo (三声) · māo (一声) · pá (二声)。"],
    ["青｜蛙｜爱｜唱｜歌", "声调练习：qīng (一声) · wā (一声) · ài (四声)。"],
    ["我｜早上｜在公园｜跑步", "“早上”是时间，“在公园”是地点。"],
    ["姐姐｜周末｜去｜书店", "先说人，再说时间和要去的地点。"],
    ["小鸟｜清晨｜在枝头｜唱歌", "用时间和地点把画面写得更具体。"],
    ["大家｜下午｜在操场｜跳绳", "“在操场”告诉我们活动的地方。"],
    ["皮球｜滚到｜沙发｜下面", "“下面”表示较低的位置。"],
    ["飞机｜飞在｜白云｜上面", "“上面”和“下面”是一对方向词。"],
    ["书包｜放在｜椅子｜旁边", "“旁边”表示靠近的一侧。"],
    ["月亮｜挂在｜屋顶｜上方", "“上方”指高处且不接触的位置。"],
    ["先｜洗干净苹果｜再｜切开吃", "“先……再……”按时间先后连接动作。"],
    ["先｜整理好书包｜再｜出门上学", "先做准备，再出发。"],
    ["先｜画好草图｜再｜涂上颜色", "画画也要注意先后顺序。"],
    ["因为｜风太大｜所以｜风筝飞得很高", "风大是原因，飞得高是结果。"],
    ["因为｜认真检查｜所以｜没有算错", "先说原因，再说带来的好结果。"],
    ["因为｜多浇了水｜所以｜花开得更旺", "“因为……所以……”说明因果关系。"],
    ["西瓜｜比｜草莓｜大", "“比”用来比较两个物体的大小。"],
    ["高铁｜比｜自行车｜快", "比较速度时可以说“快”或“慢”。"],
    ["冬天的夜｜比｜夏天的夜｜长", "用“比”来比较夜晚的长短。"],
    ["如果｜天晴｜我们就｜去放风筝", "“如果……就……”表示假设的条件。"],
    ["如果｜迷路了｜就｜看路牌或问路", "先假设情况，再说解决办法。"],
    ["他把｜玩具｜放回｜箱子", "“把”字句说明东西被移动的结果。"],
    ["请把｜黑板｜擦｜干净", "“擦干净”表示动作后的状态。"],
    ["爷爷｜正在｜浇｜菜园", "“正在”表示动作现在进行中。"],
    ["小鱼｜正在｜水里｜游来游去", "描写此刻正在发生的画面。"],
    ["虽然｜风很冷｜但是｜我们玩得很开心", "“虽然……但是……”写出转折。"],
    ["虽然｜起步慢｜但是｜她一直在进步", "坚持努力让结果发生转变。"],
    ["请问｜这个字｜怎么｜读", "学习汉字时可以这样礼貌提问。"],
    ["我看到｜天边乌云密布｜我猜｜快要下雨了", "分清眼睛看到的和心里推测的。"],
    ["小鸭子走到河边｜扑通跳进水里｜游到了对岸", "按事情发生的顺序排好三步。"],
    ["画龙点睛｜比喻｜关键一笔｜让作品更生动", "出自张僧繇画龙的成语故事。"],
    ["水滴石穿｜比喻｜力量虽小｜坚持就能成功", "每天坚持一点点就能带来大改变。"],
    ["磁铁的两端｜叫做磁极｜同极相斥｜异极相吸", "磁铁有南极和北极两个磁极。"],
    ["声音靠振动｜穿过空气｜传到我们的｜耳朵里", "没有空气的太空听不到声音。"],
    ["弯弯的彩虹｜像｜一座七彩桥｜架在天空", "抓住形状和颜色来打比方。"],
    ["不仅｜要多读书｜而且｜要学会思考", "“不仅……而且……”层层递进。"],
    ["把二十四颗糖｜平均分给｜六个同学｜每人四颗", "用除法把总数平均分成几份。"],
  ];

  // Concept-specific multi-page direct-illustration SVG comics & 4-section textbooks
  // Attached directly onto chapter objects so script load order cannot miss ExplanationKit.
  const MANDARIN_EXPLANATIONS = {};
  {
    const svgWrap = (inner, label) =>
      `<svg viewBox="0 0 280 150" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${inner}</svg>`;
    const registerMandarinExp = (name, p1, p2, s1, f1, n1) => {
      MANDARIN_EXPLANATIONS[name] = {
        summary: {
          paragraphs: [s1, "拆出主语、条件与结果。"],
          formula: f1,
        },
        comic: {
          pages: [
            { title: "第一页 · 句型积木结构", panels: p1 },
            { title: "第二页 · 语境应用与检查", panels: p2 },
          ],
        },
        textbook: {
          sections: [
            { heading: "1. Core Intuition（核心理解）", body: s1 },
            { heading: "2. Step-by-Step Worked Example（分步例句）", body: `例句公式：${f1}\n先找出句子里的主角或原因，再顺着连接词把结果接上去。`, formula: f1 },
            { heading: "3. Formal Rule, Notation & Edge Cases（句法规则与声调）", body: n1 },
            { heading: "4. Real-World Application & Common Pitfalls（生活表达与常见误区）", body: "说话和写作时别漏掉成对关联词的后半部分（如“因为……所以……”、“虽然……但是……”），也别把“观察到的事实”和“猜测”混在一起。" },
          ],
        },
      };
    };

    registerMandarinExp(
      "成语故事（一）",
      [
        {
          title: "四字成语 · 故事浓缩",
          caption: "每个四字成语背后都藏着一则寓言故事，比如“井底之蛙”提醒我们放眼大世界。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fffdf8" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="20" y="34" width="52" height="44" rx="8" fill="#fef3c7" stroke="#d97706"/><text x="46" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#78350f">井</text>` +
              `<rect x="82" y="34" width="52" height="44" rx="8" fill="#fef3c7" stroke="#d97706"/><text x="108" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#78350f">底</text>` +
              `<rect x="144" y="34" width="52" height="44" rx="8" fill="#fef3c7" stroke="#d97706"/><text x="170" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#78350f">之</text>` +
              `<rect x="206" y="34" width="52" height="44" rx="8" fill="#fef3c7" stroke="#d97706"/><text x="232" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#78350f">蛙</text>` +
              `<text x="140" y="112" text-anchor="middle" font-size="11" font-weight="800" fill="#0f766e">成语 ＝ 画面故事 ＋ 深刻道理</text>`,
            "井底之蛙成语结构图",
          ),
        },
      ],
      [
        {
          title: "比喻迁移 · 举一反三",
          caption: "用“……比喻……”把古代寓言变成今天能用的道理。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="22" y="46" width="96" height="44" rx="10" fill="#d9effd" stroke="#0284c7"/><text x="70" y="73" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">画蛇添足</text>` +
              `<line x1="122" y1="68" x2="154" y2="68" stroke="#0f766e" stroke-width="3"/>` +
              `<rect x="158" y="46" width="100" height="44" rx="10" fill="#dcfce7" stroke="#15803d"/><text x="208" y="73" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">多此一举</text>` +
              `<text x="140" y="118" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">先记住故事，再记住它比喻的意思</text>`,
            "画蛇添足比喻结构图",
          ),
        },
      ],
      "成语是中华文化浓缩的四字宝石，记住背后的小故事就能准确运用它。",
      "成语 ＋ 比喻 ＋ 现实道理",
      "避免望文生义：例如“拔苗助长”不是帮苗长大，而是太心急反而害了庄稼。",
    );

    registerMandarinExp(
      "成语故事（二）",
      [
        {
          title: "愚公移山 · 坚持不懈",
          caption: "看准目标每天前进一点，就像一锹一锹搬走大山。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fffdf8" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<polygon points="24,104 84,36 144,104" fill="#d9ead3" stroke="#15803d" stroke-width="2"/>` +
              `<text x="84" y="88" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">大山</text>` +
              `<rect x="160" y="46" width="98" height="44" rx="10" fill="#fef3c7" stroke="#d97706"/><text x="209" y="72" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">坚持克服困难</text>` +
              `<text x="140" y="128" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">愚公移山：每天挖一点，终究能成功</text>`,
            "愚公移山示意图",
          ),
        },
      ],
      [
        {
          title: "刻舟求剑 · 动态思维",
          caption: "环境在变，方法也要跟着变，不能只看静止的记号。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f0f9ff" stroke="#bae6fd" stroke-width="1.5"/>` +
              `<path d="M18 96 Q140 84 262 96" fill="none" stroke="#0284c7" stroke-width="3"/>` +
              `<rect x="140" y="54" width="88" height="28" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="184" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#78350f">行驶的船 →</text>` +
              `<circle cx="68" cy="110" r="12" fill="#e2e8f0" stroke="#475569"/><text x="68" y="114" text-anchor="middle" font-size="10" font-weight="800" fill="#1e293b">剑</text>` +
              `<text x="140" y="134" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">船动剑不动：做事要看情况变化</text>`,
            "刻舟求剑水流船动图",
          ),
        },
      ],
      "第二组寓言成语教你区分两种态度：恒心坚持（愚公移山）与灵活变通（不刻舟求剑）。",
      "寓言情境 ＋ 行动选择 ＋ 道理结论",
      "注意区分“坚持”（愚公移山）与“死板”（刻舟求剑）、“侥幸”（守株待兔）。",
    );

    registerMandarinExp(
      "自然科学小发现",
      [
        {
          title: "科学因果链",
          caption: "用清晰的中文把观察到的现象和科学原理连成因果链。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f0fdf4" stroke="#86efac" stroke-width="1.5"/>` +
              `<circle cx="62" cy="70" r="28" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/><text x="62" y="75" text-anchor="middle" font-size="12" font-weight="800" fill="#713f12">阳光</text>` +
              `<line x1="94" y1="70" x2="116" y2="70" stroke="#15803d" stroke-width="3"/>` +
              `<rect x="118" y="46" width="60" height="48" rx="10" fill="#bbf7d0" stroke="#15803d"/><text x="148" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">绿叶</text>` +
              `<line x1="182" y1="70" x2="204" y2="70" stroke="#15803d" stroke-width="3"/>` +
              `<rect x="206" y="46" width="56" height="48" rx="10" fill="#d9effd" stroke="#0284c7"/><text x="234" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">养分</text>` +
              `<text x="140" y="124" text-anchor="middle" font-size="10.5" font-weight="800" fill="#166534">条件 → 过程 → 科学结果</text>`,
            "植物光合作用中文句式图",
          ),
        },
      ],
      [
        {
          title: "水循环三步曲",
          caption: "“受热以后 → 升到高空 → 凝结成云”，时间词和动词让科学解释很有条理。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="18" y="48" width="72" height="42" rx="9" fill="#d9effd" stroke="#0284c7"/><text x="54" y="73" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0b4166">液态水</text>` +
              `<rect x="104" y="48" width="72" height="42" rx="9" fill="#fde9c6" stroke="#d97706"/><text x="140" y="73" text-anchor="middle" font-size="11.5" font-weight="800" fill="#78350f">水蒸气</text>` +
              `<rect x="190" y="48" width="72" height="42" rx="9" fill="#ede6fe" stroke="#6d28d9"/><text x="226" y="73" text-anchor="middle" font-size="11.5" font-weight="800" fill="#4c1d95">云与雨</text>` +
              `<text x="140" y="120" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">按顺序说明物质变化</text>`,
            "水循环步骤图",
          ),
        },
      ],
      "用中文表达科学发现时，抓住“谁＋做了什么＋变成什么”，就能让科学道理一目了然。",
      "主语 ＋ 过程动词 ＋ 因为/所以 ＋ 科学结论",
      "准确使用科学动词：吸收、蒸发、凝结、自转、占据空间。",
    );

    registerMandarinExp(
      "比喻句",
      [
        {
          title: "本体与喻体 · 找共同点",
          caption: "弯弯的月亮和小船都弯弯的，用“像”搭起桥梁。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fffdf8" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="18" y="44" width="76" height="44" rx="10" fill="#fef3c7" stroke="#d97706"/><text x="56" y="71" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">弯弯月亮</text>` +
              `<circle cx="140" cy="66" r="20" fill="#ede9fe" stroke="#7c3aed"/><text x="140" y="71" text-anchor="middle" font-size="13" font-weight="800" fill="#4c1d95">像</text>` +
              `<rect x="186" y="44" width="76" height="44" rx="10" fill="#d9effd" stroke="#0284c7"/><text x="224" y="71" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">一只小船</text>` +
              `<text x="140" y="120" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">本体（月亮）＋ 喻词（像）＋ 喻体（小船）</text>`,
            "比喻句结构桥梁图",
          ),
        },
      ],
      [
        {
          title: "比喻不是乱比",
          caption: "荷叶圆圆、大伞圆圆——两个不同的东西必须有明显的相似点。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f0fdf4" stroke="#86efac" stroke-width="1.5"/>` +
              `<ellipse cx="82" cy="70" rx="46" ry="20" fill="#bbf7d0" stroke="#15803d" stroke-width="2"/><text x="82" y="74" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">翠绿荷叶</text>` +
              `<line x1="134" y1="70" x2="154" y2="70" stroke="#15803d" stroke-width="3"/>` +
              `<path d="M164 78 Q210 34 256 78 Z" fill="#fed7aa" stroke="#ea580c" stroke-width="2"/><text x="210" y="70" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7c2d12">一把大伞</text>` +
              `<text x="140" y="122" text-anchor="middle" font-size="10.5" font-weight="800" fill="#166534">形状相似 · 色彩相似 · 画面立刻立体</text>`,
            "荷叶比作大伞示意图",
          ),
        },
      ],
      "比喻句把抽象或静止的事物写活：用人们熟悉的“喻体”，照亮你想描写的“本体”。",
      "修饰词 ＋ 本体 ＋ 像/仿佛 ＋ 喻体 ＋ 画面动作",
      "注意：只是用“像”但前后同类的句子（例如“他像他爸爸一样高”）不是比喻句。",
    );

    registerMandarinExp(
      "关联词进阶",
      [
        {
          title: "成对路标 · 逻辑关系",
          caption: "“不但……而且……”往前递进；“无论……都……”锁定不变结果。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="16" y="28" width="76" height="34" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="54" y="50" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">不但…</text>` +
              `<line x1="96" y1="45" x2="178" y2="45" stroke="#d97706" stroke-width="2.5"/>` +
              `<rect x="182" y="28" width="82" height="34" rx="8" fill="#fef3c7" stroke="#d97706"/><text x="223" y="50" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">…而且（递进）</text>` +
              `<rect x="16" y="82" width="76" height="34" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="54" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">只有…</text>` +
              `<line x1="96" y1="99" x2="178" y2="99" stroke="#0284c7" stroke-width="2.5"/>` +
              `<rect x="182" y="82" width="82" height="34" rx="8" fill="#e0f2fe" stroke="#0284c7"/><text x="223" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">…才（必要）</text>`,
            "关联词配对路标图",
          ),
        },
      ],
      [
        {
          title: "递进 vs 选择 vs 条件",
          caption: "先判别两句话的关系：更进一步、二选一，还是必须先满足条件？",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fffdf8" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="20" y="34" width="72" height="58" rx="9" fill="#dcfce7" stroke="#15803d"/><text x="56" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">或者…或者</text><text x="56" y="78" text-anchor="middle" font-size="10" fill="#166534">选择</text>` +
              `<rect x="104" y="34" width="72" height="58" rx="9" fill="#ede9fe" stroke="#6d28d9"/><text x="140" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#4c1d95">不但…而且</text><text x="140" y="78" text-anchor="middle" font-size="10" fill="#5b21b6">递进</text>` +
              `<rect x="188" y="34" width="72" height="58" rx="9" fill="#fee2e2" stroke="#dc2626"/><text x="224" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">无论…都</text><text x="224" y="78" text-anchor="middle" font-size="10" fill="#b91c1c">条件全包</text>` +
              `<text x="140" y="122" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">成对使用，关系立刻清清楚楚</text>`,
            "三类关联词对比图",
          ),
        },
      ],
      "关联词就像句子的交通信号灯，提前告诉听者下一句是更进一层、转折还是唯一条件。",
      "前连词 ＋ 分句 A ＋ 后连词 ＋ 分句 B",
      "区分“只要……就……”（充分条件）与“只有……才……”（必要条件）。",
    );

    registerMandarinExp(
      "数学与推理",
      [
        {
          title: "两步思路 · 先找中间量",
          caption: "用“先算……再乘……”把算式翻译成会说话的步骤。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="18" y="46" width="76" height="44" rx="9" fill="#fde9c6" stroke="#d97706"/><text x="56" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#78350f">1. 每盒支数</text>` +
              `<line x1="98" y1="68" x2="116" y2="68" stroke="#0f766e" stroke-width="3"/>` +
              `<rect x="118" y="46" width="60" height="44" rx="9" fill="#d9effd" stroke="#0284c7"/><text x="148" y="72" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">× 盒数</text>` +
              `<line x1="182" y1="68" x2="198" y2="68" stroke="#0f766e" stroke-width="3"/>` +
              `<rect x="200" y="46" width="62" height="44" rx="9" fill="#dcfce7" stroke="#15803d"/><text x="231" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">总支数</text>` +
              `<text x="140" y="120" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">说得出步骤，就真正看懂了题目</text>`,
            "两步应用题思路流程图",
          ),
        },
      ],
      [
        {
          title: "几何周长与结构",
          caption: "用严谨中文说出公式与性质：先算长加宽的和，再乘以二。",
          svgHtml: svgWrap(
            `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fffdf8" stroke="#cbd5e1" stroke-width="1.5"/>` +
              `<rect x="24" y="38" width="96" height="58" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/><text x="72" y="72" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">周长 = 2(长+宽)</text>` +
              `<polygon points="154,96 206,36 254,96" fill="#dcfce7" stroke="#15803d" stroke-width="2.5"/><text x="205" y="80" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">三角形最稳固</text>` +
              `<text x="140" y="124" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">数学语言要求：对象、运算、顺序零歧义</text>`,
            "长方形周长与三角形稳固性图",
          ),
        },
      ],
      "讲清楚数学思路的关键在于先定义“每份/和”，再说明乘除或倍比关系，避免括号顺序说反。",
      "先求（中间量） ＋ 再按（运算） ＋ 得（最终结论）",
      "常见误区：说出“长加宽乘二”容易让人误会先算宽乘二，加上“的和，再乘以二”就准确了。",
    );
  }

  for (const [idx, [name, prompt, icon, rounds]] of lessons.entries()) {
    (Experiments.mandarin ||= []).push({
      name,
      tier: idx < 13 ? "3-6" : "7-12",
      explanation: MANDARIN_EXPLANATIONS[name] || undefined,
      play: (api, round) => {
        const { E, B, stage, solution, feedback, shuffle, onListen, exercises, markSolved } = api;
        const bank = exercises
          ? exercises({
              seed: "mandarin_" + name,
              count: 50,
              makeExercise: (i) => {
                if (i < rounds.length) {
                  return { sentence: rounds[i][0], explanation: rounds[i][1] };
                }
                const extraIdx = (idx * 7 + (i - rounds.length)) % EXTRA_BY_THEME.length;
                const [s, exp] = EXTRA_BY_THEME[extraIdx];
                return { sentence: s, explanation: exp, tag: i + 1 };
              },
            })
          : null;
        const currentEx = Array.isArray(bank) ? bank[round % bank.length] : null;
        const [sentence, explanation] = currentEx
          ? [currentEx.sentence, currentEx.explanation]
          : rounds[round % rounds.length];
        const parts = sentence.split("｜");

        // Compact SVG sentence train visualizer
        const trainSvg = LessonKit.svg("句子拼图轨道");
        trainSvg.setAttribute("viewBox", "0 0 540 52");
        trainSvg.style.cssText = "width:100%;height:min(8dvh,48px);display:block";

        function paintTrain(filledCount) {
          trainSvg.replaceChildren();
          const n = parts.length;
          const bw = Math.min(110, Math.floor(460 / n) - 10);
          const ox = (540 - n * (bw + 10) + 10) / 2;
          parts.forEach((_, i) => {
            const x = ox + i * (bw + 10);
            const done = i < filledCount;
            const cur = i === filledCount;
            if (i > 0) {
              LessonKit.shape(trainSvg, "line", {
                x1: x - 10,
                y1: 26,
                x2: x,
                y2: 26,
                stroke: done ? "#15803d" : "#94a3b8",
                "stroke-width": 3,
              });
            }
            LessonKit.shape(trainSvg, "rect", {
              x,
              y: 8,
              width: bw,
              height: 36,
              rx: 10,
              fill: done ? "#d4f3e0" : cur ? "#fdecc8" : "#f4efe4",
              stroke: done ? "#15803d" : cur ? "#d97706" : "#b8b09c",
              "stroke-width": cur ? 2.5 : 1.5,
            });
            LessonKit.shape(
              trainSvg,
              "text",
              {
                x: x + bw / 2,
                y: 31,
                "text-anchor": "middle",
                "font-size": 12.5,
                "font-weight": 800,
                fill: done ? "#0f4d27" : "#334155",
              },
              done ? `✓ ${i + 1}` : cur ? `第${i + 1}块` : String(i + 1),
            );
          });
        }

        const picture = E("button", {
          class: "mandarin-picture",
          "aria-label": "听完整句子",
          text: icon,
          onclick: () => speak(parts.join("")),
        });
        const line = E("div", {
          class: "word-tiles sentence-line",
          "aria-label": "句子",
          "data-own-reading": "",
        });
        const tray = E("div", { class: "spell-tiles sentence-tiles", "data-own-reading": "" });
        let filled = 0;
        function speak(text) {
          B.stop();
          B.speakChinese(text);
        }
        onListen?.(() => speak(parts.join("")));
        for (const [part, index] of parts.map((part, index) => [part, index])) {
          line.append(
            E("span", { "aria-label": "第" + (index + 1) + "格", text: "□", "data-own-reading": "" }),
          );
        }
        for (const part of shuffle(parts)) {
          tray.append(
            E("button", {
              text: part,
              "data-own-reading": "",
              onclick: (e) => {
                if (part !== parts[filled]) {
                  feedback.textContent = "听一听，再想想下一块放什么。";
                  B.sfx?.boing();
                  speak(part);
                  return;
                }
                e.currentTarget.disabled = true;
                line.children[filled++].textContent = part;
                paintTrain(filled);
                if (filled === parts.length) {
                  feedback.textContent = "★ " + explanation;
                  B.sfx?.win();
                  markSolved?.(round);
                  speak(parts.join(""));
                } else {
                  B.sfx?.pop();
                  speak(part);
                }
              },
            }),
          );
        }
        paintTrain(0);
        stage.append(E("h2", { text: prompt, "data-own-reading": "" }), picture, trainSvg, line, tray);
        solution(parts.join(" · ") + "\n" + explanation);
        feedback.textContent = "点图听句子，再按顺序点词语。";
      },
    });
  }
})();
