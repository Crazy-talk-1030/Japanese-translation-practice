(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.Logic = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function isString(v) {
    return typeof v === "string";
  }

  function normalizeRomaji(input) {
    if (!isString(input)) return "";
    return input
      .trim()
      .toLowerCase()
      .replace(/[\s\-_'’]+/g, "");
  }

  function normalizeText(input) {
    if (!isString(input)) return "";
    return input.trim();
  }

  function unique(arr) {
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      if (!v || seen[v]) continue;
      seen[v] = true;
      out.push(v);
    }
    return out;
  }

  // Apply one-pass alias replacements to build a canonical key.
  function canonicalizeRomaji(input) {
    var s = normalizeRomaji(input);
    if (!s) return "";

    // Normalize long vowel / macron-like ascii forms first
    s = s.replace(/ā/g, "aa").replace(/ī/g, "ii").replace(/ū/g, "uu").replace(/ē/g, "ee").replace(/ō/g, "ou");

    // Order matters (longer tokens first)
    var reps = [
      ["konnichiwa", "konnitiwa"], // keep stable before chi->ti? not needed but harmless
      ["shi", "si"],
      ["chi", "ti"],
      ["tsu", "tu"],
      ["shu", "syu"],
      ["sho", "syo"],
      ["sha", "sya"],
      ["chu", "tyu"],
      ["cho", "tyo"],
      ["cha", "tya"],
      ["jyu", "zyu"],
      ["jyo", "zyo"],
      ["jya", "zya"],
      ["cya", "tya"],
      ["cyu", "tyu"],
      ["cyo", "tyo"],
      ["ju", "zyu"],
      ["jo", "zyo"],
      ["ja", "zya"],
      ["fu", "hu"],
      ["ji", "zi"]
    ];
    for (var i = 0; i < reps.length; i++) {
      s = s.split(reps[i][0]).join(reps[i][1]);
    }

    // Normalize ん: nn -> n (loose). Also collapse triple n just in case.
    s = s.replace(/nn+/g, "n");

    // Loose long-vowel normalization: ou -> o, oo -> o, uu -> u, ee -> e, ii -> i
    // This is intentionally forgiving for beginner input.
    s = s.replace(/ou/g, "o").replace(/oo/g, "o").replace(/uu/g, "u").replace(/ee/g, "e").replace(/ii/g, "i");

    return s;
  }

  function acceptedRomajiVariants(answer) {
    var base = normalizeRomaji(answer);
    if (!base) return [];

    var variants = [base];

    // alias groups (bi-directional via generating from canonical-ish base)
    var maps = [
      ["si", "shi"],
      ["ti", "chi"],
      ["tu", "tsu"],
      ["hu", "fu"],
      ["zi", "ji"],
      ["sya", "sha"],
      ["syu", "shu"],
      ["syo", "sho"],
      ["tya", "cha"],
      ["tyu", "chu"],
      ["tyo", "cho"],
      ["tya", "cya"],
      ["tyu", "cyu"],
      ["tyo", "cyo"],
      ["zya", "ja"],
      ["zyu", "ju"],
      ["zyo", "jo"],
      ["zya", "jya"],
      ["zyu", "jyu"],
      ["zyo", "jyo"]
    ];

    function expandByMap(list, from, to) {
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        out.push(s);
        if (s.indexOf(from) !== -1) out.push(s.split(from).join(to));
        if (s.indexOf(to) !== -1) out.push(s.split(to).join(from));
      }
      return unique(out);
    }

    // Expand aliases
    for (var m = 0; m < maps.length; m++) {
      variants = expandByMap(variants, maps[m][0], maps[m][1]);
      if (variants.length > 300) variants = variants.slice(0, 300);
    }

    // n / nn variants for ん: generate nn where n appears before consonant or at end (simple heuristic)
    var more = [];
    for (var i = 0; i < variants.length; i++) {
      var s = variants[i];
      more.push(s);
      // allow nn form
      more.push(s.replace(/n/g, "nn"));
      // allow single n form from nn
      more.push(s.replace(/nn+/g, "n"));
      // long vowel loose variants
      more.push(s.replace(/ou/g, "o"));
      more.push(s.replace(/oo/g, "o"));
      more.push(s.replace(/uu/g, "u"));
      more.push(s.replace(/ii/g, "i"));
      more.push(s.replace(/ee/g, "e"));
      // also allow ou form when o appears in long-vowel contexts (limited): o -> ou / oo
      more.push(s.replace(/o/g, "ou"));
      more.push(s.replace(/o/g, "oo"));
      more.push(s.replace(/u/g, "uu"));
      more.push(s.replace(/i/g, "ii"));
      more.push(s.replace(/e/g, "ee"));
    }
    variants = unique(variants.concat(more));

    // Keep list bounded
    if (variants.length > 500) variants = variants.slice(0, 500);
    return variants;
  }

  function isRomajiMatch(input, answer) {
    var nInput = normalizeRomaji(input);
    var nAnswer = normalizeRomaji(answer);
    if (!nInput || !nAnswer) return false;
    if (nInput === nAnswer) return true;

    // Fast path: canonicalized compare (covers most alias + n/nn + long vowel looseness)
    if (canonicalizeRomaji(nInput) === canonicalizeRomaji(nAnswer)) return true;

    // Fallback: bounded variant set from answer
    var variants = acceptedRomajiVariants(nAnswer);
    for (var i = 0; i < variants.length; i++) {
      if (nInput === variants[i]) return true;
      if (canonicalizeRomaji(nInput) === canonicalizeRomaji(variants[i])) return true;
    }
    return false;
  }

  function makeWrongKey(word) {
    var jp = word && isString(word.jp) ? word.jp.trim() : "";
    var kana = word && isString(word.kana) ? word.kana.trim() : "";
    return jp + "__" + kana;
  }

  function evaluateAnswer(input, word, consecutiveWrong) {
    var currentCount = Number(consecutiveWrong) || 0;
    var answer = word && isString(word.romaji) ? word.romaji : "";
    var normalized = normalizeRomaji(input);

    if (!normalized) {
      return {
        status: "empty",
        consecutiveWrong: currentCount,
        showAnswer: false,
        message: "请输入罗马音",
        correctAnswer: answer
      };
    }

    if (isRomajiMatch(normalized, answer)) {
      return {
        status: "correct",
        consecutiveWrong: 0,
        showAnswer: false,
        message: "正确！",
        correctAnswer: answer
      };
    }

    var nextCount = currentCount + 1;
    var showAnswer = nextCount >= 2;
    return {
      status: "wrong",
      consecutiveWrong: nextCount,
      showAnswer: showAnswer,
      message: showAnswer ? ("错误，再试一次。正确罗马音：" + answer) : "错误，请再试一次",
      correctAnswer: answer
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeWordEntry(entry, index) {
    var jp = normalizeText(entry && entry.jp);
    var kana = normalizeText(entry && entry.kana);
    var romaji = normalizeText(entry && entry.romaji);
    var cn = normalizeText(entry && entry.cn);
    var id = normalizeText(entry && entry.id);
    if (!id) {
      id = (jp || "word") + "-" + (kana || "kana") + "-" + (index || 0);
    }
    return { id: id, jp: jp, kana: kana, romaji: romaji, cn: cn };
  }

  function validateWordEntry(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, reason: "词条必须是对象" };
    }
    var required = ["jp", "kana", "romaji", "cn"];
    for (var i = 0; i < required.length; i++) {
      var k = required[i];
      if (!isString(entry[k]) || !entry[k].trim()) {
        return { ok: false, reason: "缺少必填字段: " + k };
      }
    }
    return { ok: true };
  }

  function parseWordImport(jsonText) {
    var parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      return { ok: false, error: "JSON 格式错误" };
    }
    if (!Array.isArray(parsed)) {
      return { ok: false, error: "词库 JSON 必须是数组" };
    }
    var words = [];
    for (var i = 0; i < parsed.length; i++) {
      var v = validateWordEntry(parsed[i]);
      if (!v.ok) {
        return { ok: false, error: "第 " + (i + 1) + " 条数据无效：" + v.reason };
      }
      words.push(normalizeWordEntry(parsed[i], i));
    }
    return { ok: true, words: words };
  }

  function mergeWordLists(existing, incoming, mode) {
    var base = Array.isArray(existing) ? existing : [];
    var nextIn = Array.isArray(incoming) ? incoming : [];
    var actualMode = mode === "replace" ? "replace" : "add";

    function dedupe(list) {
      var seen = Object.create(null);
      var out = [];
      var added = 0;
      var skipped = 0;
      for (var i = 0; i < list.length; i++) {
        var w = normalizeWordEntry(list[i], i);
        var v = validateWordEntry(w);
        if (!v.ok) continue;
        var key = makeWrongKey(w);
        if (seen[key]) {
          skipped++;
          continue;
        }
        seen[key] = true;
        out.push(w);
        added++;
      }
      return { words: out, added: added, skipped: skipped };
    }

    if (actualMode === "replace") {
      var cleaned = dedupe(nextIn);
      return { words: cleaned.words, added: cleaned.words.length, skipped: cleaned.skipped, mode: "replace" };
    }

    var seenAdd = Object.create(null);
    var outAdd = [];
    var skippedAdd = 0;
    var addedAdd = 0;

    for (var i = 0; i < base.length; i++) {
      var wb = normalizeWordEntry(base[i], i);
      if (!validateWordEntry(wb).ok) continue;
      var kb = makeWrongKey(wb);
      if (seenAdd[kb]) continue;
      seenAdd[kb] = true;
      outAdd.push(wb);
    }
    for (var j = 0; j < nextIn.length; j++) {
      var wi = normalizeWordEntry(nextIn[j], base.length + j);
      if (!validateWordEntry(wi).ok) continue;
      var ki = makeWrongKey(wi);
      if (seenAdd[ki]) {
        skippedAdd++;
        continue;
      }
      seenAdd[ki] = true;
      outAdd.push(wi);
      addedAdd++;
    }
    return { words: outAdd, added: addedAdd, skipped: skippedAdd, mode: "add" };
  }

  function upsertWrongBook(wrongBook, word, wrongInput, nowIso) {
    var list = Array.isArray(wrongBook) ? clone(wrongBook) : [];
    var key = makeWrongKey(word);
    var now = nowIso || new Date().toISOString();
    var found = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].key === key) {
        found = list[i];
        break;
      }
    }
    if (!found) {
      list.push({
        key: key,
        jp: normalizeText(word && word.jp),
        kana: normalizeText(word && word.kana),
        romaji: normalizeText(word && word.romaji),
        cn: normalizeText(word && word.cn),
        wrongCount: 1,
        lastWrongInput: isString(wrongInput) ? wrongInput : "",
        lastWrongAt: now
      });
      return list;
    }

    found.wrongCount = (Number(found.wrongCount) || 0) + 1;
    found.lastWrongInput = isString(wrongInput) ? wrongInput : found.lastWrongInput || "";
    found.lastWrongAt = now;
    // keep latest word fields in case they changed
    found.jp = normalizeText(word && word.jp) || found.jp;
    found.kana = normalizeText(word && word.kana) || found.kana;
    found.romaji = normalizeText(word && word.romaji) || found.romaji;
    found.cn = normalizeText(word && word.cn) || found.cn;
    return list;
  }

  function normalizeWrongRecord(item) {
    var jp = normalizeText(item && item.jp);
    var kana = normalizeText(item && item.kana);
    var romaji = normalizeText(item && item.romaji);
    var cn = normalizeText(item && item.cn);
    var key = normalizeText(item && item.key) || (jp + "__" + kana);
    var wrongCount = Number(item && item.wrongCount);
    if (!isFinite(wrongCount) || wrongCount < 1) wrongCount = 1;
    return {
      key: key,
      jp: jp,
      kana: kana,
      romaji: romaji,
      cn: cn,
      wrongCount: Math.floor(wrongCount),
      lastWrongInput: isString(item && item.lastWrongInput) ? item.lastWrongInput : "",
      lastWrongAt: isString(item && item.lastWrongAt) ? item.lastWrongAt : ""
    };
  }

  function isValidWrongRecord(item) {
    return !!(item && isString(item.jp) && item.jp.trim() && isString(item.kana) && item.kana.trim() && isString(item.romaji) && item.romaji.trim() && isString(item.cn) && item.cn.trim());
  }

  function mergeWrongBooks(existing, incoming) {
    var base = Array.isArray(existing) ? existing.map(normalizeWrongRecord) : [];
    var inc = Array.isArray(incoming) ? incoming : [];
    var map = Object.create(null);
    var order = [];

    function ensure(item) {
      var rec = normalizeWrongRecord(item);
      if (!isValidWrongRecord(rec)) return { added: false, updated: false, invalid: true };
      if (!map[rec.key]) {
        map[rec.key] = rec;
        order.push(rec.key);
        return { added: true, updated: false, invalid: false };
      }
      var cur = map[rec.key];
      cur.wrongCount = (Number(cur.wrongCount) || 0) + (Number(rec.wrongCount) || 0);
      // prefer newer timestamp
      var curT = Date.parse(cur.lastWrongAt || "");
      var recT = Date.parse(rec.lastWrongAt || "");
      if (!isNaN(recT) && (isNaN(curT) || recT >= curT)) {
        cur.lastWrongAt = rec.lastWrongAt;
        cur.lastWrongInput = rec.lastWrongInput || cur.lastWrongInput || "";
      } else if (!cur.lastWrongInput && rec.lastWrongInput) {
        cur.lastWrongInput = rec.lastWrongInput;
      }
      // fill missing fields
      cur.romaji = cur.romaji || rec.romaji;
      cur.cn = cur.cn || rec.cn;
      return { added: false, updated: true, invalid: false };
    }

    for (var i = 0; i < base.length; i++) {
      if (isValidWrongRecord(base[i])) ensure(base[i]);
    }

    var added = 0;
    var updated = 0;
    var invalid = 0;
    for (var j = 0; j < inc.length; j++) {
      if (!isValidWrongRecord(inc[j])) {
        invalid++;
        continue;
      }
      var r = ensure(inc[j]);
      if (r.invalid) invalid++;
      else if (r.added) added++;
      else if (r.updated) updated++;
    }

    var merged = [];
    for (var k = 0; k < order.length; k++) merged.push(map[order[k]]);
    return { merged: merged, added: added, updated: updated, invalid: invalid };
  }

  function parseWrongBookImport(jsonText) {
    var parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      return { ok: false, error: "JSON 格式错误" };
    }
    if (!Array.isArray(parsed)) {
      return { ok: false, error: "错题本 JSON 必须是数组" };
    }
    var items = [];
    for (var i = 0; i < parsed.length; i++) {
      var rec = normalizeWrongRecord(parsed[i]);
      if (!isValidWrongRecord(rec)) {
        return { ok: false, error: "第 " + (i + 1) + " 条错题数据无效：缺少必填字段" };
      }
      items.push(rec);
    }
    return { ok: true, items: items };
  }

  function safeStorageGet(storage, key, fallback) {
    try {
      if (!storage || typeof storage.getItem !== "function") {
        return { ok: false, value: fallback, error: "storage unavailable" };
      }
      var raw = storage.getItem(key);
      if (raw === null || raw === undefined) {
        return { ok: true, value: fallback };
      }
      return { ok: true, value: JSON.parse(raw) };
    } catch (e) {
      return { ok: false, value: fallback, error: String(e && e.message || e) };
    }
  }

  function safeStorageSet(storage, key, value) {
    try {
      if (!storage || typeof storage.setItem !== "function") {
        return { ok: false, error: "storage unavailable" };
      }
      storage.setItem(key, JSON.stringify(value));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) };
    }
  }

  return {
    normalizeRomaji: normalizeRomaji,
    canonicalizeRomaji: canonicalizeRomaji,
    acceptedRomajiVariants: acceptedRomajiVariants,
    isRomajiMatch: isRomajiMatch,
    evaluateAnswer: evaluateAnswer,
    makeWrongKey: makeWrongKey,
    upsertWrongBook: upsertWrongBook,
    mergeWrongBooks: mergeWrongBooks,
    parseWrongBookImport: parseWrongBookImport,
    validateWordEntry: validateWordEntry,
    parseWordImport: parseWordImport,
    mergeWordLists: mergeWordLists,
    safeStorageGet: safeStorageGet,
    safeStorageSet: safeStorageSet
  };
});
