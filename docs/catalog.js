export const FLOW_VERSION = 3;
export const ASSET_VERSION = 'word-garden-v5-levels';
export const CONTENT_VERSION = 'word-levels-v1';
export const CURRICULUM_VERSION = 1;
export const AUDIO_VERSION = 5;

const BASE_TOPICS = [
  {
    id: 'numbers', title: '数字小花园', subtitle: '从 one 到 ten', badge: '1 2 3',
    goal: '分三站认识 1—10 的英语名称，听名字找到相应数字与数量图。',
    homeActivity: '从本次学过的数字中任选两三个，用积木或数量卡表示即可，不必一次备齐 1—10。先核对数量，观察时说对应英文请求，不指答案。这是数字名称识别，不是完整数概念或计算测验。',
    words: [
      { id: 'one', label: 'one', cn: '一', prompt: 'Find one.', intro: 'One.', audioWord: 'One.' },
      { id: 'two', label: 'two', cn: '二', prompt: 'Find two.', intro: 'Two.', audioWord: 'Two.' },
      { id: 'three', label: 'three', cn: '三', prompt: 'Find three.', intro: 'Three.', audioWord: 'Three.' },
      { id: 'four', label: 'four', cn: '四', prompt: 'Find four.', intro: 'Four.', audioWord: 'Four.' },
      { id: 'five', label: 'five', cn: '五', prompt: 'Find five.', intro: 'Five.', audioWord: 'Five.' },
      { id: 'six', label: 'six', cn: '六', prompt: 'Find six.', intro: 'Six.', audioWord: 'Six.' },
      { id: 'seven', label: 'seven', cn: '七', prompt: 'Find seven.', intro: 'Seven.', audioWord: 'Seven.' },
      { id: 'eight', label: 'eight', cn: '八', prompt: 'Find eight.', intro: 'Eight.', audioWord: 'Eight.' },
      { id: 'nine', label: 'nine', cn: '九', prompt: 'Find nine.', intro: 'Nine.', audioWord: 'Nine.' },
      { id: 'ten', label: 'ten', cn: '十', prompt: 'Find ten.', intro: 'Ten.', audioWord: 'Ten.' },
    ],
  },
  {
    id: 'letters', title: '字母小伙伴', subtitle: '认识 Aa—Jj', badge: 'Aa',
    goal: '分三站认识 Aa—Jj 的十个字母名称，听名字找到对应字母。',
    homeActivity: '从本次学过的字母中任选两三个，写在纸上并换一下排列，再读对应英文请求。不必一次准备十张卡。这里只练字母名称，不把字母名当成自然拼读中的音。',
    words: [
      { id: 'letter-a', label: 'Aa', cn: '字母 A', prompt: 'Find the letter A.', intro: 'The letter A.', audioWord: 'The letter A.' },
      { id: 'letter-b', label: 'Bb', cn: '字母 B', prompt: 'Find the letter B.', intro: 'The letter B.', audioWord: 'The letter B.' },
      { id: 'letter-c', label: 'Cc', cn: '字母 C', prompt: 'Find the letter C.', intro: 'The letter C.', audioWord: 'The letter C.' },
      { id: 'letter-d', label: 'Dd', cn: '字母 D', prompt: 'Find the letter D.', intro: 'The letter D.', audioWord: 'The letter D.' },
      { id: 'letter-e', label: 'Ee', cn: '字母 E', prompt: 'Find the letter E.', intro: 'The letter E.', audioWord: 'The letter E.' },
      { id: 'letter-f', label: 'Ff', cn: '字母 F', prompt: 'Find the letter F.', intro: 'The letter F.', audioWord: 'The letter F.' },
      { id: 'letter-g', label: 'Gg', cn: '字母 G', prompt: 'Find the letter G.', intro: 'The letter G.', audioWord: 'The letter G.' },
      { id: 'letter-h', label: 'Hh', cn: '字母 H', prompt: 'Find the letter H.', intro: 'The letter H.', audioWord: 'The letter H.' },
      { id: 'letter-i', label: 'Ii', cn: '字母 I', prompt: 'Find the letter I.', intro: 'The letter I.', audioWord: 'The letter I.' },
      { id: 'letter-j', label: 'Jj', cn: '字母 J', prompt: 'Find the letter J.', intro: 'The letter J.', audioWord: 'The letter J.' },
    ],
  },
  {
    id: 'colors', title: '颜色魔法盒', subtitle: '十种颜色，慢慢认识', badge: 'color',
    goal: '分三站认识十个颜色名称，听英文找到对应的同形色块。',
    homeActivity: '从学过的颜色中选两三种，使用形状相同的纸片，避免只凭形状猜答案。不必一次备齐十色。改变排列，说对应英文请求；观察后再一起找同色物品。',
    words: [
      { id: 'red', label: 'red', cn: '红色', prompt: 'Find red.', intro: 'This is red.', audioWord: 'Red.' },
      { id: 'yellow', label: 'yellow', cn: '黄色', prompt: 'Find yellow.', intro: 'This is yellow.', audioWord: 'Yellow.' },
      { id: 'blue', label: 'blue', cn: '蓝色', prompt: 'Find blue.', intro: 'This is blue.', audioWord: 'Blue.' },
      { id: 'green', label: 'green', cn: '绿色', prompt: 'Find green.', intro: 'This is green.', audioWord: 'Green.' },
      { id: 'orange-color', label: 'orange', cn: '橙色', prompt: 'Find orange.', intro: 'This is orange.', audioWord: 'Orange.' },
      { id: 'purple', label: 'purple', cn: '紫色', prompt: 'Find purple.', intro: 'This is purple.', audioWord: 'Purple.' },
      { id: 'pink', label: 'pink', cn: '粉色', prompt: 'Find pink.', intro: 'This is pink.', audioWord: 'Pink.' },
      { id: 'black', label: 'black', cn: '黑色', prompt: 'Find black.', intro: 'This is black.', audioWord: 'Black.' },
      { id: 'white', label: 'white', cn: '白色', prompt: 'Find white.', intro: 'This is white.', audioWord: 'White.' },
      { id: 'brown', label: 'brown', cn: '棕色', prompt: 'Find brown.', intro: 'This is brown.', audioWord: 'Brown.' },
    ],
  },
  {
    id: 'family', title: '亲亲家人', subtitle: '十个称呼，放进关系里', badge: 'family',
    goal: '分三站认识十个常用家庭称呼，在具体人物关系中理解并对应图卡。',
    homeActivity: '只选适合自己家庭的两三个称呼，用绘画或离线照片先讲清人物与谁的关系，再读英文请求。grandma 可指奶奶或外婆，cousin 不限定性别或长幼。无需上传照片，也不必备齐十种成员；陌生人的外貌不能证明亲属关系，缺少情境时选“没有观察”。',
    words: [
      { id: 'mom', label: 'mom', cn: '妈妈', prompt: 'Find Mom.', intro: 'Mom.', audioWord: 'Mom.' },
      { id: 'dad', label: 'dad', cn: '爸爸', prompt: 'Find Dad.', intro: 'Dad.', audioWord: 'Dad.' },
      { id: 'grandma', label: 'grandma', cn: '奶奶 / 外婆', prompt: 'Find Grandma.', intro: 'Grandma.', audioWord: 'Grandma.' },
      { id: 'grandpa', label: 'grandpa', cn: '爷爷 / 外公', prompt: 'Find Grandpa.', intro: 'Grandpa.', audioWord: 'Grandpa.' },
      { id: 'sister', label: 'sister', cn: '姐姐 / 妹妹', prompt: 'Find the sister.', intro: 'Sister.', audioWord: 'Sister.' },
      { id: 'brother', label: 'brother', cn: '哥哥 / 弟弟', prompt: 'Find the brother.', intro: 'Brother.', audioWord: 'Brother.' },
      { id: 'baby', label: 'baby', cn: '宝宝', prompt: 'Find the baby.', intro: 'Baby.', audioWord: 'Baby.' },
      { id: 'aunt', label: 'aunt', cn: '姑姑 / 姨妈等女性长辈', prompt: 'Find the aunt.', intro: 'Aunt.', audioWord: 'Aunt.' },
      { id: 'uncle', label: 'uncle', cn: '叔伯 / 舅舅等男性长辈', prompt: 'Find the uncle.', intro: 'Uncle.', audioWord: 'Uncle.' },
      { id: 'cousin', label: 'cousin', cn: '堂 / 表兄弟姐妹', prompt: 'Find the cousin.', intro: 'Cousin.', audioWord: 'Cousin.' },
    ],
  },
  {
    id: 'toys', title: '玩具野餐', subtitle: '十位玩具朋友', badge: 'toy',
    goal: '分三站认识十种玩具，听到英语请求后找到指定玩具。',
    homeActivity: '从学过的玩具中挑家里已有的两三种，或画图卡，不必备齐十种。请家长说对应英文请求，不翻译、不指向答案，先观察第一次递物再一起玩；没有材料的词选“没有观察”。',
    words: [
      { id: 'ball', label: 'ball', cn: '小球', prompt: 'Give me the ball.', intro: 'This is a ball.', audioWord: 'Ball.' },
      { id: 'car', label: 'car', cn: '小汽车', prompt: 'Give me the car.', intro: 'This is a car.', audioWord: 'Car.' },
      { id: 'duck', label: 'duck', cn: '小鸭子', prompt: 'Give me the duck.', intro: 'This is a duck.', audioWord: 'Duck.' },
      { id: 'doll', label: 'doll', cn: '玩偶', prompt: 'Give me the doll.', intro: 'This is a doll.', audioWord: 'Doll.' },
      { id: 'teddy', label: 'teddy', cn: '泰迪熊', prompt: 'Give me the teddy.', intro: 'This is a teddy.', audioWord: 'Teddy.' },
      { id: 'kite', label: 'kite', cn: '风筝', prompt: 'Give me the kite.', intro: 'This is a kite.', audioWord: 'Kite.' },
      { id: 'blocks', label: 'blocks', cn: '积木', prompt: 'Give me the blocks.', intro: 'These are blocks.', audioWord: 'Blocks.' },
      { id: 'robot', label: 'robot', cn: '机器人', prompt: 'Give me the robot.', intro: 'This is a robot.', audioWord: 'Robot.' },
      { id: 'train', label: 'train', cn: '火车', prompt: 'Give me the train.', intro: 'This is a train.', audioWord: 'Train.' },
      { id: 'puzzle', label: 'puzzle', cn: '拼图', prompt: 'Give me the puzzle.', intro: 'This is a puzzle.', audioWord: 'Puzzle.' },
    ],
  },
  {
    id: 'fruits', title: '水果小派对', subtitle: '十种水果，闻声找图', badge: 'fruit',
    goal: '分三站认识十种水果的英文名称，听请求找到对应水果或图片。',
    homeActivity: '从学过的水果中任选家里已有的两三种，也可用图卡，不必备齐十种或吃水果。每个抽到的词先观察一次，不在第一次反应前翻译或提示；没有观察的词单独保留。',
    words: [
      { id: 'apple', label: 'apple', cn: '苹果', prompt: 'Find the apple.', intro: 'This is an apple.', audioWord: 'Apple.' },
      { id: 'banana', label: 'banana', cn: '香蕉', prompt: 'Find the banana.', intro: 'This is a banana.', audioWord: 'Banana.' },
      { id: 'orange', label: 'orange', cn: '橙子', prompt: 'Find the orange.', intro: 'This is an orange.', audioWord: 'Orange.' },
      { id: 'pear', label: 'pear', cn: '梨', prompt: 'Find the pear.', intro: 'This is a pear.', audioWord: 'Pear.' },
      { id: 'grape', label: 'grape', cn: '葡萄', prompt: 'Find the grape.', intro: 'This is a grape.', audioWord: 'Grape.' },
      { id: 'strawberry', label: 'strawberry', cn: '草莓', prompt: 'Find the strawberry.', intro: 'This is a strawberry.', audioWord: 'Strawberry.' },
      { id: 'watermelon', label: 'watermelon', cn: '西瓜', prompt: 'Find the watermelon.', intro: 'This is a watermelon.', audioWord: 'Watermelon.' },
      { id: 'peach', label: 'peach', cn: '桃子', prompt: 'Find the peach.', intro: 'This is a peach.', audioWord: 'Peach.' },
      { id: 'pineapple', label: 'pineapple', cn: '菠萝', prompt: 'Find the pineapple.', intro: 'This is a pineapple.', audioWord: 'Pineapple.' },
      { id: 'mango', label: 'mango', cn: '芒果', prompt: 'Find the mango.', intro: 'This is a mango.', audioWord: 'Mango.' },
    ],
  },
];

const SECOND_LEVELS = {
  "numbers": {
    "title": "数字 11—20",
    "subtitle": "从 eleven 到 twenty",
    "goal": "分三站认识 11—20 的英语名称，对应数字与数量图。",
    "homeActivity": "从本关已学数字中选两三个，用纸写数字或画对应数量点，不必准备二十件实物。先核对数量，再读英文请求；这里只观察名称识别。",
    "words": [
      {
        "id": "eleven",
        "label": "eleven",
        "cn": "十一",
        "prompt": "Find eleven.",
        "intro": "Eleven.",
        "audioWord": "Eleven."
      },
      {
        "id": "twelve",
        "label": "twelve",
        "cn": "十二",
        "prompt": "Find twelve.",
        "intro": "Twelve.",
        "audioWord": "Twelve."
      },
      {
        "id": "thirteen",
        "label": "thirteen",
        "cn": "十三",
        "prompt": "Find thirteen.",
        "intro": "Thirteen.",
        "audioWord": "Thirteen."
      },
      {
        "id": "fourteen",
        "label": "fourteen",
        "cn": "十四",
        "prompt": "Find fourteen.",
        "intro": "Fourteen.",
        "audioWord": "Fourteen."
      },
      {
        "id": "fifteen",
        "label": "fifteen",
        "cn": "十五",
        "prompt": "Find fifteen.",
        "intro": "Fifteen.",
        "audioWord": "Fifteen."
      },
      {
        "id": "sixteen",
        "label": "sixteen",
        "cn": "十六",
        "prompt": "Find sixteen.",
        "intro": "Sixteen.",
        "audioWord": "Sixteen."
      },
      {
        "id": "seventeen",
        "label": "seventeen",
        "cn": "十七",
        "prompt": "Find seventeen.",
        "intro": "Seventeen.",
        "audioWord": "Seventeen."
      },
      {
        "id": "eighteen",
        "label": "eighteen",
        "cn": "十八",
        "prompt": "Find eighteen.",
        "intro": "Eighteen.",
        "audioWord": "Eighteen."
      },
      {
        "id": "nineteen",
        "label": "nineteen",
        "cn": "十九",
        "prompt": "Find nineteen.",
        "intro": "Nineteen.",
        "audioWord": "Nineteen."
      },
      {
        "id": "twenty",
        "label": "twenty",
        "cn": "二十",
        "prompt": "Find twenty.",
        "intro": "Twenty.",
        "audioWord": "Twenty."
      }
    ]
  },
  "letters": {
    "title": "字母 K—T",
    "subtitle": "继续认识 Kk—Tt",
    "goal": "分三站认识 K—T 的十个字母名称，听名称找到字母。",
    "homeActivity": "任选本关学过的两三个字母写在纸卡上，换排列后说对应请求。只练字母名称，不把它当作自然拼读。",
    "words": [
      {
        "id": "letter-k",
        "label": "Kk",
        "cn": "字母 K",
        "prompt": "Find the letter K.",
        "intro": "The letter K.",
        "audioWord": "The letter K."
      },
      {
        "id": "letter-l",
        "label": "Ll",
        "cn": "字母 L",
        "prompt": "Find the letter L.",
        "intro": "The letter L.",
        "audioWord": "The letter L."
      },
      {
        "id": "letter-m",
        "label": "Mm",
        "cn": "字母 M",
        "prompt": "Find the letter M.",
        "intro": "The letter M.",
        "audioWord": "The letter M."
      },
      {
        "id": "letter-n",
        "label": "Nn",
        "cn": "字母 N",
        "prompt": "Find the letter N.",
        "intro": "The letter N.",
        "audioWord": "The letter N."
      },
      {
        "id": "letter-o",
        "label": "Oo",
        "cn": "字母 O",
        "prompt": "Find the letter O.",
        "intro": "The letter O.",
        "audioWord": "The letter O."
      },
      {
        "id": "letter-p",
        "label": "Pp",
        "cn": "字母 P",
        "prompt": "Find the letter P.",
        "intro": "The letter P.",
        "audioWord": "The letter P."
      },
      {
        "id": "letter-q",
        "label": "Qq",
        "cn": "字母 Q",
        "prompt": "Find the letter Q.",
        "intro": "The letter Q.",
        "audioWord": "The letter Q."
      },
      {
        "id": "letter-r",
        "label": "Rr",
        "cn": "字母 R",
        "prompt": "Find the letter R.",
        "intro": "The letter R.",
        "audioWord": "The letter R."
      },
      {
        "id": "letter-s",
        "label": "Ss",
        "cn": "字母 S",
        "prompt": "Find the letter S.",
        "intro": "The letter S.",
        "audioWord": "The letter S."
      },
      {
        "id": "letter-t",
        "label": "Tt",
        "cn": "字母 T",
        "prompt": "Find the letter T.",
        "intro": "The letter T.",
        "audioWord": "The letter T."
      }
    ]
  },
  "colors": {
    "title": "形状小工坊",
    "subtitle": "从颜色延伸到十种形状",
    "goal": "分三站认识十种常见形状名称；这一关学习形状，不是新增十个颜色词。",
    "homeActivity": "选本关学过的两三个形状画在同色纸上，改变大小或排列后说对应请求，避免只靠颜色猜。材料不齐的项目记未观察。",
    "words": [
      {
        "id": "circle",
        "label": "circle",
        "cn": "圆形",
        "prompt": "Find the circle.",
        "intro": "This is a circle.",
        "audioWord": "Circle."
      },
      {
        "id": "square",
        "label": "square",
        "cn": "正方形",
        "prompt": "Find the square.",
        "intro": "This is a square.",
        "audioWord": "Square."
      },
      {
        "id": "triangle",
        "label": "triangle",
        "cn": "三角形",
        "prompt": "Find the triangle.",
        "intro": "This is a triangle.",
        "audioWord": "Triangle."
      },
      {
        "id": "rectangle",
        "label": "rectangle",
        "cn": "长方形",
        "prompt": "Find the rectangle.",
        "intro": "This is a rectangle.",
        "audioWord": "Rectangle."
      },
      {
        "id": "oval",
        "label": "oval",
        "cn": "椭圆形",
        "prompt": "Find the oval.",
        "intro": "This is an oval.",
        "audioWord": "Oval."
      },
      {
        "id": "star",
        "label": "star",
        "cn": "星形",
        "prompt": "Find the star.",
        "intro": "This is a star.",
        "audioWord": "Star."
      },
      {
        "id": "heart",
        "label": "heart",
        "cn": "心形",
        "prompt": "Find the heart.",
        "intro": "This is a heart.",
        "audioWord": "Heart."
      },
      {
        "id": "diamond",
        "label": "diamond",
        "cn": "菱形",
        "prompt": "Find the diamond.",
        "intro": "This is a diamond.",
        "audioWord": "Diamond."
      },
      {
        "id": "semicircle",
        "label": "semicircle",
        "cn": "半圆形",
        "prompt": "Find the semicircle.",
        "intro": "This is a semicircle.",
        "audioWord": "Semicircle."
      },
      {
        "id": "crescent",
        "label": "crescent",
        "cn": "月牙形",
        "prompt": "Find the crescent.",
        "intro": "This is a crescent.",
        "audioWord": "Crescent."
      }
    ]
  },
  "family": {
    "title": "家里的一天",
    "subtitle": "从家人称呼延伸到日常动作",
    "goal": "分三站认识十个日常动作，听英语找到正在做相应动作的人物场景。",
    "homeActivity": "从本关学过的动作中选两三个，用绘画、成人安全示范或玩偶演示，再说相应 Who is… 请求让孩子指认；无需拍摄家人或要求孩子必须做动作。洗手和刷牙按本关具体场景理解。",
    "words": [
      {
        "id": "wake-up",
        "label": "wake up",
        "cn": "起床",
        "prompt": "Who is waking up?",
        "intro": "I wake up.",
        "audioWord": "Wake up."
      },
      {
        "id": "wash",
        "label": "wash",
        "cn": "洗手",
        "prompt": "Who is washing their hands?",
        "intro": "I wash my hands.",
        "audioWord": "Wash."
      },
      {
        "id": "brush",
        "label": "brush",
        "cn": "刷牙",
        "prompt": "Who is brushing their teeth?",
        "intro": "I brush my teeth.",
        "audioWord": "Brush."
      },
      {
        "id": "eat",
        "label": "eat",
        "cn": "吃东西",
        "prompt": "Who is eating?",
        "intro": "I eat.",
        "audioWord": "Eat."
      },
      {
        "id": "drink",
        "label": "drink",
        "cn": "喝东西",
        "prompt": "Who is drinking?",
        "intro": "I drink.",
        "audioWord": "Drink."
      },
      {
        "id": "read",
        "label": "read",
        "cn": "阅读",
        "prompt": "Who is reading?",
        "intro": "I read.",
        "audioWord": "Read."
      },
      {
        "id": "play",
        "label": "play",
        "cn": "玩耍",
        "prompt": "Who is playing?",
        "intro": "I play.",
        "audioWord": "Play."
      },
      {
        "id": "sit",
        "label": "sit",
        "cn": "坐下",
        "prompt": "Who is sitting?",
        "intro": "I sit.",
        "audioWord": "Sit."
      },
      {
        "id": "stand",
        "label": "stand",
        "cn": "站立",
        "prompt": "Who is standing?",
        "intro": "I stand.",
        "audioWord": "Stand."
      },
      {
        "id": "sleep",
        "label": "sleep",
        "cn": "睡觉",
        "prompt": "Who is sleeping?",
        "intro": "I sleep.",
        "audioWord": "Sleep."
      }
    ]
  },
  "toys": {
    "title": "玩具新伙伴",
    "subtitle": "再认识十种玩具",
    "goal": "分三站认识十种新的玩具名称，听请求找到对应玩具。",
    "homeActivity": "从本关学过的玩具中选家里已有的两三个或画图卡，不必购买或备齐。只使用安全材料；先观察首次指认，再一起玩。",
    "words": [
      {
        "id": "balloon",
        "label": "balloon",
        "cn": "气球",
        "prompt": "Give me the balloon.",
        "intro": "This is a balloon.",
        "audioWord": "Balloon."
      },
      {
        "id": "boat",
        "label": "boat",
        "cn": "小船",
        "prompt": "Give me the boat.",
        "intro": "This is a boat.",
        "audioWord": "Boat."
      },
      {
        "id": "plane",
        "label": "plane",
        "cn": "飞机",
        "prompt": "Give me the plane.",
        "intro": "This is a plane.",
        "audioWord": "Plane."
      },
      {
        "id": "truck",
        "label": "truck",
        "cn": "卡车",
        "prompt": "Give me the truck.",
        "intro": "This is a truck.",
        "audioWord": "Truck."
      },
      {
        "id": "bus",
        "label": "bus",
        "cn": "公共汽车",
        "prompt": "Give me the bus.",
        "intro": "This is a bus.",
        "audioWord": "Bus."
      },
      {
        "id": "bike",
        "label": "bike",
        "cn": "自行车",
        "prompt": "Give me the bike.",
        "intro": "This is a bike.",
        "audioWord": "Bike."
      },
      {
        "id": "drum",
        "label": "drum",
        "cn": "鼓",
        "prompt": "Give me the drum.",
        "intro": "This is a drum.",
        "audioWord": "Drum."
      },
      {
        "id": "yo-yo",
        "label": "yo-yo",
        "cn": "悠悠球",
        "prompt": "Give me the yo-yo.",
        "intro": "This is a yo-yo.",
        "audioWord": "Yo-yo."
      },
      {
        "id": "scooter",
        "label": "scooter",
        "cn": "滑板车",
        "prompt": "Give me the scooter.",
        "intro": "This is a scooter.",
        "audioWord": "Scooter."
      },
      {
        "id": "top",
        "label": "top",
        "cn": "陀螺",
        "prompt": "Give me the top.",
        "intro": "This is a top.",
        "audioWord": "Top."
      }
    ]
  },
  "fruits": {
    "title": "更多水果",
    "subtitle": "再发现十种水果",
    "goal": "分三站认识十种新的水果名称，听请求找到对应水果图片。",
    "homeActivity": "只选本关学过的两三种水果或图卡，不必购买、备齐或食用。切面图也可使用，但先确认孩子能辨认材料。",
    "words": [
      {
        "id": "lemon",
        "label": "lemon",
        "cn": "柠檬",
        "prompt": "Find the lemon.",
        "intro": "This is a lemon.",
        "audioWord": "Lemon."
      },
      {
        "id": "cherry",
        "label": "cherry",
        "cn": "樱桃",
        "prompt": "Find the cherry.",
        "intro": "This is a cherry.",
        "audioWord": "Cherry."
      },
      {
        "id": "coconut",
        "label": "coconut",
        "cn": "椰子",
        "prompt": "Find the coconut.",
        "intro": "This is a coconut.",
        "audioWord": "Coconut."
      },
      {
        "id": "kiwi",
        "label": "kiwi",
        "cn": "猕猴桃",
        "prompt": "Find the kiwi.",
        "intro": "This is a kiwi.",
        "audioWord": "Kiwi."
      },
      {
        "id": "blueberry",
        "label": "blueberry",
        "cn": "蓝莓",
        "prompt": "Find the blueberry.",
        "intro": "This is a blueberry.",
        "audioWord": "Blueberry."
      },
      {
        "id": "plum",
        "label": "plum",
        "cn": "李子",
        "prompt": "Find the plum.",
        "intro": "This is a plum.",
        "audioWord": "Plum."
      },
      {
        "id": "avocado",
        "label": "avocado",
        "cn": "牛油果",
        "prompt": "Find the avocado.",
        "intro": "This is an avocado.",
        "audioWord": "Avocado."
      },
      {
        "id": "papaya",
        "label": "papaya",
        "cn": "木瓜",
        "prompt": "Find the papaya.",
        "intro": "This is a papaya.",
        "audioWord": "Papaya."
      },
      {
        "id": "dragon-fruit",
        "label": "dragon fruit",
        "cn": "火龙果",
        "prompt": "Find the dragon fruit.",
        "intro": "This is a dragon fruit.",
        "audioWord": "Dragon fruit."
      },
      {
        "id": "lychee",
        "label": "lychee",
        "cn": "荔枝",
        "prompt": "Find the lychee.",
        "intro": "This is a lychee.",
        "audioWord": "Lychee."
      }
    ]
  }
};

export const TOPICS = BASE_TOPICS.map(topic => ({
  ...topic,
  ...(topic.id === 'numbers' ? { subtitle: '两关认识 one—twenty' } : {}),
  ...(topic.id === 'letters' ? { subtitle: '两关认识 Aa—Tt' } : {}),
  ...(topic.id === 'toys' ? { subtitle: '两关，20 位玩具朋友' } : {}),
  ...(topic.id === 'fruits' ? { subtitle: '两关，20 种水果' } : {}),
  ...(topic.id === 'colors' ? { title: '颜色与形状', subtitle: '颜色入门，再认识形状' } : {}),
  ...(topic.id === 'family' ? { title: '家人与生活', subtitle: '家人称呼与日常动作' } : {}),
  levels: [
    { id: 'level-1', number: 1, title: topic.title, subtitle: topic.subtitle, goal: topic.goal, homeActivity: topic.homeActivity, words: topic.words },
    { id: 'level-2', number: 2, ...SECOND_LEVELS[topic.id] },
  ],
}));

export const topicById = id => TOPICS.find(topic => topic.id === id) || TOPICS.find(topic => topic.id === 'toys');
