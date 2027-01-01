/* Shared, deliberately curated vocabulary. Unknown words are never presented as translations. */
window.BabyVocabulary = (() => {
  const groups = {
    Animals: `🦫|beaver|castor|海狸
🦣|mammoth|mammouth|猛犸象
🦤|dodo|dodo|渡渡鸟
🐜|ant|fourmi|蚂蚁
🐻|bear|ours|熊
🐱|cat|chat|猫
🐶|dog|chien|狗
🐘|elephant|éléphant|大象
🦊|fox|renard|狐狸
🦒|giraffe|girafe|长颈鹿
🐴|horse|cheval|马
🦎|iguana|iguane|鬣蜥
🪼|jellyfish|méduse|水母
🦘|kangaroo|kangourou|袋鼠
🦁|lion|lion|狮子
🐵|monkey|singe|猴子
🦉|owl|hibou|猫头鹰
🐧|penguin|manchot|企鹅
🐰|rabbit,bunny|lapin|兔子
🐍|snake|serpent|蛇
🐯|tiger|tigre|老虎
🦄|unicorn|licorne|独角兽
🦅|eagle|aigle|鹰
🐺|wolf|loup|狼
🦓|zebra|zèbre|斑马
🐦|bird|oiseau|鸟
🦋|butterfly|papillon|蝴蝶
🐝|bee|abeille|蜜蜂
🐄|cow|vache|牛
🐷|pig|cochon|猪
🐑|sheep|mouton|羊
🐐|goat|chèvre|山羊
🐔|chicken|poulet|鸡
🦆|duck|canard|鸭子
🐸|frog|grenouille|青蛙
🐟|fish|poisson|鱼
🐢|turtle|tortue|乌龟
🐳|whale|baleine|鲸鱼
🐬|dolphin|dauphin|海豚
🦈|shark|requin|鲨鱼
🐙|octopus|pieuvre|章鱼
🦀|crab|crabe|螃蟹
🦞|lobster|homard|龙虾
🐌|snail|escargot|蜗牛
🐞|ladybug|coccinelle|瓢虫
🐊|crocodile|crocodile|鳄鱼
🦛|hippopotamus,hippo|hippopotame|河马
🦏|rhinoceros,rhino|rhinocéros|犀牛
🐼|panda|panda|熊猫
🐨|koala|koala|考拉
🐧|puffin|macareux|海鹦
🦚|peacock|paon|孔雀
🦜|parrot|perroquet|鹦鹉
🦇|bat|chauve-souris|蝙蝠
🐭|mouse|souris|老鼠
🐿️|squirrel|écureuil|松鼠
🦔|hedgehog|hérisson|刺猬
🦦|otter|loutre|水獭
🐪|camel|chameau|骆驼
🦌|deer|cerf|鹿
🦃|turkey|dinde|火鸡
🪱|worm|ver|虫子
🦗|cricket|grillon|蟋蟀
🦩|flamingo|flamant rose|火烈鸟
🦢|swan|cygne|天鹅
🦭|seal|phoque|海豹
🦥|sloth|paresseux|树懒`,
    Food: `🥟|dumpling|ravioli chinois|饺子
🫔|tamale|tamal|玉米粽
🥠|fortune cookie|biscuit chinois|幸运饼干
🍎|apple|pomme|苹果
🍌|banana|banane|香蕉
🍊|orange|orange|橙子
🍐|pear|poire|梨
🍇|grapes|raisin|葡萄
🍓|strawberry|fraise|草莓
🫐|blueberry|myrtille|蓝莓
🍉|watermelon|pastèque|西瓜
🍒|cherry|cerise|樱桃
🍑|peach|pêche|桃子
🍍|pineapple|ananas|菠萝
🥭|mango|mangue|芒果
🥝|kiwi|kiwi|猕猴桃
🍋|lemon|citron|柠檬
🥥|coconut|noix de coco|椰子
🥕|carrot|carotte|胡萝卜
🥦|broccoli|brocoli|西兰花
🌽|corn|maïs|玉米
🥔|potato|pomme de terre|土豆
🍅|tomato|tomate|番茄
🥒|cucumber|concombre|黄瓜
🥬|lettuce|laitue|生菜
🫛|peas|petits pois|豌豆
🍄|mushroom|champignon|蘑菇
🥑|avocado|avocat|牛油果
🍞|bread|pain|面包
🥚|egg|œuf|鸡蛋
🧀|cheese|fromage|奶酪
🥛|milk|lait|牛奶
💧|water|eau|水
🍚|rice|riz|米饭
🍜|noodles|nouilles|面条
🥣|soup|soupe|汤
🍕|pizza|pizza|比萨
🥪|sandwich|sandwich|三明治
🍰|cake|gâteau|蛋糕
🍪|cookie,biscuit|biscuit|饼干
🍦|ice cream|glace|冰淇淋
🍯|honey|miel|蜂蜜
🧃|juice|jus|果汁`,
    Nature: `☀️|sun|soleil|太阳
🌙|moon|lune|月亮
⭐|star|étoile|星星
☁️|cloud|nuage|云
🌧️|rain|pluie|雨
❄️|snow|neige|雪
🌈|rainbow|arc-en-ciel|彩虹
🌬️|wind|vent|风
🌳|tree|arbre|树
🌸|flower|fleur|花
🍃|leaf|feuille|叶子
🌱|seed|graine|种子
🌿|grass|herbe|草
🪨|rock,stone|pierre|石头
⛰️|mountain|montagne|山
🌊|sea,ocean|mer|大海
🏖️|beach|plage|海滩
🏞️|river|rivière|河流
🌍|earth|terre|地球
🔥|fire|feu|火
🪵|wood|bois|木头
🌵|cactus|cactus|仙人掌
🌻|sunflower|tournesol|向日葵
🌹|rose|rose|玫瑰
🌴|palm tree|palmier|棕榈树`,
    Things: `⚽|ball|ballon|球
📚|book|livre|书
🧸|teddy bear,teddy|nounours|泰迪熊
🧩|puzzle|puzzle|拼图
🪁|kite|cerf-volant|风筝
🪀|yoyo|yoyo|悠悠球
🎈|balloon|ballon de baudruche|气球
🎁|gift,present|cadeau|礼物
🎨|paint|peinture|颜料
🖍️|crayon|crayon de cire|蜡笔
✏️|pencil|crayon|铅笔
📝|paper|papier|纸
🪑|chair|chaise|椅子
🛏️|bed|lit|床
🚪|door|porte|门
🪟|window|fenêtre|窗户
🏠|house,home|maison|房子
🏫|school|école|学校
🚗|car|voiture|汽车
🚌|bus|bus|公共汽车
🚂|train|train|火车
🚲|bicycle,bike|vélo|自行车
✈️|airplane,plane|avion|飞机
🚁|helicopter|hélicoptère|直升机
🚀|rocket|fusée|火箭
⛵|boat|bateau|船
🚒|fire engine|camion de pompiers|消防车
🚑|ambulance|ambulance|救护车
🚜|tractor|tracteur|拖拉机
🚚|truck|camion|卡车
🤖|robot|robot|机器人
👑|crown|couronne|王冠
🔑|key|clé|钥匙
🕰️|clock|horloge|时钟
💡|lamp|lampe|灯
🪥|toothbrush|brosse à dents|牙刷
🧼|soap|savon|肥皂
🛁|bath|bain|洗澡
🧦|socks|chaussettes|袜子
👟|shoes|chaussures|鞋子
👕|shirt|chemise|衬衫
👖|pants,trousers|pantalon|裤子
👗|dress|robe|裙子
🧢|hat|chapeau|帽子
🧥|coat|manteau|外套
☂️|umbrella|parapluie|雨伞
🥄|spoon|cuillère|勺子
🍴|fork|fourchette|叉子
🍽️|plate|assiette|盘子
☕|cup|tasse|杯子
🎹|piano|piano|钢琴
🥁|drum|tambour|鼓
🎸|guitar|guitare|吉他
🔔|bell|cloche|铃铛
📷|camera|appareil photo|相机
🛝|slide|toboggan|滑梯
🛴|scooter|trottinette|滑板车`,
    People: `👶|baby|bébé|宝宝
👩|mother,mom,mummy|maman|妈妈
👨|father,dad,daddy|papa|爸爸
👵|grandmother,grandma|mamie|奶奶
👴|grandfather,grandpa|papi|爷爷
👧|girl|fille|女孩
👦|boy|garçon|男孩
🧑‍🤝‍🧑|friend|ami|朋友
👋|hand|main|手
🦶|foot|pied|脚
👁️|eye|œil|眼睛
👂|ear|oreille|耳朵
👃|nose|nez|鼻子
👄|mouth|bouche|嘴巴
🦷|tooth|dent|牙齿
💇|hair|cheveux|头发
🧠|head|tête|头
🦵|leg|jambe|腿
💪|arm|bras|胳膊
😊|happy|heureux|开心
😢|sad|triste|难过
😠|angry|fâché|生气
😴|sleepy|fatigué|困了
😮|surprised|surpris|惊讶
❤️|love|amour|爱
🤗|hug|câlin|拥抱
👏|clap|applaudir|拍手
👋|hello|bonjour|你好
👋|goodbye,bye|au revoir|再见
🙏|thank you,thanks|merci|谢谢
🙏|please|s'il vous plaît|请
✅|yes|oui|是
❌|no|non|不
🏃|run|courir|跑
🚶|walk|marcher|走
🦘|jump|sauter|跳
💃|dance|danser|跳舞
🎵|sing|chanter|唱歌
😴|sleep|dormir|睡觉
🍽️|eat|manger|吃
🥤|drink|boire|喝
📖|read|lire|读
✍️|write|écrire|写
🛝|play|jouer|玩
👀|look|regarder|看
👂|listen|écouter|听
🪑|sit|s'asseoir|坐
🧍|stand|se lever|站
👐|open|ouvrir|打开
🚪|close|fermer|关上
🧼|wash|laver|洗
🤝|help|aider|帮助`,
    Colors: `🔴|red|rouge|红色
🟠|orange color|orange|橙色
🟡|yellow|jaune|黄色
🟢|green|vert|绿色
🔵|blue|bleu|蓝色
🟣|purple|violet|紫色
🩷|pink|rose|粉红色
🟤|brown|marron|棕色
⚫|black|noir|黑色
⚪|white|blanc|白色
🩶|gray,grey|gris|灰色
🔵|circle|cercle|圆形
🟨|square|carré|正方形
🔺|triangle|triangle|三角形
🟦|rectangle|rectangle|长方形
❤️|heart|cœur|心
⬆️|up|haut|上
⬇️|down|bas|下
⬅️|left|gauche|左
➡️|right|droite|右
🐘|big|grand|大
🐭|small|petit|小
🐇|fast|rapide|快
🐌|slow|lent|慢
🌡️|hot|chaud|热
🧊|cold|froid|冷
☀️|day|jour|白天
🌃|night|nuit|夜晚
🌅|morning|matin|早上
🌇|evening|soir|晚上`,
    Phrases: `👋|good morning|bonjour|早上好
🌙|good night|bonne nuit|晚安
😊|how are you|comment ça va|你好吗
😊|I am happy|je suis heureux|我很开心
❤️|I love you|je t’aime|我爱你
🙏|you are welcome|de rien|不客气
🙏|sorry|pardon|对不起
🆘|help me|aide-moi|帮帮我
🧸|my toy|mon jouet|我的玩具
👶|my name is|je m’appelle|我叫
💧|I want water|je veux de l’eau|我要喝水
🍽️|I am hungry|j’ai faim|我饿了
😴|I am tired|je suis fatigué|我累了
🥤|I am thirsty|j’ai soif|我渴了
🛝|let us play|jouons|我们一起玩
🪑|sit down|assieds-toi|坐下
🧍|stand up|lève-toi|站起来
👐|open the door|ouvre la porte|打开门
🧼|wash your hands|lave tes mains|洗手
🌟|well done|bravo|做得好
🌈|beautiful|beau|漂亮
🧑‍🤝‍🧑|together|ensemble|一起
🔁|again|encore|再来一次
⏳|wait|attends|等一下
🛑|stop|arrête|停
🏁|go|vas-y|走吧
💤|quiet|silence|安静
🎂|happy birthday|joyeux anniversaire|生日快乐
🧧|happy new year|bonne année|新年快乐
👋|see you soon|à bientôt|回头见
🥰|welcome|bienvenue|欢迎
`,
    More: `🐦|quail|caille|鹌鹑
🐦|nightingale|rossignol|夜莺
🦅|vulture|vautour|秃鹫
🩻|xray|radiographie|X光
🎼|xylophone|xylophone|木琴
🦎|newt|triton|蝾螈
🦬|yak|yack|牦牛
🎠|carousel|manège|旋转木马
🎡|ferris wheel|grande roue|摩天轮
🚦|traffic light|feu de circulation|红绿灯
⛺|tent|tente|帐篷
🏰|castle|château|城堡
🧱|block|bloc|积木
🏗️|crane|grue|起重机
🛒|shopping cart|chariot|购物车
🛞|wheel|roue|轮子
🎒|backpack|sac à dos|书包
🧤|gloves|gants|手套
🧣|scarf|écharpe|围巾`,
    Numbers: `0️⃣|zero|zéro|零
1️⃣|one|un|一
2️⃣|two|deux|二
3️⃣|three|trois|三
4️⃣|four|quatre|四
5️⃣|five|cinq|五
6️⃣|six|six|六
7️⃣|seven|sept|七
8️⃣|eight|huit|八
9️⃣|nine|neuf|九
🔟|ten|dix|十
🔢|eleven|onze|十一
🔢|twelve|douze|十二
🔢|thirteen|treize|十三
🔢|fourteen|quatorze|十四
🔢|fifteen|quinze|十五
🔢|sixteen|seize|十六
🔢|seventeen|dix-sept|十七
🔢|eighteen|dix-huit|十八
🔢|nineteen|dix-neuf|十九
🔢|twenty|vingt|二十`,
  };
  const extraGroups = {
    Animals:
      "🐕|puppy|chiot|小狗\n🐈|kitten|chaton|小猫\n🐣|chick|poussin|小鸡\n🐎|pony|poney|小马\n🫏|donkey|âne|驴\n🫎|moose|élan|驼鹿\n🦙|llama|lama|美洲驼\n🦝|raccoon|raton laveur|浣熊\n🦨|skunk|moufette|臭鼬\n🦡|badger|blaireau|獾\n🦍|gorilla|gorille|大猩猩\n🦧|orangutan|orang-outan|红毛猩猩\n🪿|goose|oie|鹅\n🦪|oyster|huître|牡蛎\n🦐|shrimp|crevette|虾\n🦑|squid|calmar|鱿鱼\n🪸|coral|corail|珊瑚\n🕷️|spider|araignée|蜘蛛\n🕸️|spider web|toile d’araignée|蜘蛛网\n🪲|beetle|scarabée|甲虫\n🦟|mosquito|moustique|蚊子\n🪰|fly|mouche|苍蝇\n🦂|scorpion|scorpion|蝎子\n🪶|feather|plume|羽毛\n🐾|paw|patte|爪子\n🪺|nest|nid|鸟巢\n🦴|bone|os|骨头\n🦕|dinosaur|dinosaure|恐龙",
    Food: "🍈|melon|melon|甜瓜\n🫒|olive|olive|橄榄\n🍆|eggplant,aubergine|aubergine|茄子\n🫑|bell pepper|poivron|甜椒\n🧅|onion|oignon|洋葱\n🧄|garlic|ail|大蒜\n🫚|ginger|gingembre|生姜\n🍠|sweet potato|patate douce|红薯\n🥜|peanut|cacahuète|花生\n🌰|chestnut|châtaigne|栗子\n🫘|beans|haricots|豆子\n🥐|croissant|croissant|牛角面包\n🥖|baguette|baguette|法棍面包\n🥨|pretzel|bretzel|椒盐卷饼\n🥯|bagel|bagel|贝果\n🥞|pancake|crêpe épaisse|松饼\n🧇|waffle|gaufre|华夫饼\n🧈|butter|beurre|黄油\n🥗|salad|salade|沙拉\n🥘|stew|ragoût|炖菜\n🍝|pasta|pâtes|意大利面\n🍣|sushi|sushi|寿司\n🍙|rice ball|boulette de riz|饭团\n🍤|fried shrimp|crevette frite|炸虾\n🍿|popcorn|pop-corn|爆米花\n🧁|cupcake|petit gâteau|纸杯蛋糕\n🥧|pie|tarte|馅饼\n🍫|chocolate|chocolat|巧克力\n🍬|candy|bonbon|糖果\n🍭|lollipop|sucette|棒棒糖\n🫖|tea|thé|茶\n🧊|ice|glaçon|冰块\n🧂|salt|sel|盐\n🥣|breakfast|petit déjeuner|早餐\n🍱|lunch|déjeuner|午餐\n🍽️|dinner|dîner|晚餐\n🍎|snack|goûter|点心\n🍋|sour|acide|酸\n🍯|sweet|sucré|甜\n🧂|salty|salé|咸",
    Home: "🛋️|sofa,couch|canapé|沙发\n🪞|mirror|miroir|镜子\n🧺|basket|panier|篮子\n🪣|bucket|seau|水桶\n🧹|broom|balai|扫帚\n🧽|sponge|éponge|海绵\n🧴|shampoo|shampoing|洗发水\n🧻|toilet paper|papier toilette|卫生纸\n🚽|toilet|toilettes|马桶\n🚿|shower|douche|淋浴\n🛁|bathtub|baignoire|浴缸\n🛏️|pillow|oreiller|枕头\n🛏️|blanket|couverture|毯子\n🪥|toothpaste|dentifrice|牙膏\n🪮|comb|peigne|梳子\n🧷|safety pin|épingle de sûreté|安全别针\n🧵|thread|fil|线\n🪡|needle|aiguille|针\n✂️|scissors|ciseaux|剪刀\n📦|box|boîte|盒子\n🗑️|trash can,bin|poubelle|垃圾桶\n📺|television,tv|télévision|电视\n📻|radio|radio|收音机\n☎️|telephone,phone|téléphone|电话\n💻|computer|ordinateur|电脑\n⌨️|keyboard|clavier|键盘\n🔋|battery|pile|电池\n🔦|flashlight,torch|lampe de poche|手电筒\n🕯️|candle|bougie|蜡烛\n🧯|fire extinguisher|extincteur|灭火器\n🪴|houseplant|plante d’intérieur|盆栽\n🖼️|painting|tableau|画\n🧊|refrigerator,fridge|réfrigérateur|冰箱\n🧺|laundry|linge|待洗的衣服\n🪑|table|table|桌子\n🛌|bedroom|chambre|卧室\n🍳|kitchen|cuisine|厨房\n🛁|bathroom|salle de bains|浴室\n🛋️|living room|salon|客厅\n🪜|ladder|échelle|梯子",
    Places:
      "🏥|hospital|hôpital|医院\n🏪|shop,store|magasin|商店\n📚|library|bibliothèque|图书馆\n🏤|post office|bureau de poste|邮局\n🏦|bank|banque|银行\n🏨|hotel|hôtel|酒店\n🏭|factory|usine|工厂\n🏟️|stadium|stade|体育场\n🎪|circus|cirque|马戏团\n🎭|theater,theatre|théâtre|剧院\n🖼️|museum|musée|博物馆\n🦁|zoo|zoo|动物园\n🐄|farm|ferme|农场\n🌷|garden|jardin|花园\n🌳|park|parc|公园\n🛝|playground|aire de jeux|游乐场\n🏊|swimming pool|piscine|游泳池\n🍽️|restaurant|restaurant|餐厅\n🥖|bakery|boulangerie|面包店\n✈️|airport|aéroport|机场\n🚉|train station|gare|火车站\n🚏|bus stop|arrêt de bus|公交车站\n🛣️|road|route|道路\n🌉|bridge|pont|桥\n🏝️|island|île|岛\n🏜️|desert|désert|沙漠\n🌲|forest|forêt|森林\n🌋|volcano|volcan|火山\n🏕️|campsite|camping|露营地\n🏘️|village|village|村庄",
    Actions:
      "🏊|swim|nager|游泳\n🚲|ride a bicycle|faire du vélo|骑自行车\n🧗|climb|grimper|攀爬\n🛝|slide down|glisser|滑下来\n🤸|roll|rouler|打滚\n🦶|kick|donner un coup de pied|踢\n🤲|catch|attraper|接住\n🤾|throw|lancer|扔\n🫷|push|pousser|推\n🪢|pull|tirer|拉\n🧱|build|construire|建造\n🎨|draw|dessiner|画画\n✂️|cut|couper|剪\n🧩|match|associer|配对\n🔢|count|compter|数数\n🔎|find|trouver|找到\n🫣|hide|se cacher|躲藏\n🤝|share|partager|分享\n🎁|give|donner|给\n🫴|take|prendre|拿\n🤔|think|réfléchir|思考\n🧠|remember|se souvenir|记住\n📖|learn|apprendre|学习\n❓|ask|demander|问\n💬|answer|répondre|回答\n😁|smile|sourire|微笑\n😂|laugh|rire|笑\n😭|cry|pleurer|哭\n🤫|whisper|chuchoter|小声说\n📣|shout|crier|大声喊\n👃|smell|sentir|闻\n😋|taste|goûter|尝\n👆|touch|toucher|摸\n🧹|clean|nettoyer|打扫\n🧺|tidy up|ranger|收拾\n👕|get dressed|s’habiller|穿衣服\n🪥|brush your teeth|brosse-toi les dents|刷牙\n😴|go to bed|va te coucher|上床睡觉\n🌅|wake up|réveille-toi|醒来\n👞|put on your shoes|mets tes chaussures|穿鞋",
    Feelings:
      "🤩|excited|enthousiaste|兴奋\n😌|calm|calme|平静\n😨|scared|effrayé|害怕\n😟|worried|inquiet|担心\n😳|shy|timide|害羞\n😤|frustrated|frustré|沮丧\n😎|proud|fier|自豪\n🥱|bored|ennuyé|无聊\n🤔|curious|curieux|好奇\n🥰|kind|gentil|友善\n🦁|brave|courageux|勇敢\n🤒|sick|malade|生病\n😌|comfortable|à l’aise|舒服\n🤕|hurt|blessé|受伤\n🥶|freezing|gelé|冷极了\n🥵|too hot|trop chaud|太热了\n😋|delicious|délicieux|好吃\n🥰|gentle|doux|温柔\n🤝|patient|patient|有耐心\n😊|safe|en sécurité|安全",
    "Weather and time":
      "🌤️|sunny|ensoleillé|晴朗\n☁️|cloudy|nuageux|多云\n🌧️|rainy|pluvieux|下雨\n💨|windy|venteux|有风\n🌫️|fog|brouillard|雾\n⚡|lightning|éclair|闪电\n🌩️|thunder|tonnerre|雷\n⛈️|storm|orage|暴风雨\n💦|puddle|flaque|水坑\n☃️|snowman|bonhomme de neige|雪人\n🌡️|temperature|température|温度\n🌱|spring|printemps|春天\n🏖️|summer|été|夏天\n🍂|autumn,fall|automne|秋天\n⛄|winter|hiver|冬天\n📅|today|aujourd’hui|今天\n📅|tomorrow|demain|明天\n📅|yesterday|hier|昨天\n📆|week|semaine|星期\n🗓️|month|mois|月\n🎆|year|année|年\n⏰|hour|heure|小时\n⏱️|minute|minute|分钟\n🌞|afternoon|après-midi|下午\n🕛|noon|midi|中午",
    People:
      "👧|sister|sœur|姐妹\n👦|brother|frère|兄弟\n👩|aunt|tante|阿姨\n👨|uncle|oncle|叔叔\n🧑‍🤝‍🧑|cousin|cousin|堂亲\n👨‍👩‍👧|family|famille|家人\n🧑‍🏫|teacher|enseignant|老师\n🧑‍⚕️|doctor|médecin|医生\n👩‍⚕️|nurse|infirmière|护士\n🧑‍🚒|firefighter|pompier|消防员\n👮|police officer|agent de police|警察\n🧑‍🍳|chef,cook|cuisinier|厨师\n🧑‍🌾|farmer|agriculteur|农民\n🧑‍🔧|mechanic|mécanicien|机械师\n🧑‍🎨|artist|artiste|艺术家\n🧑‍🚀|astronaut|astronaute|宇航员\n🧑‍✈️|pilot|pilote|飞行员\n🧑‍🔬|scientist|scientifique|科学家\n🧑‍🚒|helper|personne qui aide|帮手\n👷|builder|ouvrier du bâtiment|建筑工人",
    Phrases:
      "💬|what is this|qu’est-ce que c’est|这是什么\n📍|where is it|où est-ce|在哪里\n👋|come here|viens ici|过来\n🤝|your turn|à ton tour|轮到你了\n🙋|my turn|à mon tour|轮到我了\n🧩|try again|essaie encore|再试一次\n👐|all done|c’est fini|做完了\n👍|I can do it|je peux le faire|我能做到\n🤝|let me help|laisse-moi t’aider|让我帮你\n❤️|I missed you|tu m’as manqué|我想你了\n🍽️|more please|encore s’il te plaît|请再给我一点\n🛑|no thank you|non merci|不用了谢谢\n🧸|can I play|est-ce que je peux jouer|我可以玩吗\n🪑|please sit down|assieds-toi s’il te plaît|请坐\n🐢|slow down|ralentis|慢一点\n🫧|be gentle|sois doux|轻一点\n👂|listen carefully|écoute bien|仔细听\n👀|look at this|regarde ça|看这个\n🎈|have fun|amuse-toi bien|玩得开心\n👋|see you tomorrow|à demain|明天见",
  };
  for (const [category, data] of Object.entries(extraGroups))
    groups[category] = groups[category] ? groups[category] + "\n" + data : data;
  groups["Explore & investigate"] = `🔬|microscope slide|lame de microscope|载玻片
🔭|eyepiece|oculaire|目镜
🧲|magnetic pole|pôle magnétique|磁极
🪞|reflection|réflexion|反射
🌈|spectrum|spectre|光谱
🌡️|temperature reading|relevé de température|温度读数
⏱️|time interval|intervalle de temps|时间间隔
📏|measurement|mesure|测量
⚖️|counterweight|contrepoids|配重
🪵|beam|poutre|横梁
🌉|bridge deck|tablier de pont|桥面
🏗️|support column|colonne de soutien|支柱
🛞|axle|essieu|车轴
🧱|foundation|fondation|地基
🪜|rung|barreau|梯级
🌱|seedling|plantule|幼苗
🍃|leaf vein|nervure de feuille|叶脉
🌵|spine|épine|刺
🍄|fungus|champignon|真菌
🌷|petal|pétale|花瓣
🌻|pollen|pollen|花粉
🐛|larva|larve|幼虫
🦋|life cycle|cycle de vie|生命周期
🐚|spiral|spirale|螺旋
🫁|lung|poumon|肺
🫀|heartbeat|battement de cœur|心跳
🦴|skeleton|squelette|骨骼
🩻|radiograph|radiographie|X光片
🧠|memory|mémoire|记忆
🖥️|display screen|écran d’affichage|显示屏
⌨️|space bar|barre d’espace|空格键
🖱️|mouse pointer|pointeur de souris|鼠标指针
🔌|connector|connecteur|连接器
📡|signal|signal|信号
📂|directory|répertoire|目录
📨|message|message|消息
🗃️|index card|fiche|索引卡
🕸️|network|réseau|网络
🧩|pattern|motif|图案
📐|right angle|angle droit|直角
🔺|vertex|sommet|顶点
🟪|square face|face carrée|正方形面
🎲|cube|cube|立方体
⚪|sphere|sphère|球体
🪙|diameter|diamètre|直径
🎼|staff|portée|五线谱
🎻|bow|archet|琴弓
🎹|piano key|touche de piano|琴键
🥁|drumhead|peau de tambour|鼓面
📖|paragraph|paragraphe|段落
📝|draft|brouillon|草稿
💬|dialogue|dialogue|对话
📚|source|source|资料来源
🔎|observation|observation|观察
🏛️|courtroom|salle d’audience|法庭
📜|written rule|règle écrite|书面规则
💡|prediction|prévision|预测`;
  const words = Object.entries(groups).flatMap(([category, data]) =>
    data
      .trim()
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => {
        const [emoji, aliases, fr, zh] = line.split("|");
        return {
          emoji,
          en: aliases.split(",")[0],
          aliases: aliases.split(","),
          fr,
          zh,
          category,
        };
      }),
  );
  words
    .filter((w) => w.category === "Numbers")
    .forEach((w, i) => w.aliases.push(String(i)));
  const CORE_COUNT = words.length;
  const extendedUrl =
    typeof document !== "undefined" && document.currentScript?.src
      ? new URL("./vocabulary-extended.json", document.currentScript.src).href
      : "../assets/vocabulary-extended.json";
  const normalize = (text) =>
    String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’]/g, "'")
      .trim();
  const normalizeFast = (text) => {
    const s = String(text || "");
    if (!/[^\x00-\x7f]/.test(s)) return s.toLowerCase().trim();
    return normalize(s);
  };
  const pinyinCache = new Map();
  const pinyin = (text) => {
    const key = String(text || "");
    if (!key) return "";
    const cached = pinyinCache.get(key);
    if (cached !== undefined) return cached;
    const val = window.pinyinPro ? pinyinPro.pinyin(key) : "";
    if (val) pinyinCache.set(key, val);
    return val;
  };
  const normMap = new WeakMap();
  const favKeyMap = new WeakMap();
  const getNorm = (w) => {
    let entry = normMap.get(w);
    if (!entry) {
      const nEn = normalizeFast(w.en);
      const nFr = normalizeFast(w.fr);
      const nZh = String(w.zh || "").trim();
      const nAliases = (w.aliases || [w.en]).map(normalizeFast);
      const pyRaw = w.pinyin || "";
      const nPy = pyRaw ? normalizeFast(pyRaw) : "";
      entry = {
        en: nEn,
        fr: nFr,
        zh: nZh,
        py: nPy,
        pyCompact: nPy ? nPy.replace(/\s+/g, "") : "",
        aliases: nAliases,
      };
      normMap.set(w, entry);
    }
    return entry;
  };
  const getNormPy = (w) => {
    const entry = getNorm(w);
    if (!entry.py && w.zh) {
      const pyRaw = w.pinyin || pinyin(w.zh);
      entry.py = normalizeFast(pyRaw);
      entry.pyCompact = entry.py.replace(/\s+/g, "");
    }
    return entry.py;
  };
  const favKey = (w) => {
    if (!w) return "";
    return favKeyMap.get(w) || (w.en + "|" + w.zh);
  };
  // Build indexes once; pinyin & normalized forms are cached rather than repeated per keystroke.
  const wordIndex = new Map();
  const pinyinIndex = new Map();
  const letterBuckets = {
    en: new Map(),
    fr: new Map(),
    zh: new Map(),
  };
  const add = (index, key, word) => {
    if (!key) return;
    let matches = index.get(key);
    if (!matches) {
      matches = [word];
      index.set(key, matches);
    } else if (!matches.includes(word)) {
      matches.push(word);
    }
  };
  const addLetter = (langKey, firstChar, word) => {
    if (!firstChar) return;
    const bucketMap = letterBuckets[langKey];
    let list = bucketMap.get(firstChar);
    if (!list) {
      list = [word];
      bucketMap.set(firstChar, list);
    } else {
      list.push(word);
    }
  };
  for (let i = 0; i < CORE_COUNT; i++) {
    const w = words[i];
    favKeyMap.set(w, w.en);
    const n = getNorm(w);
    n.aliases.forEach((a) => add(wordIndex, a, w));
    add(wordIndex, n.fr, w);
    add(wordIndex, n.zh, w);
  }
  let pinyinReady = false;
  let lettersReady = false;
  function ensureCorePinyinIndexed() {
    if (pinyinReady) return;
    pinyinReady = true;
    for (let i = 0; i < CORE_COUNT; i++) {
      const w = words[i];
      add(pinyinIndex, getNormPy(w).replace(/\s+/g, ""), w);
    }
  }
  function ensureCoreLettersIndexed() {
    if (lettersReady) return;
    lettersReady = true;
    for (let i = 0; i < CORE_COUNT; i++) {
      const w = words[i];
      const n = getNorm(w);
      if (n.en) addLetter("en", n.en[0], w);
      if (n.fr) addLetter("fr", n.fr[0], w);
      const py = getNormPy(w);
      if (py) addLetter("zh", py[0], w);
    }
  }
  function lookup(text) {
    return wordIndex.get(normalize(text).replace(/[.!?。！？]+$/, "")) || [];
  }
  function lookupPinyin(text) {
    ensureCorePinyinIndexed();
    return (
      pinyinIndex.get(
        normalize(text).replace(/[1-5]/g, "").replace(/\s/g, ""),
      ) || []
    );
  }
  function byLetter(letterChar, langCode = "en") {
    const n = normalizeFast(letterChar);
    if (!n) return [];
    const key = langCode === "fr" || langCode === "zh" ? langCode : "en";
    if (n.length === 1) {
      ensureCoreLettersIndexed();
      return letterBuckets[key].get(n) || [];
    }
    return words.filter((w) => {
      const str = key === "zh" ? getNormPy(w) : getNorm(w)[key];
      return str.startsWith(n);
    });
  }
  function search(query, filterFn) {
    const n = normalizeFast(query);
    if (!n) return filterFn ? words.filter(filterFn) : words.slice();
    const isAscii = !/[^\x00-\x7f]/.test(n);
    if (isAscii) ensureCorePinyinIndexed();
    const nCompact = n.replace(/[1-5\s]+/g, "");
    const out = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (filterFn && !filterFn(w)) continue;
      const norm = getNorm(w);
      let hit =
        norm.fr.includes(n) ||
        norm.zh.includes(n) ||
        (isAscii &&
          (norm.py.includes(n) ||
            (nCompact.length >= 2 && norm.pyCompact.includes(nCompact))));
      if (!hit) {
        for (let j = 0; j < norm.aliases.length; j++) {
          if (norm.aliases[j].includes(n)) {
            hit = true;
            break;
          }
        }
      }
      if (hit) out.push(w);
    }
    return out;
  }
  let extendedLoaded = false;
  let extendedPromise = null;
  function loadExtended() {
    if (extendedLoaded) return Promise.resolve(words);
    if (extendedPromise) return extendedPromise;
    extendedPromise = fetch(extendedUrl)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch extended vocabulary");
        return res.json();
      })
      .then((payload) => {
        if (extendedLoaded) return words;
        const cats = Array.isArray(payload?.categories)
          ? payload.categories
          : Object.keys(groups);
        const entries = Array.isArray(payload?.entries) ? payload.entries : [];
        ensureCorePinyinIndexed();
        ensureCoreLettersIndexed();
        for (let i = 0; i < entries.length; i++) {
          const row = entries[i];
          const [catIdx, emoji, en, fr, zh, py] = row;
          const category = cats[catIdx] || "More";
          const w = {
            emoji,
            en,
            aliases: [en],
            fr,
            zh,
            category,
            pinyin: py,
          };
          if (py && !pinyinCache.has(zh)) pinyinCache.set(zh, py);
          const nEn = normalizeFast(en);
          const nFr = normalizeFast(fr);
          const nZh = String(zh || "").trim();
          const nPy = normalizeFast(py);
          const nPyCompact = nPy ? nPy.replace(/\s+/g, "") : "";
          favKeyMap.set(w, en + "|" + zh);
          normMap.set(w, {
            en: nEn,
            fr: nFr,
            zh: nZh,
            py: nPy,
            pyCompact: nPyCompact,
            aliases: [nEn],
          });
          words.push(w);
          add(wordIndex, nEn, w);
          add(wordIndex, nFr, w);
          add(wordIndex, nZh, w);
          if (nPy) {
            add(pinyinIndex, nPyCompact, w);
            addLetter("zh", nPy[0], w);
          }
          if (nEn) addLetter("en", nEn[0], w);
          if (nFr) addLetter("fr", nFr[0], w);
        }
        extendedLoaded = true;
        if (typeof document !== "undefined") {
          document.dispatchEvent(
            new CustomEvent("babyvocabularyextended", {
              detail: { total: words.length, added: entries.length },
            }),
          );
        }
        return words;
      })
      .catch(() => {
        extendedPromise = null;
        return words;
      });
    return extendedPromise;
  }
  function detect(text, fallback = "en") {
    if (/\p{Script=Han}/u.test(text)) return "zh";
    const hits = lookup(text);
    const en = hits.some((w) =>
      w.aliases.some((a) => normalize(a) === normalize(text)),
    );
    const fr = hits.some((w) => normalize(w.fr) === normalize(text));
    if (fr && !en) return "fr";
    if (en && !fr) return "en";
    if (/[àâçéèêëîïôùûüœ]/i.test(text)) return "fr";
    return fallback;
  }
  return {
    words,
    categories: Object.keys(groups),
    lookup,
    lookupPinyin,
    byLetter,
    search,
    favKey,
    loadExtended,
    get extendedLoaded() {
      return extendedLoaded;
    },
    normalize,
    pinyin,
    detect,
  };
})();
