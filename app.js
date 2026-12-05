(function () {
  "use strict";

  var Logic = window.Logic;
  var DEFAULT_WORDS = Array.isArray(window.DEFAULT_WORDS) ? window.DEFAULT_WORDS.slice() : [];

  var STORAGE_KEYS = {
    words: "jpLearn.words",
    wrongBook: "jpLearn.wrongBook",
    settings: "jpLearn.settings"
  };

  var state = {
    words: [],
    currentWord: null,
    previousKey: "",
    consecutiveWrong: 0,
    wrongBook: [],
    settings: { showKana: true, showCn: true },
    storageOk: true,
    advancing: false,
    advanceTimer: null,
    activePage: "page-practice"
  };

  var els = {};

  function $(id) { return document.getElementById(id); }

  function cacheEls() {
    els.wordJp = $("word-jp");
    els.wordKana = $("word-kana");
    els.wordCn = $("word-cn");
    els.answerInput = $("answer-input");
    els.feedback = $("feedback");
    els.answerDiff = $("answer-diff");
    els.statusMsg = $("status-msg");
    els.toggleKana = $("toggle-kana");
    els.toggleCn = $("toggle-cn");
    els.importWordsInput = $("import-words-input");
    els.importWordsMode = $("import-words-mode");
    els.importWordsBtn = $("import-words-btn");
    els.resetWordsBtn = $("reset-words-btn");
    els.wordbankMsg = $("wordbank-msg");
    els.wordCount = $("word-count");
    els.wrongList = $("wrong-list");
    els.exportWrongBtn = $("export-wrong-btn");
    els.importWrongInput = $("import-wrong-input");
    els.importWrongBtn = $("import-wrong-btn");
    els.clearWrongBtn = $("clear-wrong-btn");
    els.wrongCount = $("wrong-count");
    els.navBtns = Array.prototype.slice.call(document.querySelectorAll("[data-page-target]"));
    els.pages = Array.prototype.slice.call(document.querySelectorAll(".page"));
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function wordKey(word) {
    if (!word) return "";
    return Logic.makeWrongKey(word);
  }

  function setFeedback(message, type) {
    els.feedback.textContent = message || "";
    els.feedback.className = "feedback" + (type ? " " + type : "");
  }

  function setStatus(message, type) {
    els.statusMsg.textContent = message || "";
    els.statusMsg.className = "status-msg" + (type ? " " + type : "");
  }

  function setWordbankMsg(message, type) {
    els.wordbankMsg.textContent = message || "";
    els.wordbankMsg.className = "hint message-line" + (type ? " " + type : "");
    if (type === "error") {
      els.wordbankMsg.style.color = "#d32f2f";
    } else if (type === "ok") {
      els.wordbankMsg.style.color = "#2e7d32";
    } else {
      els.wordbankMsg.style.color = "";
    }
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clearAnswerDiff() {
    if (!els.answerDiff) return;
    els.answerDiff.innerHTML = "";
    els.answerDiff.className = "answer-diff hidden";
  }

  function diffChars(userInput, correctAnswer) {
    var a = String(userInput || "").split("");
    var b = String(correctAnswer || "").split("");
    var n = a.length;
    var m = b.length;
    var dp = [];
    for (var i = 0; i <= n; i++) {
      dp[i] = [];
      for (var j = 0; j <= m; j++) dp[i][j] = 0;
    }
    for (var i2 = n - 1; i2 >= 0; i2--) {
      for (var j2 = m - 1; j2 >= 0; j2--) {
        if (a[i2] === b[j2]) dp[i2][j2] = dp[i2 + 1][j2 + 1] + 1;
        else dp[i2][j2] = Math.max(dp[i2 + 1][j2], dp[i2][j2 + 1]);
      }
    }

    var userCells = [];
    var answerCells = [];
    var i3 = 0;
    var j3 = 0;
    while (i3 < n && j3 < m) {
      if (a[i3] === b[j3]) {
        userCells.push({ ch: a[i3], cls: "correct" });
        answerCells.push({ ch: b[j3], cls: "correct" });
        i3++; j3++;
      } else if (dp[i3 + 1][j3] >= dp[i3][j3 + 1]) {
        userCells.push({ ch: a[i3], cls: "extra" });
        answerCells.push({ ch: "·", cls: "missing" });
        i3++;
      } else {
        userCells.push({ ch: "·", cls: "missing" });
        answerCells.push({ ch: b[j3], cls: "wrong" });
        j3++;
      }
    }
    while (i3 < n) {
      userCells.push({ ch: a[i3], cls: "extra" });
      answerCells.push({ ch: "·", cls: "missing" });
      i3++;
    }
    while (j3 < m) {
      userCells.push({ ch: "·", cls: "missing" });
      answerCells.push({ ch: b[j3], cls: "wrong" });
      j3++;
    }
    return { userCells: userCells, answerCells: answerCells };
  }

  function renderDiffRow(label, cells) {
    var html = '<div class="diff-row"><div class="diff-label">' + escapeHtml(label) + '</div><div class="diff-chars">';
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      html += '<span class="diff-char ' + escapeHtml(cell.cls) + '">' + escapeHtml(cell.ch) + '</span>';
    }
    html += '</div></div>';
    return html;
  }

  function renderAnswerDiff(userInput, correctAnswer, showAnswer) {
    if (!els.answerDiff) return;
    var userNorm = Logic.normalizeRomaji(userInput);
    var answerNorm = Logic.normalizeRomaji(correctAnswer);

    if (!userNorm) {
      clearAnswerDiff();
      return;
    }

    if (!showAnswer) {
      els.answerDiff.className = "answer-diff";
      els.answerDiff.innerHTML =
        '<div class="diff-row"><div class="diff-label">你的输入</div><div class="diff-chars">' +
        userNorm.split("").map(function (ch) {
          return '<span class="diff-char">' + escapeHtml(ch) + '</span>';
        }).join("") +
        '</div></div>' +
        '<p class="diff-note">第 1 次错误先不显示正确答案；再试一次后会显示逐字符对比。</p>';
      return;
    }

    var diff = diffChars(userNorm, answerNorm);
    els.answerDiff.className = "answer-diff";
    els.answerDiff.innerHTML =
      renderDiffRow("你的输入", diff.userCells) +
      renderDiffRow("正确答案", diff.answerCells) +
      '<p class="diff-note">红色表示不一致的位置，<span style="font-family:ui-monospace,monospace">·</span> 表示缺失/多余占位。</p>';
  }

  function showStorageWarningIfNeeded() {
    if (!state.storageOk) {
      setStatus("本地保存不可用，关闭页面后数据将丢失。", "error");
    }
  }

  function saveSettings() {
    var r = Logic.safeStorageSet(localStorage, STORAGE_KEYS.settings, state.settings);
    if (!r.ok) state.storageOk = false;
    showStorageWarningIfNeeded();
    return r.ok;
  }

  function saveWords() {
    var r = Logic.safeStorageSet(localStorage, STORAGE_KEYS.words, state.words);
    if (!r.ok) state.storageOk = false;
    showStorageWarningIfNeeded();
    return r.ok;
  }

  function saveWrongBook() {
    var r = Logic.safeStorageSet(localStorage, STORAGE_KEYS.wrongBook, state.wrongBook);
    if (!r.ok) state.storageOk = false;
    showStorageWarningIfNeeded();
    return r.ok;
  }

  function loadState() {
    var settingsRes = Logic.safeStorageGet(localStorage, STORAGE_KEYS.settings, state.settings);
    if (!settingsRes.ok) state.storageOk = false;
    var s = settingsRes.value;
    if (s && typeof s === "object") {
      state.settings = {
        showKana: typeof s.showKana === "boolean" ? s.showKana : true,
        showCn: typeof s.showCn === "boolean" ? s.showCn : true
      };
    }

    var wordsRes = Logic.safeStorageGet(localStorage, STORAGE_KEYS.words, null);
    if (!wordsRes.ok) state.storageOk = false;
    if (Array.isArray(wordsRes.value) && wordsRes.value.length > 0) {
      var cleaned = Logic.mergeWordLists([], wordsRes.value, "replace");
      state.words = cleaned.words.length > 0 ? cleaned.words : DEFAULT_WORDS.slice();
    } else {
      state.words = DEFAULT_WORDS.slice();
      var initSave = Logic.safeStorageSet(localStorage, STORAGE_KEYS.words, state.words);
      if (!initSave.ok) state.storageOk = false;
    }

    var wrongRes = Logic.safeStorageGet(localStorage, STORAGE_KEYS.wrongBook, []);
    if (!wrongRes.ok) state.storageOk = false;
    if (Array.isArray(wrongRes.value)) {
      var merged = Logic.mergeWrongBooks([], wrongRes.value);
      state.wrongBook = merged.merged;
    } else {
      state.wrongBook = [];
    }
  }

  function applySettingsToUI() {
    els.toggleKana.checked = !!state.settings.showKana;
    els.toggleCn.checked = !!state.settings.showCn;
    updateWordVisibility();
  }

  function updateWordVisibility() {
    els.wordKana.classList.toggle("hidden", !state.settings.showKana);
    els.wordCn.classList.toggle("hidden", !state.settings.showCn);
  }

  function updateWordCount() {
    if (els.wordCount) els.wordCount.textContent = String(state.words.length);
  }

  function updateWrongCount() {
    if (els.wrongCount) els.wrongCount.textContent = String(state.wrongBook.length);
  }

  function renderWord() {
    if (!state.currentWord) {
      els.wordJp.textContent = "词库为空";
      els.wordKana.textContent = "";
      els.wordCn.textContent = "请导入词库或恢复默认词库";
      els.answerInput.disabled = true;
      updateWordVisibility();
      return;
    }
    els.wordJp.textContent = state.currentWord.jp || "";
    els.wordKana.textContent = state.currentWord.kana || "";
    els.wordCn.textContent = state.currentWord.cn || "";
    els.answerInput.disabled = false;
    updateWordVisibility();
  }

  function pickNextWord() {
    if (!Array.isArray(state.words) || state.words.length === 0) {
      state.currentWord = null;
      state.previousKey = "";
      renderWord();
      return;
    }

    if (state.words.length === 1) {
      state.currentWord = state.words[0];
      state.previousKey = wordKey(state.currentWord);
      renderWord();
      return;
    }

    var candidates = [];
    for (var i = 0; i < state.words.length; i++) {
      if (wordKey(state.words[i]) !== state.previousKey) {
        candidates.push(state.words[i]);
      }
    }
    var pool = candidates.length > 0 ? candidates : state.words;
    var idx = Math.floor(Math.random() * pool.length);
    state.currentWord = pool[idx];
    state.previousKey = wordKey(state.currentWord);
    renderWord();
  }

  function resetForNewQuestion(clearFeedback) {
    state.consecutiveWrong = 0;
    els.answerInput.value = "";
    els.answerInput.classList.remove("input-error");
    if (clearFeedback) {
      setFeedback("", "");
      clearAnswerDiff();
    }
    if (state.activePage === "page-practice") {
      els.answerInput.focus();
    }
  }

  function focusAndSelectInput() {
    if (state.activePage !== "page-practice") return;
    els.answerInput.focus();
    els.answerInput.select();
  }

  function formatTime(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function renderWrongBook() {
    updateWrongCount();
    if (!Array.isArray(state.wrongBook) || state.wrongBook.length === 0) {
      els.wrongList.innerHTML = '<tr class="empty-row"><td colspan="8">暂无错题</td></tr>';
      return;
    }

    var rows = [];
    for (var i = 0; i < state.wrongBook.length; i++) {
      var item = state.wrongBook[i];
      rows.push(
        "<tr>" +
          "<td>" + escapeHtml(item.jp) + "</td>" +
          "<td>" + escapeHtml(item.kana) + "</td>" +
          "<td>" + escapeHtml(item.cn) + "</td>" +
          "<td>" + escapeHtml(item.romaji) + "</td>" +
          "<td>" + escapeHtml(item.wrongCount || 0) + "</td>" +
          "<td>" + escapeHtml(item.lastWrongInput || "") + "</td>" +
          "<td>" + escapeHtml(formatTime(item.lastWrongAt)) + "</td>" +
          '<td class="row-actions"><button type="button" class="btn" data-action="delete-wrong" data-key="' + escapeHtml(item.key) + '">删除</button></td>' +
        "</tr>"
      );
    }
    els.wrongList.innerHTML = rows.join("");
  }

  function showPage(pageId) {
    state.activePage = pageId;
    for (var i = 0; i < els.pages.length; i++) {
      var page = els.pages[i];
      var active = page.id === pageId;
      page.classList.toggle("active", active);
      page.hidden = !active;
    }
    for (var j = 0; j < els.navBtns.length; j++) {
      var btn = els.navBtns[j];
      var isActive = btn.getAttribute("data-page-target") === pageId;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    }
    if (pageId === "page-practice" && !state.advancing && state.currentWord) {
      els.answerInput.focus();
    }
  }

  function handleSubmit() {
    if (state.advancing) return;
    if (!state.currentWord) {
      setFeedback("当前词库为空，请导入词库或恢复默认。", "error");
      clearAnswerDiff();
      return;
    }

    var input = els.answerInput.value;
    var result = Logic.evaluateAnswer(input, state.currentWord, state.consecutiveWrong);

    if (result.status === "empty") {
      state.consecutiveWrong = result.consecutiveWrong;
      els.answerInput.classList.remove("input-error");
      setFeedback(result.message, "error");
      clearAnswerDiff();
      focusAndSelectInput();
      return;
    }

    if (result.status === "correct") {
      state.consecutiveWrong = 0;
      els.answerInput.classList.remove("input-error");
      setFeedback(result.message, "correct");
      clearAnswerDiff();
      state.advancing = true;
      clearTimeout(state.advanceTimer);
      state.advanceTimer = setTimeout(function () {
        state.advancing = false;
        if (state.words.length === 0) {
          state.currentWord = null;
          renderWord();
          setFeedback("", "");
          clearAnswerDiff();
          return;
        }
        pickNextWord();
        resetForNewQuestion(true);
        showStorageWarningIfNeeded();
      }, 600);
      return;
    }

    // wrong
    state.consecutiveWrong = result.consecutiveWrong;
    state.wrongBook = Logic.upsertWrongBook(state.wrongBook, state.currentWord, input, nowIso());
    saveWrongBook();
    renderWrongBook();
    els.answerInput.classList.add("input-error");
    setFeedback(result.message, "error");
    renderAnswerDiff(input, result.correctAnswer, result.showAnswer);
    focusAndSelectInput();
  }

  function onToggleChange() {
    state.settings.showKana = !!els.toggleKana.checked;
    state.settings.showCn = !!els.toggleCn.checked;
    updateWordVisibility();
    saveSettings();
  }

  function readFileAsText(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("文件读取失败")); };
      reader.readAsText(file, "utf-8");
    });
  }

  async function handleImportWords() {
    var file = els.importWordsInput.files && els.importWordsInput.files[0];
    if (!file) {
      setWordbankMsg("请先选择一个词库 JSON 文件。", "error");
      return;
    }
    try {
      var text = await readFileAsText(file);
      var parsed = Logic.parseWordImport(text);
      if (!parsed.ok) {
        setWordbankMsg("导入失败：" + parsed.error, "error");
        return;
      }
      var mode = els.importWordsMode.value === "replace" ? "replace" : "add";
      var merged = Logic.mergeWordLists(state.words, parsed.words, mode);
      state.words = merged.words;
      saveWords();
      updateWordCount();
      state.previousKey = "";
      state.consecutiveWrong = 0;
      clearTimeout(state.advanceTimer);
      state.advancing = false;
      pickNextWord();
      resetForNewQuestion(true);
      if (mode === "replace") {
        setWordbankMsg("已替换词库，共 " + merged.words.length + " 条。", "ok");
      } else {
        setWordbankMsg("已添加 " + merged.added + " 条，跳过重复 " + merged.skipped + " 条，当前共 " + merged.words.length + " 条。", "ok");
      }
      els.importWordsInput.value = "";
    } catch (e) {
      setWordbankMsg("导入失败：" + (e && e.message ? e.message : "未知错误"), "error");
    }
  }

  function handleResetWords() {
    var ok = window.confirm("确定恢复为内置默认词库吗？当前导入的词库将被覆盖。");
    if (!ok) return;
    state.words = DEFAULT_WORDS.slice();
    saveWords();
    updateWordCount();
    state.previousKey = "";
    state.consecutiveWrong = 0;
    clearTimeout(state.advanceTimer);
    state.advancing = false;
    pickNextWord();
    resetForNewQuestion(true);
    setWordbankMsg("已恢复默认词库，共 " + state.words.length + " 条。", "ok");
  }

  function downloadJson(filename, data) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleExportWrongBook() {
    downloadJson("wrong-book.json", state.wrongBook);
    setWordbankMsg("已导出错题本（wrong-book.json）。", "ok");
  }

  async function handleImportWrongBook() {
    var file = els.importWrongInput.files && els.importWrongInput.files[0];
    if (!file) {
      setWordbankMsg("请先选择一个错题本 JSON 文件。", "error");
      return;
    }
    try {
      var text = await readFileAsText(file);
      var parsed = Logic.parseWrongBookImport(text);
      if (!parsed.ok) {
        setWordbankMsg("导入失败：" + parsed.error, "error");
        return;
      }
      var result = Logic.mergeWrongBooks(state.wrongBook, parsed.items);
      state.wrongBook = result.merged;
      saveWrongBook();
      renderWrongBook();
      setWordbankMsg("已导入错题本 " + parsed.items.length + " 条，新增 " + result.added + " 条，合并 " + result.updated + " 条。", "ok");
      els.importWrongInput.value = "";
    } catch (e) {
      setWordbankMsg("导入失败：" + (e && e.message ? e.message : "未知错误"), "error");
    }
  }

  function handleClearWrongBook() {
    if (!state.wrongBook.length) {
      setWordbankMsg("错题本已经是空的。", "");
      return;
    }
    var ok = window.confirm("确定清空错题本吗？此操作不可撤销。");
    if (!ok) return;
    state.wrongBook = [];
    saveWrongBook();
    renderWrongBook();
    setWordbankMsg("已清空错题本。", "ok");
  }

  function handleWrongListClick(e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-action="delete-wrong"]') : null;
    if (!btn) return;
    var key = btn.getAttribute("data-key");
    if (!key) return;
    var next = [];
    for (var i = 0; i < state.wrongBook.length; i++) {
      if (state.wrongBook[i].key !== key) next.push(state.wrongBook[i]);
    }
    state.wrongBook = next;
    saveWrongBook();
    renderWrongBook();
  }

  function bindEvents() {
    for (var i = 0; i < els.navBtns.length; i++) {
      els.navBtns[i].addEventListener("click", function (e) {
        var target = e.currentTarget.getAttribute("data-page-target");
        if (target) showPage(target);
      });
    }

    els.answerInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      }
    });

    els.toggleKana.addEventListener("change", onToggleChange);
    els.toggleCn.addEventListener("change", onToggleChange);

    els.importWordsBtn.addEventListener("click", handleImportWords);
    els.resetWordsBtn.addEventListener("click", handleResetWords);

    els.exportWrongBtn.addEventListener("click", handleExportWrongBook);
    els.importWrongBtn.addEventListener("click", handleImportWrongBook);
    els.clearWrongBtn.addEventListener("click", handleClearWrongBook);
    els.wrongList.addEventListener("click", handleWrongListClick);
  }

  function init() {
    cacheEls();
    loadState();
    applySettingsToUI();
    updateWordCount();
    renderWrongBook();
    pickNextWord();
    resetForNewQuestion(true);
    bindEvents();
    showPage("page-practice");
    showStorageWarningIfNeeded();
    if (state.words.length === 0) {
      setStatus("当前词库为空，请导入词库或恢复默认。", "error");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


