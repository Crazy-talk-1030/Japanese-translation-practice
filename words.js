(function (global) {
  "use strict";

  // 内置默认词库（零基础入门，含平假名与片假名）
  var DEFAULT_WORDS = [
    { id: "ohayou", jp: "おはよう", kana: "おはよう", romaji: "ohayou", cn: "早上好" },
    { id: "konnichiwa", jp: "こんにちは", kana: "こんにちは", romaji: "konnichiwa", cn: "你好" },
    { id: "konbanwa", jp: "こんばんは", kana: "こんばんは", romaji: "konbanwa", cn: "晚上好" },
    { id: "arigatou", jp: "ありがとう", kana: "ありがとう", romaji: "arigatou", cn: "谢谢" },
    { id: "sumimasen", jp: "すみません", kana: "すみません", romaji: "sumimasen", cn: "对不起/不好意思" },
    { id: "hai", jp: "はい", kana: "はい", romaji: "hai", cn: "是" },
    { id: "iie", jp: "いいえ", kana: "いいえ", romaji: "iie", cn: "不是" },
    { id: "onegai", jp: "お願いします", kana: "おねがいします", romaji: "onegaishimasu", cn: "拜托了/请" },
    { id: "sayounara", jp: "さようなら", kana: "さようなら", romaji: "sayounara", cn: "再见" },

    { id: "watashi", jp: "私", kana: "わたし", romaji: "watashi", cn: "我" },
    { id: "anata", jp: "あなた", kana: "あなた", romaji: "anata", cn: "你" },
    { id: "hito", jp: "人", kana: "ひと", romaji: "hito", cn: "人" },
    { id: "namae", jp: "名前", kana: "なまえ", romaji: "namae", cn: "名字" },
    { id: "nihon", jp: "日本", kana: "にほん", romaji: "nihon", cn: "日本" },
    { id: "gakkou", jp: "学校", kana: "がっこう", romaji: "gakkou", cn: "学校" },
    { id: "sensei", jp: "先生", kana: "せんせい", romaji: "sensei", cn: "老师" },
    { id: "gakusei", jp: "学生", kana: "がくせい", romaji: "gakusei", cn: "学生" },
    { id: "tomodachi", jp: "友達", kana: "ともだち", romaji: "tomodachi", cn: "朋友" },
    { id: "kazoku", jp: "家族", kana: "かぞく", romaji: "kazoku", cn: "家人" },

    { id: "mizu", jp: "水", kana: "みず", romaji: "mizu", cn: "水" },
    { id: "tabemono", jp: "食べ物", kana: "たべもの", romaji: "tabemono", cn: "食物" },
    { id: "pan", jp: "パン", kana: "パン", romaji: "pan", cn: "面包" },
    { id: "gohaan", jp: "ご飯", kana: "ごはん", romaji: "gohan", cn: "饭" },
    { id: "sushi", jp: "寿司", kana: "すし", romaji: "sushi", cn: "寿司" },
    { id: "koohii", jp: "コーヒー", kana: "コーヒー", romaji: "koohii", cn: "咖啡" },

    { id: "ie", jp: "家", kana: "いえ", romaji: "ie", cn: "家" },
    { id: "eki", jp: "駅", kana: "えき", romaji: "eki", cn: "车站" },
    { id: "mise", jp: "店", kana: "みせ", romaji: "mise", cn: "店" },
    { id: "kuruma", jp: "車", kana: "くるま", romaji: "kuruma", cn: "车" },
    { id: "denwa", jp: "電話", kana: "でんわ", romaji: "denwa", cn: "电话" },
    { id: "hon", jp: "本", kana: "ほん", romaji: "hon", cn: "书" },

    { id: "taberu", jp: "食べる", kana: "たべる", romaji: "taberu", cn: "吃" },
    { id: "nomu", jp: "飲む", kana: "のむ", romaji: "nomu", cn: "喝" },
    { id: "miru", jp: "見る", kana: "みる", romaji: "miru", cn: "看" },
    { id: "iku", jp: "行く", kana: "いく", romaji: "iku", cn: "去" },
    { id: "kuru", jp: "来る", kana: "くる", romaji: "kuru", cn: "来" },
    { id: "suru", jp: "する", kana: "する", romaji: "suru", cn: "做" },

    { id: "ookii", jp: "大きい", kana: "おおきい", romaji: "ookii", cn: "大的" },
    { id: "chiisai", jp: "小さい", kana: "ちいさい", romaji: "chiisai", cn: "小的" },
    { id: "ii", jp: "いい", kana: "いい", romaji: "ii", cn: "好的" },
    { id: "atarashii", jp: "新しい", kana: "あたらしい", romaji: "atarashii", cn: "新的" },

    { id: "ichi", jp: "一", kana: "いち", romaji: "ichi", cn: "一" },
    { id: "ni", jp: "二", kana: "に", romaji: "ni", cn: "二" },
    { id: "san", jp: "三", kana: "さん", romaji: "san", cn: "三" },
    { id: "yon", jp: "四", kana: "よん", romaji: "yon", cn: "四" },
    { id: "go", jp: "五", kana: "ご", romaji: "go", cn: "五" }
  ];

  global.DEFAULT_WORDS = DEFAULT_WORDS;
})(typeof window !== "undefined" ? window : globalThis);
