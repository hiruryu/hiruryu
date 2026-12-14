document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  const hasId = params.has('id');
  const view = params.get('view');

  // view が side のときは戻るボタンを出さない
  if (hasId && view !== 'side') {
    const back = document.createElement('div');
    back.className = 'back-to-top';
    back.innerHTML = `<a href="cdic.html">📖 辞書トップへ戻る</a>`;
    document.body.insertBefore(back, document.body.firstChild);
  }

  // ここでURLの状態を見てサイドバーの有無を判定させる
  syncUIWithURL();
});

let dictionary = {};     // 検索対象
let etymDictionary = {}; // 語源専用
const idToWord = {}; // ID → 単語 を引くためのマッピング
let searchResults = []; // 検索結果を保存する配列
let currentPage = 1; // 現在のページ番号
const itemsPerPage = 12; // 1ページに表示する単語数⁺
const itemsCognates = 20; // 1ページに表示する単語数⁺


function showMoreCognates() {
  const all = window._cognatesAll;
  const start = window._cognatesIndex;
  const step = window._cognatesStep;

  const next = all.slice(start, start + step);

  window._cognatesIndex += next.length;

  const html = next.map(([word, entry]) => {
    return createWordLink(word, entry);
  }).join("，");

  const list = document.getElementById("cognatesList");

  list.innerHTML += ", " + html;

  // 全表示したら
  if (window._cognatesIndex >= all.length) {
    document.getElementById("cognatesMore").style.display = "none";
  }

  // 閉じる表示
  document.getElementById("cognatesClose").style.display = "block";
}

function closeCognates() {
  const all = window._cognatesAll;
  const step = window._cognatesStep;

  const initial = all.slice(0, step);
  window._cognatesIndex = initial.length;

  const html = initial.map(([word, entry]) => {
    return createWordLink(word, entry);
  }).join(", ");

  // リストを初期状態に戻す
  document.getElementById("cognatesList").innerHTML = html;

  // 「もっと見る」を復活（まだ残りがある場合）
  if (all.length > step) {
    document.getElementById("cognatesMore").style.display = "";
  }

  // 「閉じる」を隠す
  document.getElementById("cognatesClose").style.display = "none";
}


function showMoreSimilars() {
  const start = window._similarsIndex;
  const end = start + window._similarsStep;

  const next = window._similarsAll.slice(start, end);

  const html = next.map(([word, entry]) => {
    return createWordLink(word, entry);
  }).join(", ");

  const list = document.getElementById("similarsList");

  if (list && html) {
    list.innerHTML += ", " + html;
  }
  window._similarsIndex = end;

  // 全表示したら
  if (window._similarsIndex >= window._similarsAll.length) {

    const more = document.getElementById("similarsMore");
    const close = document.getElementById("similarsClose");

    if (more) more.style.display = "none";
    if (close) close.style.display = "block";
  }
}

function closeSimilars() {
  const all = window._similarsAll;
  const step = window._similarsStep;

  const initial = all.slice(0, step);

  window._similarsIndex = initial.length;

  const html = initial.map(([word, entry]) => {
    return createWordLink(word, entry);
  }).join(", ");

  // 同類語リストを戻す
  document.getElementById("similarsList").innerHTML = html;

  // もっと見る復活
  if (all.length > step) {
    document.getElementById("similarsMore").style.display = "";
  }

  // 閉じるを隠す
  document.getElementById("similarsClose").style.display = "none";
}


// 単語をクリックした時にURLを更新し、詳細を表示する関数
function loadWord(word) {
  const data = dictionary[word];
  if (!data) return;

  const safeSearch = document.getElementById("safeSearchToggle").checked;
  if (safeSearch && data.safe === false) {
    alert("この語はセーフサーチが有効なため表示できません。セーフサーチをオフにしてください。");
    return;
  }

  const params = new URLSearchParams(window.location.search);
  params.set('id', data.id || word);

  const newURL = `${window.location.pathname}?${params.toString()}`;
  window.history.pushState({ word: word }, '', newURL);

  showDetails(word);
  syncUIWithURL();
  window.scrollTo(0, 0);
}

// 品詞ごとに CSS クラスを割り当てるための対応表
const partsStyles = {
  "名象": "meishou",
  "動詞": "doushi",
  "名飾": "meishoku",
  "副飾": "fukushoku",
  "包飾": "bunshoku",
  "副合辞<br>包飾": "bunshoku",
  "接辞": "fukuji",
  "離辞": "fukuji",
  "屈折接辞": "fukuji",
  "派生接辞": "fukuji",
  "離辞": "fukuji",
  "外詞": "kanto",
};

// 意味テキストから翻訳語を抽出する関数
// 検索用テキストの生成にも使用する
function removeAnnotations(text) {
  if (text === null || text === undefined) {
    return "";
  }

  return String(text)
    .replace(/［[^］]*］/g, "")
    .replace(/〈[^〉]*〉/g, "")
    .replace(/⫽[^⫽]*⫽/g, "")
    .replace(/（[^）]*）/g, "")
    .replace(/〔[^〕]*〕/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/【[^】]*】/g, "")
    .replace(/｟[^｠]*｠/g, "")
    .replace(/《[^》]*》/g, "")
    .replace(/\([^)]*\)/g, "")
    .trim();
}

// 括弧内を除外してからカンマで分割する
function extractTranslations(text) {
  const cleaned = removeAnnotations(text);
  return cleaned.split(/\s*,\s*/).filter(item => item !== "");
}

// 意味テキストを HTML に変換する関数
function renderMeaningText(text) {
  if (text === null || text === undefined) {
    return "";
  }

  let html = String(text);

  // HTML として解釈されないようにエスケープ
  html = html
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // ［ ... ］
  html = html.replace(
    /［([^］]*)］/g,
    '<span class="meaning-bracket square">［$1］</span>'
  );

  // 〈 ... 〉
  html = html.replace(
    /〈([^〉]*)〉/g,
    '<span class="meaning-bracket tri">〈$1〉</span>'
  );

  // ⫽ ... ⫽
  html = html.replace(
    /⫽([^⫽]*)⫽/g,
    '<span class="meaning-bracket slash">⫽$1⫽</span>'
  );

  // 〔 ... 〕
  html = html.replace(
    /〔([^〕]*)〕/g,
    '<span class="meaning-bracket square">〔$1〕</span>'
  );

  // [ ... ]
  html = html.replace(
    /\[([^\]]*)\]/g,
    '<span class="meaning-bracket square">[$1]</span>'
  );

  // 【 ... 】
  html = html.replace(
    /【([^】]*)】/g,
    '<span class="meaning-bracket corner">【$1】</span>'
  );

  // （ ... ）
  html = html.replace(
    /（([^）]*)）/g,
    '<span class="meaning-bracket round">（$1）</span>'
  );

  // ｟ ... ｠
  html = html.replace(
    /｟([^｠]*)｠/g,
    '<span class="meaning-bracket round">｟$1｠</span>'
  );

  // 《 ... 》
  html = html.replace(
    /《([^》]*)》/g,
    '<span class="meaning-bracket dtri">《$1》</span>'
  );

  // ( ... )
  html = html.replace(
    /\(([^)]*)\)/g,
    '<span class="meaning-bracket round">($1)</span>'
  );

  return html;
}

// 語素/変成体の判定
function isMorphemeOrVariant(entry) {
  if (!entry || !entry.etymology || !entry.etymology.intro) return false;

  const intro = Array.isArray(entry.etymology.intro)
    ? entry.etymology.intro
    : [entry.etymology.intro];

  return intro.some(t => {
    const str = String(t);
    return str.includes("語素");
  });
}

const seiiMap = {
  H: "￣",
  M: "ー",
  L: "＿"
};

// 声位を変換する関数
function renderSeii(seiiArray) {
  if (!seiiArray || !Array.isArray(seiiArray)) return "";
  return seiiArray
    .map(group => {
      const converted = group
        .split("")
        .map(char => seiiMap[char] || char)
        .join("");
      return `[${converted}]`;
    })
    .join(" ");
}

// 語源文中のIDを辞書リンクに変換
function resolveEtymologyText(text) {
  if (!text) return "";

  const pages = {
    c: "cdic.html",
    e: "../etym/etym.html",
    n: "../ndic/ndic.html",
    t: "../tdic/tdic.html",
    ng: "../ngdic/ngdic.html",
    r: "../rdic/rdic.html",
    p: "../pdic/pdic.html"
  };

  const placeholders = [];

  // ① 他辞書を一旦退避
  text = text.replace(/\b(c|e|t|n|ng|r|p):(\d+)\b/gi, (match, dict, id) => {

    const page = pages[dict];
    if (!page) return match;

    let extDict = null;
    if (dict === "e") extDict = etymDictionary;
    if (dict === "t") extDict = tdicDictionary;
    if (dict === "n") extDict = ndicDictionary;
    if (dict === "ng") extDict = ngdicDictionary;
    if (dict === "r") extDict = rdicDictionary;
    if (dict === "p") extDict = pdicDictionary;
    let word = id;
    let meaning = "";

    if (extDict) {
      for (const [w, data] of Object.entries(extDict)) {
        if (String(data.id) === id) {
          word = w;
          meaning = getFirstMeaning(data);
          const safeSearch = document.getElementById("safeSearchToggle")?.checked;
          if (safeSearch && data.safe === false) {
            placeholders.push(`<span class="etymology-hidden"></span>`);
            return placeholder;
          }
          break;
        }
      }
    }

    const placeholder = `__LINK${placeholders.length}__`;

    placeholders.push(
      `<a href="${page}?id=${id}" target="_blank" class="etymology-link">${word}<sup>+</sup></a><span class="link-meaning">（ ${meaning} ）</span>`
    );

    return placeholder;
  });

  // ② cdic ID
  text = text.replace(/\b(\d+)\b/g, (match, id) => {

    const word = idToWord[id];
    if (!word) return match;

    const entry = dictionary[word];
    if (!entry) return word;

    const safeSearch = document.getElementById("safeSearchToggle")?.checked;
    if (safeSearch && entry.safe === false) {
      return `<span class="etymology-hidden"></span>`;
    }

    let meaning = getFirstMeaning(entry);

    const part = Array.isArray(entry.part)
      ? entry.parts[0]
      : entry.parts ?? "";

    const partClass = partsStyles[part] ?? "";

    return `<a href="#"
onclick="loadWord('${word}'); return false;"
class="etymology-link ${partClass}">
${word}</a><span class="link-meaning">（ ${meaning} ）</span>`;
  });

  // ③ 他辞書リンクを戻す
  placeholders.forEach((link, i) => {
    text = text.replace(`__LINK${i}__`, link);
  });

  return text;
}

function createWordLink(word, entry) {
  const meaning = getFirstMeaning(entry);

  const part = Array.isArray(entry.part)
    ? entry.parts[0]
    : entry.parts ?? "";

  const partClass = partsStyles[part] ?? "";

  return `
    <a href="#"
       onclick="loadWord('${word}'); return false;"
       class="etymology-link ${partClass}">
       ${word}
    </a>
    <span class="meaning"><span class="link-meaning">（ ${meaning} ）</span></span>
  `;
}

// Markdown を HTML に変換して表示する関数
function renderMarkdown(md) {

  // null や undefined の場合は空文字
  if (md === null || md === undefined) return "";

  // Markdown を HTML に変換して表示する関数
  if (Array.isArray(md)) md = md.join('\n\n');

  try {
    const rawHtml = marked.parse(String(md)); // marked.js で Markdown → HTML
    return DOMPurify.sanitize(rawHtml); // DOMPurify で XSS を防ぐためにサニタイズ
  } catch (e) {
    console.error('renderMarkdown error:', e); // エラーが起きた場合はログ出力
    return DOMPurify.sanitize(String(md)).replace(/\n/g, '<br>'); // フォールバック：改行を <br> に変換
  }
}

// Markdown 内の <h5> 見出しをリンク化する処理
function processH5Links(text) {
  return text.replace(/<h5>(.*?)<\/h5>/g, (match, innerText) => {
    const trimmedText = innerText.trim();

    // 見出しテキストに対応するリンクを取得
    const mappedLink = linkMapping[trimmedText] || trimmedText;

    // 外部URLなら新しいタブで開く
    if (/^https?:\/\//.test(mappedLink)) {
      return `<h5><a href="${mappedLink}" target="_blank" rel="noopener noreferrer">${trimmedText}</a></h5>`;
    }
    // 内部リンクなら辞書内単語を読み込む
    return `<h5><a href="#" onclick="loadWord('${mappedLink}'); return false;">${trimmedText}</a></h5>`;
  });
}

window.toggleMeaning = function (el) {
  const parent = el.closest("ul");
  const hiddenItems = parent.querySelectorAll(".extraMeaning");

  if (hiddenItems.length === 0) return;

  const isHidden = getComputedStyle(hiddenItems[0]).display === "none";

  hiddenItems.forEach(item => {
    item.style.display = isHidden ? "list-item" : "none";
  });

  el.textContent = isHidden
    ? "閉じる"
    : el.textContent.replace("閉じる", "もっと見る");
};

// 性的な意味の表示 / 非表示 を切り替えるボタン
function toggleVulgarMeaning(linkElem) {
  const span = linkElem.nextElementSibling;
  if (span.style.display === "none") {
    span.style.display = "inline";
    linkElem.textContent = "性的な意味を非表示";
  } else {
    span.style.display = "none";
    linkElem.textContent = "性的な意味を表示";
  }
}
// 検索用正規化（厳密：ひらがな/カタカナ同一視、ラテンは小文字化。
// アクセント（結合鋭アクセント U+0301）のみ除去する。ö́→ö、á→a のように
// 強勢の位置は無視するが、ö/ë/å/ũ と o/e/a/u の区別は残す）
function normalizeForSearch(input) {
  if (input === null || input === undefined) return "";
  let s = String(input);

  // 互換文字を統一（全角→半角等）
  s = s.normalize('NFKC');

  // カタカナ → ひらがな
  s = Array.from(s).map(ch => {
    const cp = ch.codePointAt(0);
    if (cp >= 0x30A1 && cp <= 0x30F6) {
      return String.fromCodePoint(cp - 0x60);
    }
    return ch;
  }).join('');

  // 小文字化し、アクセント（U+0301）のみ除去して NFC に戻す
  // （ö/ë の ¨、å の ˚、ũ の ˜ は除去しない）
  return s.toLowerCase().normalize('NFD').replace(/\u0301/g, '').normalize('NFC');
}

// あいまい検索用：記号をすべて除去（ö→o、ë→e、å→a、ũ→u 等。アクセントも含む）
function stripDiacritics(s) {
  return String(s).normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
}
function normalizeForFuzzySearch(input) {
  return stripDiacritics(normalizeForSearch(input));
}

function syncUIWithURL() {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const viewMode = params.get("view");
  const sidebar = document.querySelector('.sidebar');
  const detailsContainer = document.getElementById("details");
  const placeholder = document.getElementById("placeholder");
  const safeSearch = document.getElementById("safeSearchToggle").checked;

  if (id) {
    const word = idToWord[id] || id;

    if (dictionary && dictionary[word]) {
      const entry = dictionary[word];
      if (safeSearch && entry && entry.safe === false) {
        detailsContainer.innerHTML = `<p class="placeholder">この語はセーフサーチが有効なため表示できません。</p>`;
        if (placeholder) placeholder.style.display = 'none';
      } else {
        showDetails(word);
        if (placeholder) placeholder.style.display = 'none';
      }
    }

    // UI 切り替えは辞書の有無に関係なく必ず行う
    if (viewMode === 'side') {
      sidebar.style.display = 'block';
      document.body.classList.remove('detail-view');
    } else {
      sidebar.style.display = 'none';
      document.body.classList.add('detail-view');
    }

  } else {
    // id が無いときは一覧モード
    sidebar.style.display = 'block';
    document.body.classList.remove('detail-view');
    detailsContainer.innerHTML = '';
    placeholder.style.display = 'block';
  }
}

// JSON辞書を読み込んで……
Promise.all([
  fetch('Cdic.json').then(r => r.json()),
  fetch('../etym/Etym.json').then(r => r.json()),
  fetch('../tdic/Tdic.json').then(r => r.json()),
  fetch('../ndic/Ndic.json').then(r => r.json()),
  fetch('../ngdic/Ngdic.json').then(r => r.json()),
  fetch('../rdic/Rdic.json').then(r => r.json()),
  fetch('../pdic/Pdic.json').then(r => r.json())
]).then(([dicData, oldData, tdicData, ndicData, ngdicData, rdicData, pdicData]) => {

  dictionary = { ...dicData };
  etymDictionary = oldData;
  tdicDictionary = tdicData;
  ndicDictionary = ndicData;
  ngdicDictionary = ngdicData;
  rdicDictionary = rdicData;
  pdicDictionary = pdicData;
  // 語源リンク用
  const linkDictionary = { ...dicData };

  for (const [word, data] of Object.entries(linkDictionary)) {
    if (data.id != null) {
      idToWord[String(data.id)] = word;
    }
  }

  function renderEtymology(etymology) {
    if (!etymology) return "";

    let html = "";

    if (etymology.intro) {
      const intro = Array.isArray(etymology.intro)
        ? etymology.intro
        : [etymology.intro];
      html += intro
        .map(line => resolveEtymologyText(line))
        .join("<br>");
    }
    return html;
  }

  // 検索高速化のため、正規化済みデータを事前計算して保存
  for (const [word, data] of Object.entries(dictionary)) {
    // 単語キーを正規化
    const keyClean = removeAnnotations(word);
    data._normKey = normalizeForSearch(keyClean);
    data._normKeyF = stripDiacritics(data._normKey);

    // 意味を正規化
    const meaningText = data.meaning
      ? (Array.isArray(data.meaning) ? data.meaning.join(' ') : String(data.meaning))
      : "";
    data._normMeaning = normalizeForSearch(removeAnnotations(meaningText));
    data._normMeaningF = stripDiacritics(data._normMeaning);

    // variants1 / variants2 を統合
    const variants = [];
    if (data.variants1) variants.push(...(Array.isArray(data.variants1) ? data.variants1 : [data.variants1]));
    if (data.variants2) variants.push(...(Array.isArray(data.variants2) ? data.variants2 : [data.variants2]));
    data._normVariants = normalizeForSearch(variants.join(' '));
    data._normVariantsF = stripDiacritics(data._normVariants);

    // vulgarMeaning も検索対象にする
    const vul = data.vulgarMeaning ? (Array.isArray(data.vulgarMeaning) ? data.vulgarMeaning.join(' ') : String(data.vulgarMeaning)) : "";
    data._normVulgar = normalizeForSearch(removeAnnotations(vul));
    data._normVulgarF = stripDiacritics(data._normVulgar);

    // 縫言録も検索対象にする
    let kanjiReadings = "";
    if (data.kanji) {
      const nui = Array.isArray(data.kanji.nui)
        ? data.kanji.nui
        : (data.kanji.nui ? [data.kanji.nui] : []);

      const chel = Array.isArray(data.kanji.chel)
        ? data.kanji.chel
        : (data.kanji.chel ? [data.kanji.chel] : []);

      kanjiReadings = [...nui, ...chel].join(" ");
    }

    // 正規表現を使わない安全な記号除去
    const symbolsToRemove = [
      "-", "‐", "‑", "–", "—", "―", "_",
      "(", ")", "［", "］", "〈", "〉", "⫽", "⫽", "「", "」",
      "[", "]", "{", "}", "<", ">"
    ];

    let cleanedKanjiReadings = kanjiReadings;
    symbolsToRemove.forEach(sym => {
      cleanedKanjiReadings = cleanedKanjiReadings.split(sym).join(" ");
    });

    cleanedKanjiReadings = cleanedKanjiReadings.replace(/\s+/g, " ").trim();

    // 正規化して保存
    data._normKanjiReadings = normalizeForSearch(cleanedKanjiReadings);
    data._normKanjiReadingsF = stripDiacritics(data._normKanjiReadings);


    try {
      // 活用形を生成するよ
      const inflRaw = (typeof generateInflections === "function") ? generateInflections(word) || [] : [];
      // 配列に変換するよ
      const inflArray = Array.isArray(inflRaw) ? inflRaw : Object.values(inflRaw || {});
      // 注釈除去するよ
      const inflCleanArray = inflArray
        .map(i => i == null ? "" : removeAnnotations(String(i)).trim())
        .filter(Boolean);

      data._inflArray = inflCleanArray;

      // 検索用正規化
      data._normInflArray = inflCleanArray.map(i => normalizeForSearch(i));
      data._normInflArrayF = data._normInflArray.map(stripDiacritics);
      data._normInflText = data._normInflArray.join(' ');
      data._normInflTextF = stripDiacritics(data._normInflText);
    } catch (e) {
      // エラー時は空配列にしてね！
      data._inflArray = [];
      data._normInflArray = [];
      data._normInflArrayF = [];
      data._normInflText = "";
      data._normInflTextF = "";
    }
  }

  for (const [word, data] of Object.entries(dictionary)) {
    if (data.id != null) {
      idToWord[String(data.id)] = word;
    }
  }

  // URLパラメータから単語を取得するよ！
  function getWordFromParam() {
    const params = new URLSearchParams(location.search);
    const id = params.get("id");
    if (!id) return null;
    if (idToWord[id]) return idToWord[id];
    if (dictionary[id]) return id;
    return null;
  }
  const initial = getWordFromParam();

  // 活用キャッシュ作成
  buildInflectionCache();
  // URLで指定した単語を表示するよ！
  if (initial) {
    showDetails(initial);
    placeholder.style.display = 'none';
    wordList.innerHTML = '';
    pageInfoSpan.textContent = '';
    prevPageBtn.disabled = true;
    nextPageBtn.disabled = true;
  }
  syncUIWithURL();
}).catch(error => console.error("JSON読み込みエラー:", error));

// ↓セーフサーチトグルの設定だよ↓
document.getElementById("safeSearchToggle").addEventListener("change", () => {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  // 単語ページなら再表示
  if (id) {
    const word = idToWord[id];
    if (word) showDetails(word);
    return;
  }
  // 検索結果なら再検索
  performSearch();
});

// DOM要素を取得するよ
const searchBox = document.getElementById("searchBox");
const searchModeSelect = document.getElementById("searchMode");
const fuzzySearchCheckbox = document.getElementById("fuzzySearch");
const wordList = document.getElementById("wordList");
const details = document.getElementById("details");
const placeholder = document.getElementById("placeholder");
const prevPageBtn = document.getElementById("prevPage");
const nextPageBtn = document.getElementById("nextPage");
const pageInfoSpan = document.getElementById("pageInfo");
function getEntry(word) {
  return dictionary[word];
}

// ID抽出関数
function extractEtymologyIDs(data) {
  const ids = [];
  if (!data.etymology) return ids;

  // 配列でなければ配列に変換
  const etymList = Array.isArray(data.etymology)
    ? data.etymology
    : [data.etymology];

  etymList.forEach(text => {
    if (typeof text !== "string") return;

    // 数字IDを全部取得
    const matches = text.match(/\d+/g);
    if (matches) {
      ids.push(...matches);
    }
  });
  return ids;
}

function extractEtymologyIDs(entry) {
  const ids = [];
  if (!entry.etymology || !entry.etymology.intro) return ids;
  const texts = Array.isArray(entry.etymology.intro)
    ? entry.etymology.intro
    : [entry.etymology.intro];
  texts.forEach(text => {
    const matches = String(text).match(/\d+/g);
    if (matches) ids.push(...matches);
  });
  return ids;
}

// 意味を1つ取得する関数
function getFirstMeaning(entry) {
  if (!entry || !entry.meaning) return "";

  // 配列なら最初の要素
  let m = Array.isArray(entry.meaning)
    ? entry.meaning[0]
    : entry.meaning;

  // 注釈削除
  m = removeAnnotations(m);

  // 「、」「,」「，」区切りなら最初だけ、末尾の「。」も取る
  return m.split(/[、,，]/)[0].trim().replace(/。+$/, "");

}

// 語リスト表示生成
function buildWordList(list) {
  return list.map(([word, entry]) => {
    const meaning = getFirstMeaning(entry);
    return `<a href="#" onclick="loadWord('${word}'); return false;">
              ${word}
            </a><span class="meaning"><span class="link-meaning">（ ${meaning} ）</span></span>`;
  }).join(", ");
}

// 類義語自動生成
function getSynonyms(data) {
  return Object.entries(dictionary).filter(([word, entry]) => {
    // 自分自身を除外
    if (entry.id === data.id) return false;
    // meaningがない場合除外
    if (!entry.meaning || !data.meaning) return false;
    // 意味一致
    return entry.meaning === data.meaning;
  });
}

// 関連語
function getCognates(data) {
  const myID = String(data.id);
  const sourceIDs = extractEtymologyIDs(data);

  return Object.entries(dictionary).filter(([word, entry]) => {
    // * から始まるものは除外する
    if (word.startsWith("*")) return false;

    // 1. 自分自身は除外
    if (entry.id === data.id) return false;

    // 2. 相手（表示候補）が「語素」なら除外
    if (isMorphemeOrVariant(entry)) return false;

    const entryIDs = extractEtymologyIDs(entry);

    // 3. 自分の語源に含まれる語（親）なら表示
    if (sourceIDs.includes(String(entry.id))) return true;

    // 4. 自分が語源になっている語（子）なら表示
    if (entryIDs.includes(myID)) return true;

    // 5. 同じ語源を共有する語（兄弟）の判定
    return entryIDs.some(id => {
      // 共通の語源 ID を持っているか？
      if (sourceIDs.includes(id)) {
        // その共通 ID の語が「語素」でないかチェック
        // idToWord などを使って辞書から引き、語素判定をかける
        const sourceWord = idToWord[id];
        const sourceEntry = dictionary[sourceWord];

        // 共通の語源が語素でない場合のみ true（関連語とする）
        return !isMorphemeOrVariant(sourceEntry);
      }
      return false;
    });
  });
}


// 同類語
function getSimilarWords(data) {
  // 1. 自分のタグを配列に標準化。かつ「ー」や空文字を除外
  const normalize = (t) => {
    if (!t) return [];

    // 配列化
    const arr = Array.isArray(t) ? t : [t];

    // 無効タグ除外
    return arr.filter(v => v && v !== "ー" && v !== "-");
  };

  const myTags = normalize(data.tag);

  // 自分がタグを持っていないなら、同類語は探さない
  if (myTags.length === 0) return [];

  return Object.entries(dictionary).filter(([word, entry]) => {
    // 自分自身を除外
    if (entry.id === data.id) return false;

    // 2. 相手のタグも同様に標準化
    const entryTags = normalize(entry.tag);

    // 相手が有効なタグを持っていないなら除外
    if (entryTags.length === 0) return false;

    // * から始まるものは除外する
    if (word.startsWith("*")) return false;

    // 3. 共通するタグが1つでもあるか判定
    return myTags.some(tag => entryTags.includes(tag));

  });
}

// 単語の詳細表示についてだよ！
function showDetails(word) {
  const data = getEntry(word);
  if (!data) {
    alert("単語「" + word + "」の詳細が見つかりません。");
    return;
  }

  let tableHTML = "";
  let conjugations = {};
  // 配列の処理関数
  function renderCell(value) {
    if (value == null) return " — ";

    // 配列なら複数行表示
    if (Array.isArray(value)) {
      return value.map(v => `<div>${v}</div>`).join("");
    }

    return value;
  }


  // 名象の場合
  if (data.parts === "名象") {
    const isUnique = data.unique === true;
    // 活用情報を取得するよ
    const { word: w, stem, stem2, stem3 = stem, long_stem = stem, type, ruletype } = data;
    raw = getConjN(w, stem, long_stem, stem2, stem3, type, ruletype, data.baseOverrides) || {};

    // overrideを適用
    if (data.overrides) {
      for (const key in data.overrides) {
        const val = data.overrides[key];

        if (val === null) {
          delete raw[key]; // 削除
        } else {
          raw[key] = val;  // 上書き
        }
      }
    }

    conjugations = raw;
    // 活用が無い場合はメッセージを出すよ
    if (Object.keys(conjugations).length === 0) {
      tableHTML = `<tr><td colspan="9">この単語は活用型がありません。</td></tr>`;
    } else {
      // 格だよ！
      const rows = [
        { label: "基格", prefix: "" },
        { label: "獣形", prefix: "f_" },
        { label: "能格", prefix: "e_" },
        { label: "与格", prefix: "d_" },
        { label: "奪格", prefix: "g_" },
        { label: "具格", prefix: "i_" },
        { label: "処格", prefix: "l_" },
        { label: "呼称形", prefix: "v_" },
        { label: "包括形", prefix: "in_" }
      ];
      // 数や形などの列だよ！
      const columns = ["ansC", "anpC"];

      // HTMLテーブルを生成するよ！
      tableHTML = rows.map((row, i) => {
        const cells = columns.map(col => {
          const key = row.prefix + col;
          let value = renderCell(conjugations[key]);
          // 特有語なら特定列を空にする
          if (isUnique && ["anpC"].includes(col)) {
            value = " — ";
          }
          return `<td class="con">${value}</td>`;
        }).join("");

        return `<tr class="con${i + 1}"><td class="conname">${row.label}</td>${cells}</tr>`;
      }).join("\n");
    }

    // 動詞の場合
  } else if (data.parts === "動詞") {
    let conjugations = {};
    if (data.stem) {
      conjugations = getConjV(
        data.word,
        data.stem,
        data.long_stem,
        data.stem2,
        data.stem3,
        data.type,
        data.ruletype,
        data.baseOverrides
      ) || {};
    }
    // overrideを適用
    if (data.overrides) {
      for (const key in data.overrides) {
        const val = data.overrides[key];

        if (val === null) {
          delete conjugations[key];
        } else {
          conjugations[key] = val;
        }
      }
    }
    // 接続形（接頭辞・接尾辞とくっつくときの形）
    // cstem が指定された語だけ語幹を差し替えて生成し、無ければ通常形と同じ
    let connective = { ...conjugations };
    const connForms = generateConnective(data, data.word);
    if (connForms) connective = connForms;
    // 現在完結相は形が無い（ー）ので、接続形は stem1 をそのまま表示する
    if (connective.n === "ー" && data.stem) connective.n = data.stem;
    if (Object.keys(conjugations).length === 0) {
      tableHTML = `<tr><td colspan="4">この語には活用データがありません。</td></tr>`;
    } else {
      function makeCell(baseKey) {
        const base = conjugations[baseKey];
        const gerund = conjugations[`${baseKey}_gerund`];
        const conn = connective[baseKey];
        const tipLines = [];
        if (gerund != null) tipLines.push(`動名詞形：${renderCell(gerund)}`);
        if (conn != null) {
          const connText = (Array.isArray(conn) ? conn : String(conn).split("<br>"))
            .map(v => `-${v}-`).join("<br>");
          tipLines.push(`接続形：${connText}`);
        }

        return `
    <td class="con">
      <span class="con-hover">
        ${renderCell(base)}
        ${tipLines.length
            ? `<span class="gerund-tooltip">${tipLines.join("<br>")}</span>`
            : ""
          }
      </span>
    </td>
  `;
      }

      const rows = [
        { label: "完結相", keys: ["p", "n", "f"] },
        { label: "進行相", keys: ["sp", "sn", "sf"] },
        { label: "完了相", keys: ["dp", "dn", "df"] },
        { label: "反復相", keys: ["mp", "mn", "mf"] }
      ];


      const rows2 = [
        { label: "完結相", keys: ["ne", "fe"] },
        { label: "進行相", keys: ["sne", "sfe"] },
        { label: "完了相", keys: ["dne", "dfe"] },
        { label: "反復相", keys: ["mne", "mfe"] }
      ];

      tableHTML = rows.map((row, i) => {
        const cells = row.keys
          .map(key => makeCell(key))
          .join("");

        return `<tr class="con${i + 1}">
            <td class="conname">${row.label}</td>
            ${cells}
            
          </tr>`;
      }).join("");

      tableHTML2 = rows2.map((row2, i) => {
        const cells = row2.keys
          .map(key => makeCell(key))
          .join("");

        return `<tr class="con${i + 1}">
            <td class="conname">${row2.label}</td>
            ${cells}
            
          </tr>`;
      }).join("");
    }

    // 名飾詞の場合
  } else if (data.parts === "名飾") {
    const { word: w, stem, stem2, stem3 = stem, long_stem = stem, type, ruletype } = data;
    raw = getConjA(w, stem, long_stem, stem2, stem3, type, ruletype, data.baseOverrides) || {};

    if (data.overrides) {
      for (const key in data.overrides) {
        const val = data.overrides[key];

        if (val === null) {
          delete raw[key]; // 削除
        } else {
          raw[key] = val;  // 上書き
        }
      }
    }

    conjugations = raw;
    // 活用が無い場合はメッセージを出すよ
    if (Object.keys(conjugations).length === 0) {
      tableHTML = `<tr><td colspan="7">この名飾詞は活用型がありません。</td></tr>`;
    } else {
      const rows = [
        { label: "基格一致", prefix: "" },
        { label: "獣/能格一致", prefix: "f_" },
        { label: "与/呼格一致", prefix: "d_" },
        { label: "奪/具格一致", prefix: "e_" },
        { label: "処格一致", prefix: "ad_" },
        { label: "叙述形", prefix: "h_" }
      ];
      // 数や形などの列だよ！
      const columns = ["s", "s2", "s3", "p", "p2", "p3"];

      // HTMLテーブルを生成するよ！
      tableHTML = rows.map((row, i) => {
        const cells = columns.map(col => {
          const key = row.prefix + col;
          let value = renderCell(conjugations[key]);

          return `<td class="con">${value}</td>`;
        }).join("");

        return `<tr class="con${i + 1}"><td class="conname">${row.label}</td>${cells}</tr>`;
      }).join("\n");
      // 副飾形（単一形。6列にまたがって表示）
      if (conjugations.adv) {
        tableHTML += `\n<tr class="con${rows.length + 1}"><td class="conname">副飾形</td><td class="con" colspan="6">${renderCell(conjugations.adv)}</td></tr>`;
      }
    }

    // 活用が無い場合
    if (Object.keys(conjugations).length === 0) {
      tableHTML = `<tr><td colspan="6">この動詞は活用型がありません。</td></tr>`;
    }
  }

  // セーフサーチON/OFFの状態を取得
  const safeSearch = document.getElementById("safeSearchToggle").checked;
  let meaningsHTML = "";
  const MAX_VISIBLE = 10;

  if (data.meaning) {
    // 配列ならそのまま、文字列ならカンマ分割
    const meanings = Array.isArray(data.meaning)
      ? data.meaning
      : data.meaning.split(",").map(s => s.trim());

    // 意味の番号
    const circles = [
      "①", "②", "③", "④", "⑤",
      "⑥", "⑦", "⑧", "⑨", "⑩",
      "⑪", "⑫", "⑬", "⑭", "⑮",
      "⑯", "⑰", "⑱", "⑲", "⑳"
    ];

    // liタグで意味リストを生成
    meaningsHTML = meanings.map((m, i) => {
      const extraClass = i >= MAX_VISIBLE ? " extraMeaning" : "";
      const circleNumber = circles[i] || `(${i + 1})`;

      return `
      <li class="detailList${extraClass}">
        <span class="number">${circleNumber}</span>
        <span class="text">${renderMeaningText(m)}</span>
      </li>
    `;
    }).join("");

    // 件数が多いときだけボタン追加
    if (meanings.length > MAX_VISIBLE) {
      const hiddenCount = meanings.length - MAX_VISIBLE;

      meaningsHTML += `
      <li class="detailList toggleWrapper">
        <a href="#" class="toggleMeaning"
           onclick="toggleMeaning(this); return false;">
           もっと見る（+${hiddenCount}）
        </a>
      </li>
    `;
    }
  }

  // vulgarMeaning が存在し、セーフサーチがOFFの場合
  if (data.vulgarMeaning && !safeSearch) {
    let vulgarListHTML = "";
    if (Array.isArray(data.vulgarMeaning)) {
      vulgarListHTML = data.vulgarMeaning.map(item => `<li class="detailList">${item}</li>`).join("");
    } else {
      vulgarListHTML = `<li class="detailList">${data.vulgarMeaning}</li>`;
    }

    // 「俗語意味を表示」トグルUIを追加
    meaningsHTML += `
    <li class="detailList">
      <a href="#" class="toggleVulgar" onclick="toggleVulgarMeaning(this); return false;">俗的な意味を表示</a>
      <ul class="vulgarList" style="display: none;">
        ${vulgarListHTML}
      </ul>
    </li>
  `;
  }

  let leftRows = []; // 左側テーブル行
  let bottomRows = []; // 下部テーブル行

  // 各項目のHTMLを格納
  const pairedRows = [];

  // 品詞
  const partClass = partsStyles[data.parts] ?? "";
  const partHTML = `
  <th>属性</th>
  <td class="${partClass}">${data.parts || ""}</td>
`;

  // タグ
  const tagHTML = `
  <th>タグ</th>
  <td class="t-td">${data.tag
      ? (Array.isArray(data.tag) ? data.tag.join(", ") : data.tag)
      : ""}</td>
`;

  // 発音
  const pronunciationHTML = `
  <th>発音</th>
  <td class="pronunciation">${data.pronunciation || ""}</td>
`;

  // 声位
  const seiiHTML = data.seii
    ? `<th>声位</th><td class="seii">${renderSeii(data.seii)}</td>`
    : "";

  // 潜在形
  const lexemicHTML = data.lexemic
    ? `<th>潜在形</th><td class="maincolor">${data.lexemic}</td>`
    : "";

  // 接辞形
  let fixHTML = "";
  if (data.fix) {
    const fix = Array.isArray(data.fix)
      ? data.fix
      : data.fix.split(",").map(s => s.trim());

    fixHTML = fix.map(f => `<li>${f}</li>`).join("");
  }

  const fixRowHTML = fixHTML
    ? `<th>接辞形</th><td class="maincolor"><ul class="fixList">${fixHTML}</ul></td>`
    : "";

  // 異形
  const variHTML = data.vari
    ? `<th>異形</th><td class="variList">${data.vari}</td>`
    : "";

  // 屈折型
  let typeHTML = "";
  if (data.type) {
    const formattedType = data.type
      .replace(/（[^）]+）/g, m => `<span class="type-note">${m}</span>`)
      .replace(/<span class="type-note">/g, '<br><span class="type-note">');

    typeHTML = `<th>屈折型</th><td class="type">${formattedType}</td>`;
  }

  // 2項目ずつ横並びの行を生成
  // 2項目を横並びにする。存在しない項目は空欄にせず、残った項目を横幅いっぱいにする
  function makePairedRow(left, right) {
    if (!left && !right) return "";

    // 両方ある場合は左右に並べる
    if (left && right) {
      return `<tr>${left}${right}</tr>`;
    }

    // 片方だけある場合は、項目名1列＋値3列にする
    const item = left || right;

    return `<tr>${item
      .replace(/<th\b[^>]*>/, match => match)
      .replace(/<td\b([^>]*)>/, '<td$1 colspan="3">')
      }</tr>`;
  }

  // 指定した順番で横並びにする
  leftRows.push(makePairedRow(partHTML, tagHTML));
  leftRows.push(makePairedRow(pronunciationHTML, seiiHTML));
  leftRows.push(makePairedRow(lexemicHTML, fixRowHTML));
  leftRows.push(makePairedRow(variHTML, typeHTML));

  // 意味欄をテーブルの下に縦一列で配置
  leftRows.push(`
  <tr>
    <th>意味</th>
    <td colspan="3">
      <ul class="meaningList">${meaningsHTML}</ul>
    </td>
  </tr>
`);

  // URLを自動リンク化する関数
  function processH5Links(text) {
    if (Array.isArray(text)) {
      text = text.join(' ');
    }
    return text.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1">$1</a>');
  }

  // 語源表示処理
  if (data.etymology) {
    let introHTML = "";
    // 語源説明
    if (data.etymology.intro) {
      if (Array.isArray(data.etymology.intro)) {
        // リスト形式
        introHTML = `<ul class="e-list">` +
          data.etymology.intro.map(item => `<li>${processH5Links(item)}</li>`).join('') +
          `</ul>`;
      } else {
        // 単文の場合
        introHTML = `<p class="etymology-intro">${processH5Links(data.etymology.intro)}</p>`;
      }
    }

    // 音変化表
    let changesTable = "";
    if (data.etymology.changes && data.etymology.changes.length > 0) {
      changesTable = `<table class="inner-table"><tbody>`;
      changesTable += data.etymology.changes.map(change => {
        const note = change.note ? " " + processH5Links(change.note) : "";
        return `<tr><td>${processH5Links(change.form)}<span class="marker-span">${note}</span></td></tr>`;
      }).join("");
      changesTable += `</tbody></table>`;
    }

    // HTML内の余計な改行や<p>を除去する関数
    const safeInline = s => String(s || '').trim().replace(/\s*\n+\s*/g, ' ').replace(/<\/?p[^>]*>/g, '');

    // 語源表示の最終構築
    if (data.etymology && (data.etymology.intro || (data.etymology.changes && data.etymology.changes.length > 0))) {
      let introHTML = "";
      // intro がある場合
      if (data.etymology.intro) {
        // 配列ならリストとして表示
        if (Array.isArray(data.etymology.intro)) {
          introHTML = '<ul class="e-list">' +
            data.etymology.intro.map(item => {
              const resolved = resolveEtymologyText(item);
              const processed = processH5Links ? processH5Links(resolved) : resolved;
              return `<li>${safeInline(processed)}</li>`;
            }).join('') +
            '</ul>';
        } else {
          // 文字列なら段落として表示
          introHTML = `<p class="etymology-intro">${safeInline(processH5Links ? processH5Links(data.etymology.intro) : data.etymology.intro)}</p>`;
        }
      }

      let changesTable = "";
      // 語形変化の履歴がある場合
      if (data.etymology.changes && data.etymology.changes.length > 0) {
        changesTable = '<table class="inner-table"><tbody>' +
          // 各変化を1行ずつ作成
          data.etymology.changes.map(change => {
            // 語形
            const formHtml = `<span class="change-form">${safeInline(renderMarkdown ? renderMarkdown(change.form) : (processH5Links ? processH5Links(change.form) : change.form))}</span>`;
            // 注釈
            const noteRaw = change.note ? (renderMarkdown ? renderMarkdown(change.note) : (processH5Links ? processH5Links(change.note) : change.note)) : '';
            const noteHtml = noteRaw ? `<span class="change-note">${safeInline(noteRaw)}</span>` : '';
            return `<tr class="change-row"><td>${formHtml}${noteHtml}</td></tr>`;
          }).join('') +
          '</tbody></table>';
      }

      // 語源を下部テーブルに追加
      bottomRows.push(`<tr><th>語源</th><td colspan="3">${introHTML}${changesTable}</td></tr>`);
    }
  }

  // 見出しクラス決定（品詞による色分け）
  let headerClass = partsStyles[data.parts] || "default";

  // 単語詳細テーブルの本体生成
  let detailsHTML = `
  <table>
    <thead>
      <tr>
        <th class="heading-cell ${headerClass}" colspan="4">
        <span class="word">${word}</span>
        </th>
      </tr>
    </thead>
    <tbody class="detailTable">
      ${leftRows.join("\n")}
      ${bottomRows.join("\n")}
    </tbody>
  </table>
`;

  // 漢字辞典セクションの表示処理
  let kanjiHTML = "";
  if (data.kanji && data.kanji.title) {
    let nuiList = "";
    let chelList = "";

    // 縫読のリスト化
    if (data.kanji.nui) {
      const nuiArr = Array.isArray(data.kanji.nui) ? data.kanji.nui : [data.kanji.nui];
      nuiList = nuiArr.map(item => `<li>${item}</li>`).join("");
    }

    // 智読のリスト化
    if (data.kanji.chel) {
      const chelArr = Array.isArray(data.kanji.chel) ? data.kanji.chel : [data.kanji.chel];
      chelList = chelArr.map(item => `<li>${item}</li>`).join("");
    }

    kanjiHTML = `
    <table class="detailTable">
      <tbody>
        <tr>
          <th id="stripeth" rowspan="3">縫言録</th>
          <th>対応漢字</th>
          <td colspan="2">
            <span class="kanji-main">【 ${data.kanji.title} 】</span>
          </td>
        </tr>
        <tr>
          <th>伝音</th>
          <td colspan="2">
            <ul class="kanji-list">${nuiList || "<li>ー</li>"}</ul>
          </td>
        </tr>
        <tr>
          <th>解音</th>
          <td colspan="2">
            <ul class="kanji-list">${chelList || "<li>ー</li>"}</ul>
          </td>
        </tr>
      </tbody>
    </table>`;
  }

  // 構築したHTMLをdetailsHTMLに連結
  if (kanjiHTML) {
    detailsHTML += kanjiHTML;
  }

  // 一般言語学メモ（note1）
  let note1HTML = "";
  if (data.note1) {
    const notes = Array.isArray(data.note1)
      ? data.note1
      : data.note1.split(",").map(s => s.trim());
    note1HTML = notes.map(note => {
      const resolved = resolveEtymologyText(note);
      const processed = processH5Links(resolved);
      return `<li class="noteList">${processed}</li>`;
    }).join("");
  }
  if (note1HTML) {
    detailsHTML += `<table class="detailTable">
          <tbody>
          <tr>
            <th id="stripeth">一般言語学</th>
            <td colspan="3">
          <ul>
            ${note1HTML}
          </ul> 
          </td>
          </tr>
          </tbody>
          </table>`;
  }


  // 智語解説タイトル
  let note2TitleHTML = "";
  if (data.note2 && data.note2.title) {
    const titles = Array.isArray(data.note2.title)
      ? data.note2.title
      : data.note2.title.split(",").map(s => s.trim());
    note2TitleHTML = titles.map(title => {
      return `<div class="note2-title">${title}</div>`;
    }).join("");
  }

  // 智語解説本文
  let note2HTML = "";
  if (data.note2) {
    let note2TextHTML = "";
    if (data.note2.txt) {

      const notes = Array.isArray(data.note2.txt)
        ? data.note2.txt
        : data.note2.txt.split(",").map(s => s.trim());
      note2TextHTML = notes.map(note => {
        note = resolveEtymologyText(note);
        const processedNote = note.replace(/<h5>(.*?)<\/h5>/g, (match, innerText) => {
          const key = innerText.replace(/^⇒\s*/, '').trim();
          const linkWord = linkMapping[key] || key;
          return `<h5><a href="#" onclick="loadWord('${linkWord}'); return false;">${innerText.trim()}</a></h5>`;
        });
        return `<li class="noteList">${processedNote}</li>`;
      }).join("");
    }

    // note2 の画像
    let note2ImgHTML = "";
    if (data.note2.img) {
      const images = Array.isArray(data.note2.img)
        ? data.note2.img
        : [data.note2.img];
      note2ImgHTML = images.map(imgTag => imgTag).join("");
    }
    // note2 を表示
    if (note2TitleHTML || note2TextHTML || note2ImgHTML) {
      detailsHTML += `<table class="detailTable">
    <tbody>
      <tr>
        <th id="stripeth">智語解説</th>
        <td colspan="3">
          ${note2TitleHTML ? note2TitleHTML : ""}
          ${note2TextHTML ? `<ul>${note2TextHTML}</ul>` : ""}
          ${note2ImgHTML ? note2ImgHTML : ""}
        </td>
      </tr>
    </tbody>
  </table>`;
    }
  }

  // 備考（note3）
  let note3HTML = "";
  if (data.note3) {
    const notes = Array.isArray(data.note3)
      ? data.note3
      : data.note3.split(",").map(s => s.trim());
    note3HTML = notes.map(note => {
      // <h5>タグ内の単語を辞書リンク化
      note = resolveEtymologyText(note);
      const processedNote = note.replace(/<h5>(.*?)<\/h5>/g, (match, innerText) => {
        const key = innerText.replace(/^⇒\s*/, '').trim();
        const linkWord = linkMapping[key] || key;
        return `<h5><a href="#" onclick="loadWord('${linkWord}'); return false;">${innerText.trim()}</a></h5>`;
      });
      return `<li class="noteList">${processedNote}</li>`;
    }).join("");
  }

  // テーブル生成
  if (note3HTML) {
    detailsHTML += `<table class="detailTable">
        <tbody>
          <tr>
            <th id="stripeth">備考</th>
            <td colspan="3">
          <ul>
            ${note3HTML}
          </ul> 
          </td>
          </tr>
          </tbody>
          </table>`;
  }

  // 注意点の表示
  if (data.alert) {
    const alertData = data.alert;
    const hasA1 = !!alertData.a1; // a1: 赤字の警告文
    const hasA2 = Array.isArray(alertData.a2) && alertData.a2.length > 0; // a2: 関連語リンク配列

    if (hasA1 || hasA2) {
      const a1Text = hasA1 // 赤字警告文
        ? `<span style="color: #ff5555;">${alertData.a1}</span>`
        : "";

      let a2Links = "";

      if (hasA2) {
        a2Links = alertData.a2.map(raw => {

          // 数字を含む → ID として扱う
          const id = String(raw).replace(/[^\d]/g, "");
          if (id && idToWord[id]) {
            const word = idToWord[id];
            const entry = dictionary[word];
            if (!entry) return "";

            return `<span class="marker">${createWordLink(word, entry)}</span>`;
          }

          // 数字が無い → 文章として扱う
          return raw;

        }).join("<br>");
      }

      // テーブル追加
      detailsHTML += `
        <table class="detailTable">
          <tbody>
            <tr>
              <th id="stripeth">⚠ 注意</th>
              <td colspan="3">
                ${a1Text} <br><br>
                ${a2Links ? " " + a2Links : ""}
              </td>
            </tr>
          </tbody>
        </table>
      `;
    }
  }

  // 例文表示    
  if (data.examples && data.examples.length) {
    detailsHTML += `<table class="detailTable">
          <tbody>
            <tr>
              <th>例文</th>
              <td colspan="3">${data.examples.join("<br>")}</td>
            </tr>
          </tbody>
        </table>`;
  }

  // 類義語の生成
  if (data.variants1 && data.variants1.length) {
    const links = data.variants1.map(id => {
      const word = idToWord[String(id)];
      if (!word || !dictionary[word]) return "";

      return createWordLink(word, dictionary[word]);

    }).filter(Boolean).join(", ");

    // テーブル追加
    detailsHTML += `
    <table class="detailTable">
      <tbody>
        <tr>
          <th>類義語</th>
          <td class="linktext" colspan="3">${links}</td>
        </tr>
      </tbody>
    </table>`;
  }

  // 関連語の生成
  const cognates = getCognates(data);
  if (cognates.length) {
    // セーフサーチ適用
    const filtered = cognates.filter(([word, entry]) => !safeSearch || entry.safe !== false);

    // --- ページネーション用に保存 ---
    window._cognatesAll = filtered; // 全件
    window._cognatesIndex = 0;      // 現在の表示位置
    window._cognatesStep = itemsCognates;

    // 最初の itemsCognates 件を表示
    const initial = filtered.slice(0, itemsCognates);
    window._cognatesIndex = initial.length;

    const links = initial.map(([word, entry]) => {
      return createWordLink(word, entry);
    }).join(", ");

    detailsHTML += `
    <table class="detailTable">
      <tbody>
        <tr>
          <th>関連語かも</th>
          <td class="linktext" colspan="3">
            <span id="cognatesList">${links}</span>

            ${filtered.length > itemsCognates
        ? `<div id="cognatesMore" class="morelink" onclick="showMoreCognates()">もっと見る</div>`
        : ""
      }
            <div id="cognatesClose" class="morelink" style="display:none;" onclick="closeCognates()">閉じる</div>
          </td>
        </tr>
      </tbody>
    </table>
  `;
  }


  const similars = getSimilarWords(data)
    .filter(([word, entry]) => !safeSearch || entry.safe !== false);

  if (similars.length) {

    // --- ページネーション保存 ---
    window._similarsAll = similars;
    window._similarsIndex = 0;
    window._similarsStep = itemsCognates;

    // 初期表示
    const initial = similars.slice(0, itemsCognates);
    window._similarsIndex = initial.length;

    const links = initial.map(([word, entry]) => {
      return createWordLink(word, entry);
    }).join(", ");

    detailsHTML += `
    <table class="detailTable">
      <tbody>
        <tr>
          <th>同類語</th>

          <td class="linktext" colspan="3">

            <span id="similarsList">${links}</span>

            ${similars.length > itemsCognates
        ? `<div id="similarsMore"
                        class="morelink"
                        onclick="showMoreSimilars()">
                    もっと見る
                   </div>`
        : ""
      }

            <div id="similarsClose"
                 class="morelink"
                 style="display:none;"
                 onclick="closeSimilars()">
              閉じる
            </div>

          </td>
        </tr>
      </tbody>
    </table>
  `;
  }

  // 屈折表表示
  // generateInflections() で生成された内容を表示するよ！
  if (tableHTML !== "") {
    // 名象屈折表
    if (data.parts === "名象") {
      detailsHTML += `<table>
            <thead>
              <tr class="conH1" id="conH1">
                <th colspan="5">屈折型</th>
              </tr>
              <tr class="conH2">
                <th rowspan="2"></th>
              </tr>
              <tr class="conH2">
                <th>単数</th>
                <th>複数</th>
              </tr>
            </thead>
            <tbody>
              ${tableHTML}
            </tbody>
          </table>`;

      // 動詞屈折表
    } else if (data.parts === "動詞") {
      detailsHTML += `<table>
            <thead>
              <tr class="conH1" id="conH1">
                <th colspan="5">屈折型</th>
              </tr>
              <tr class="conH2">
                <th></th>
                <th>過去</th>
                <th>現在</th>
                <th>未来</th>
              </tr>
            </thead>
            <tbody>
              ${tableHTML}
            </tbody>
          </table>`;

      detailsHTML += `<table>
            <thead>
              <tr class="conH1" id="conH1">
                <th colspan="3">飾形</th>
              </tr>
              <tr class="conH2">
                <th></th>
                <th>既済時制</th>
                <th>未済時制</th>
              </tr>
            </thead>
            <tbody>
              ${tableHTML2}
            </tbody>
          </table>`;



      // 形容詞（名飾）
    } else if (data.parts === "名飾") {
      detailsHTML += `<table>
             <thead>
              <tr class="conH1" id="conH1">
                <th colspan="7">屈折表</th>
              </tr>
              <tr class="conH2">
              <th></th>
                <th colspan="3">単数一致</th>
                <th colspan="3">複数一致</th>
              </tr>
              <tr class="conH2">
                <th rowspan="2"></th>
                <th colspan="1">原級</th>
                <th colspan="1">比較級</th>
                <th colspan="1">最上級</th>
                <th colspan="1">原級</th>
                <th colspan="1">比較級</th>
                <th colspan="1">最上級</th>
              </tr>
            </thead>
            <tbody>
              ${tableHTML}
            </tbody>
          </table>`;
      // その他品詞
    } else {
      detailsHTML += `<table>
            <tbody>
              ${tableHTML}
            </tbody>
          </table>`;
    }
  }
  // HTMLを画面に描画
  details.innerHTML = detailsHTML;
}

// 単語リスト項目生成
function createWordListItem(word) {
  const data = getEntry(word);
  const li = document.createElement("li");

  // 意味テキストを取得
  let meaningText = data.meaning
    ? (Array.isArray(data.meaning) ? data.meaning.join(', ') : data.meaning)
    : "";

  // 翻訳を抽出
  const translations = extractTranslations(meaningText);
  let displayText = translations.join(', ');

  // 表示文字数制限
  const maxLength = 20;
  if (displayText.length > maxLength) {
    displayText = displayText.substring(0, maxLength) + "……";
  }

  // 品詞による色分け
  let headerClass = partsStyles[data.parts] || "default";
  li.innerHTML = `<strong class="${headerClass}">${word}</strong><br><span class="pagespan">${displayText}</span>`;

  // クリックで詳細表示
  li.addEventListener("click", () => {
    showDetails(word);

    // URL更新（履歴管理）
    const value = data.id != null ? String(data.id) : encodeURIComponent(word);
    const params = new URLSearchParams(location.search);

    // 常に id をセット
    params.set('id', value);

    // 検索結果クリック時はサイド表示が期待されるので view=side を明示的にセット
    // 既に view がある場合は上書きしない（既存の view を尊重）
    if (!params.has('view')) {
      params.set('view', 'side');
    }

    const newUrl = `${location.pathname}?${params.toString()}`;
    history.pushState(null, "", newUrl);

    // UI を同期（pushState 後に呼ぶ）
    syncUIWithURL();
  });
  return li;
}

function renderPage() {
  wordList.innerHTML = "";

  // 総ページ数を計算
  const total = Math.ceil(searchResults.length / itemsPerPage);
  // 検索結果が0件の場合は……
  if (total === 0) {
    const li = document.createElement("li");
    // メッセージを出すよ！
    li.textContent = "該当する単語はありません｡";
    li.style.color = "gray";
    wordList.appendChild(li);
    // ページ情報をリセット
    pageInfoSpan.textContent = "0 / 0";
    prevPageBtn.disabled = nextPageBtn.disabled = true;
    return;
  }

  // 現在ページを範囲内に補正
  currentPage = Math.max(1, Math.min(currentPage, total));

  // 表示する単語の範囲を取得
  const start = (currentPage - 1) * itemsPerPage;
  const slice = searchResults.slice(start, start + itemsPerPage);

  slice.forEach(item => {
    // 見出し（検索カテゴリ）
    if (item.type === "heading") {
      const li = document.createElement("li");
      li.textContent = item.text;
      li.style.fontWeight = "bold";
      li.style.backgroundColor = "#f4f0f4";
      wordList.appendChild(li);
      // 単語
    } else {
      wordList.appendChild(createWordListItem(item.value));
    }
  });
  // ページ表示更新
  pageInfoSpan.textContent = `${currentPage} / ${total}`;

  // ボタンの状態を制御
  prevPageBtn.disabled = (currentPage === 1);
  nextPageBtn.disabled = (currentPage === total);
}

// 品詞ごとに対応する屈折生成関数だよ！
const inflectionRules = {
  名象: getConjN,
  動詞: getConjV,
  名飾: getConjA,
  副飾: getConjA
};

// 接続形の生成（cstem 指定語のみ。無ければ null）
function generateConnective(data, word) {
  if (!data.cstem) return null;
  let conn = getConjV(word, data.cstem, data.long_stem, data.cstem, data.stem3, data.type, data.ruletype, null) || {};
  if (Object.keys(conn).length === 0) {
    // 不規則型（ftálva など）は接続語幹の末子音から型を決めて生成する
    const tail = (data.cstem.match(/[bcdfghjklmnpqrstvwxz]+$/) || [""])[0];
    for (let i = 0; i < tail.length && Object.keys(conn).length === 0; i++) {
      conn = getConjV(word, data.cstem, data.long_stem, data.cstem, data.stem3, data.type, tail.slice(i), null) || {};
    }
  }
  // アクセントが無い形は最初の母音に付ける（npish → npísh）
  const accentMap = { a: "á", e: "é", i: "í", o: "ó", u: "ú", y: "ý", "ö": "ö\u0301", "å": "ǻ" };
  for (const key in conn) {
    if (typeof conn[key] === "string") {
      conn[key] = conn[key].split("<br>").map(v =>
        /[áéíóúýǻ]|ö\u0301/.test(v) ? v : v.replace(/[aeiouyöå]/, m => accentMap[m])
      ).join("<br>");
    }
  }
  return conn;
}

function generateInflections(word) {
  // 辞書データを取得するよ！
  const data = getEntry(word);
  if (!data) return [];

  // 品詞に応じた屈折関数を取得するよ！
  const fn = inflectionRules[data.parts];
  if (typeof fn !== "function") return [];

  // 名象の引数だよ！
  let raw;
  if (data.parts === "名象") {
    raw = fn(
      word,
      data.stem,
      data.long_stem,
      data.stem2,
      data.stem3,
      data.type,
      data.ruletype,
      data.baseOverrides
    ) || {};

    // 動詞・飾詞は以下の通り
  } else {
    raw = fn(
      word,
      data.stem,
      data.long_stem,
      data.stem2,
      data.stem3,
      data.type,
      data.ruletype,
      data.baseOverrides
    ) || {};
  }

  // override も検索対象にする（ftálva の lasól など）
  if (data.overrides && raw && typeof raw === "object" && !Array.isArray(raw)) {
    raw = { ...raw };
    for (const key in data.overrides) {
      const val = data.overrides[key];
      if (val === null) {
        delete raw[key];
      } else {
        raw[key] = val;
      }
    }
  }

  // 配列 or オブジェクトどちらでも扱えるよう統一
  const infls = Array.isArray(raw) ? raw : Object.values(raw);

  // 接続形も検索対象にする（具象形の接続形は除く）
  if (data.parts === "動詞") {
    const conn = generateConnective(data, word);
    if (conn) {
      for (const [key, value] of Object.entries(conn)) {
        if (key.endsWith("_gerund")) continue;
        if (typeof value === "string") infls.push(...value.split("<br>"));
      }
    }
    // 現在完結相の接続形は stem1
    if (data.stem) infls.push(data.stem);
  }
  return infls;
}
window.generateInflections = generateInflections;

function buildInflectionCache() {
  // 辞書未ロード時は処理しない
  if (!dictionary || Object.keys(dictionary).length === 0) return;
  for (const [w, d] of Object.entries(dictionary)) {
    try {
      // 屈折生成
      const inflRaw = (typeof generateInflections === "function") ? generateInflections(w) || [] : [];
      const inflArray = Array.isArray(inflRaw) ? inflRaw : Object.values(inflRaw || {});
      // 注釈削除・空文字除去
      const inflCleanArray = inflArray
        .map(i => i == null ? "" : removeAnnotations(String(i)).trim())
        .filter(Boolean);
      // 検索用キャッシュ
      d._inflArray = inflCleanArray;
      // 正規化済み屈折形
      d._normInflArray = inflCleanArray.map(i => normalizeForSearch(i));
      d._normInflArrayF = d._normInflArray.map(stripDiacritics);
      // 文字列化（全文検索用）
      d._normInflText = d._normInflArray.join(' ');
      d._normInflTextF = stripDiacritics(d._normInflText);

    } catch (err) {
      // エラー時は空配列
      d._inflArray = [];
      d._normInflArray = [];
      d._normInflArrayF = [];
      d._normInflText = "";
      d._normInflTextF = "";
      // console.error("buildInflectionCache error for", w, err);
    }
  }
}
function performSearch() {
  // 検索語取得
  const rawSearch = searchBox.value || "";
  const normalizedSearch = normalizeForSearch(rawSearch);
  const normalizedSearchF = stripDiacritics(normalizedSearch);
  const searchTerm = searchBox.value.toLowerCase();
  // あいまい検索（記号を無視する）かどうか
  const isFuzzy = !!(fuzzySearchCheckbox && fuzzySearchCheckbox.checked);
  // 比較に使う検索語（あいまい時は記号除去済み）
  const q = isFuzzy ? normalizedSearchF : normalizedSearch;
  // 比較に使う正規化関数・フィールド
  const normText = (t) => isFuzzy ? normalizeForFuzzySearch(t) : normalizeForSearch(t);
  const keyOf = (d) => isFuzzy ? (d._normKeyF || "") : (d._normKey || "");
  const inflOf = (d) => isFuzzy ? (d._normInflArrayF || []) : (d._normInflArray || []);
  const krOf = (d) => isFuzzy ? (d._normKanjiReadingsF || "") : (d._normKanjiReadings || "");
  wordList.innerHTML = "";

  // 検索語なし
  if (searchTerm === "") {
    placeholder.style.display = "block";
    searchResults = [];
    pageInfoSpan.textContent = "0 / 0";
    prevPageBtn.disabled = true;
    nextPageBtn.disabled = true;
    details.innerHTML = `<p class="placeholder">左側のリストから単語をクリックしてください｡</p>`;
    return;
  } else {
    placeholder.style.display = "none";
  }

  // 辞書未ロード
  if (Object.keys(dictionary).length === 0) {
    wordList.innerHTML = "<li>データ読み込み中...</li>";
    return;
  }

  // 検索モードを取得
  const searchMode = searchModeSelect.value;
  searchResults = []; // 検索結果格納配列を初期化

  // タグ検索モード
  if (searchMode === "tag") {
    const searchTags = searchTerm
      .split(",")
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0);

    const tagResults = Object.keys(dictionary).filter(word => {
      if (word.startsWith("*")) return false;
      const data = getEntry(word);
      if (!data.tag) return false;
      const tags = Array.isArray(data.tag)
        ? data.tag.map(t => removeAnnotations(t).toLowerCase())
        : [removeAnnotations(data.tag).toLowerCase()];
      return searchTags.every(searchTag => tags.includes(searchTag));
    });

    tagResults.sort((a, b) => a.localeCompare(b));

    if (tagResults.length > 0) {
      searchResults.push({ type: "heading", text: "【タグでの検索結果】" });
      tagResults.forEach(word => searchResults.push({ type: "word", value: word }));
    }

  } else {
    // primaryResults を作成
    const primaryResults = Object.keys(dictionary).filter(word => {
      // * で始まる語は検索対象外
      if (word.startsWith("*")) return false;
      const data = getEntry(word);
      // 単語キー一致
      let matchKey = false;
      const normKey = keyOf(data);
      if (searchMode === "exact") matchKey = (normKey === q);
      else if (searchMode === "prefix") matchKey = normKey.startsWith(q);
      else matchKey = normKey.includes(q);

      // 意味一致
      // 意味は「、」や「。」や「/」区切りの複数意味を1項目にまとめてあるので、
      // 区切った1つずつを variants2 と同じように検索対象にする
      let matchMeaning = false;
      if (data.meaning) {
        const meanings = Array.isArray(data.meaning) ? data.meaning : [data.meaning];
        const matchText = (text) => {
          const norm = normText(text);
          if (!norm) return false;
          if (searchMode === "exact") return norm === q;
          if (searchMode === "prefix") return norm.startsWith(q);
          return norm.includes(q);
        };
        matchMeaning = meanings.some(m => {
          const cleaned = removeAnnotations(m);
          // 項目全体（従来通り）か、区切った各意味のどちらかで一致すればよい
          if (matchText(cleaned)) return true;
          return cleaned.split(/[、,，。.\/]/).some(seg => matchText(seg.trim().replace(/。+$/, "")));
        });
      }

      // 俗語意味
      let matchVulgar = false;
      if (data.vulgarMeaning) {
        if (Array.isArray(data.vulgarMeaning)) {
          matchVulgar = data.vulgarMeaning.some(v => {
            const cleaned = normText(removeAnnotations(v));
            if (searchMode === "exact") return cleaned === q;
            if (searchMode === "prefix") return cleaned.startsWith(q);
            return cleaned.includes(q);
          });
        } else {
          const cleaned = normText(removeAnnotations(data.vulgarMeaning));
          if (searchMode === "exact") matchVulgar = (cleaned === q);
          else if (searchMode === "prefix") matchVulgar = cleaned.startsWith(q);
          else matchVulgar = cleaned.includes(q);
        }
      }

      // variants2（あいまい検索のときだけ対象にする）
      let matchVariants2 = false;
      if (isFuzzy && data.variants2) {
        matchVariants2 = data.variants2.some(v => {
          const cleaned = normText(removeAnnotations(v));
          if (searchMode === "exact") return cleaned === q;
          if (searchMode === "prefix") return cleaned.startsWith(q);
          return cleaned.includes(q);
        });
      }

      // 活用形
      let matchInflection = false;
      const normInflArray = inflOf(data);
      if (normInflArray && normInflArray.length) {
        matchInflection = normInflArray.some(norm => {
          if (searchMode === "exact") return norm === q;
          if (searchMode === "prefix") return norm.startsWith(q);
          return norm.includes(q);
        });
      } else {
        try {
          const inflections = generateInflections(word) || [];
          matchInflection = inflections.some(inf => {
            const norm = normText(removeAnnotations(String(inf)));
            if (searchMode === "exact") return norm === q;
            if (searchMode === "prefix") return norm.startsWith(q);
            return norm.includes(q);
          });
        } catch (e) {
          matchInflection = false;
        }
      }

      return matchKey || matchMeaning || matchVariants2 || matchVulgar || matchInflection;
    });

    // variants1 検索
    const variantResults = Object.keys(dictionary).filter(word => {
      if (word.startsWith("*")) return false;
      const data = getEntry(word);
      let matchVariants1 = false;
      if (data.variants1) {
        matchVariants1 = data.variants1.some(v => {
          const cleaned = normText(removeAnnotations(v));
          if (searchMode === "exact") return cleaned === q;
          if (searchMode === "prefix") return cleaned.startsWith(q);
          return cleaned.includes(q);
        });
      }
      return matchVariants1;
    });

    // タグ補助検索
    const tagResults = Object.keys(dictionary).filter(word => {
      if (word.startsWith("*")) return false;
      const data = getEntry(word);
      let matchTag = false;
      if (data.tag) {
        if (Array.isArray(data.tag)) {
          matchTag = data.tag.some(t => removeAnnotations(t).toLowerCase() === searchTerm);
        } else {
          matchTag = removeAnnotations(data.tag).toLowerCase() === searchTerm;
        }
      }
      return matchTag;
    });

    // 重複除去とソート
    const primarySet = new Set(primaryResults);
    const variantOnlyResults = variantResults.filter(word => !primarySet.has(word));
    const variantSet = new Set(variantOnlyResults);

    let tagOnlyResults = [];
    if (searchMode === "tag") {
      tagOnlyResults = tagResults.filter(word => !primarySet.has(word) && !variantSet.has(word));
      tagOnlyResults.sort((a, b) => a.localeCompare(b));
    }

    // 検索結果の優先順位（小さいほど上）
    // 0: 単語の完全一致、1: 意味の完全一致、
    // 2: 単語の部分一致、3: 意味の部分一致、4: variants2・屈折形の一致
    const getMatchRank = (w) => {
      const d = getEntry(w);
      if (!d) return 99;
      const key = keyOf(d);
      const exact = (s) => s === q;
      const partial = (s) => {
        if (!s) return false;
        if (searchMode === "exact") return false;
        if (searchMode === "prefix") return s.startsWith(q);
        return s.includes(q);
      };
      // 意味の各区切りを列挙する
      const meaningSegs = [];
      if (d.meaning) {
        const meanings = Array.isArray(d.meaning) ? d.meaning : [d.meaning];
        for (const m of meanings) {
          const cleaned = removeAnnotations(m);
          meaningSegs.push(normText(cleaned));
          for (const seg of cleaned.split(/[、,，。.\\/]/)) {
            meaningSegs.push(normText(seg.trim().replace(/。+$/, "")));
          }
        }
      }
      if (d.vulgarMeaning) {
        const vuls = Array.isArray(d.vulgarMeaning) ? d.vulgarMeaning : [d.vulgarMeaning];
        for (const v of vuls) meaningSegs.push(normText(removeAnnotations(v)));
      }
      if (exact(key)) return 0;
      if (meaningSegs.some(exact)) return 1;
      if (partial(key)) return 2;
      if (meaningSegs.some(partial)) return 3;
      // variants2・屈折形の一致は一番後ろ（rank 4）
      return 4;
    };
    const rankCache = new Map();
    const rankOf = (w) => {
      if (!rankCache.has(w)) rankCache.set(w, getMatchRank(w));
      return rankCache.get(w);
    };
    primaryResults.sort((a, b) => rankOf(a) - rankOf(b) || a.localeCompare(b));
    variantOnlyResults.sort((a, b) => a.localeCompare(b));
    tagOnlyResults.sort((a, b) => a.localeCompare(b));

    // セーフサーチ判定
    const safeSearch = document.getElementById("safeSearchToggle").checked;

    // safe=false の語を除外
    const usePrimary = safeSearch
      ? primaryResults.filter(w => !(dictionary[w] && dictionary[w].safe === false))
      : primaryResults;

    // 縫言録検索
    const kanjiResults = Object.keys(dictionary).filter(word => {
      if (word.startsWith("*")) return false;
      const d = getEntry(word);
      if (!d) return false;

      // 正規化済みの縫読み・智読みテキスト（空文字でも扱う）
      const krText = krOf(d).trim();
      if (!krText) return false;

      // トークン化（空白で分割）
      const tokens = krText.split(/\s+/);

      // 常に完全一致（トークンのどれかが検索語と完全一致するか）
      return tokens.some(t => t === q);
    });

    const useVariantOnly = safeSearch
      ? variantOnlyResults.filter(w => !(dictionary[w] && dictionary[w].safe === false))
      : variantOnlyResults;

    const useTagOnly = (typeof tagOnlyResults !== 'undefined' && Array.isArray(tagOnlyResults))
      ? (safeSearch ? tagOnlyResults.filter(w => !(dictionary[w] && dictionary[w].safe === false)) : tagOnlyResults)
      : [];

    const tagSet = new Set(useTagOnly);
    const kanjiOnlyResults = [...kanjiResults];

    const useKanjiOnly = safeSearch
      ? kanjiOnlyResults.filter(w => !(dictionary[w] && dictionary[w].safe === false))
      : kanjiOnlyResults;

    // 検索結果を構築！
    searchResults = [];

    // 完全一致（単語→意味）は縫言録より上、必ず一番上に表示する
    const exactWords = usePrimary.filter(w => rankOf(w) <= 1);
    const restPrimary = usePrimary.filter(w => rankOf(w) > 1);
    if (exactWords.length > 0) {
      searchResults.push({ type: "heading", text: "完全一致" });
      exactWords.forEach(word => searchResults.push({ type: "word", value: word }));
    }

    // 縫言録の検索結果
    if (useKanjiOnly && useKanjiOnly.length > 0) {
      searchResults.push({ type: "heading", text: "縫言録検索の結果" });
      useKanjiOnly.forEach(word => searchResults.push({ type: "word", value: word }));
    }
    // 綴り・意味での検索結果
    if (restPrimary.length > 0) {
      searchResults.push({ type: "heading", text: "通常検索の結果" });
      restPrimary.forEach(word => searchResults.push({ type: "word", value: word }));
    }

    // 関連語での検索結果
    if (useVariantOnly.length > 0) {
      searchResults.push({ type: "heading", text: "関連語検索の結果" });
      useVariantOnly.forEach(word => searchResults.push({ type: "word", value: word }));
    }

    // タグでの検索結果
    if (useTagOnly.length > 0) {
      searchResults.push({ type: "heading", text: "タグ検索の結果" });
      useTagOnly.forEach(word => searchResults.push({ type: "word", value: word }));
    }
  }

  // 検索結果がないなら「ない」とメッセージ
  if (searchResults.length === 0) {
    const li = document.createElement("li");
    li.textContent = "該当する単語はありません｡";
    li.style.color = "gray";
    wordList.appendChild(li);
    pageInfoSpan.textContent = "0 / 0";
    prevPageBtn.disabled = true;
    nextPageBtn.disabled = true;
    return;
  }

  // ページ表示を初期化するよ！
  currentPage = 1;
  renderPage();
}

// Enterキーで検索するようにするよ！
searchBox.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    performSearch();
  }
});

// 検索モードを変更したら再検索されるよ
searchModeSelect.addEventListener("change", performSearch);

// ページ送りの処理だよ！
prevPageBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderPage();
  }
});
nextPageBtn.addEventListener("click", () => {
  currentPage++;
  renderPage();
});

// 辞書ファイル一覧だよ！
const files = ['Cdic.json'];

// 語数カウントするよ！
async function countWords() {
  try {
    // 全辞書ファイル読み込んで……
    const responses = await Promise.all(files.map(file => fetch(file).then(res => res.json())));

    // 辞書を統合して……
    const mergedData = Object.assign({}, ...responses);

    // 単語数をカウントしたら、
    const wordCount = Object.keys(mergedData).length;

    // それを表示するよ！
    document.getElementById('word-count').textContent = wordCount;
  } catch (error) {
    console.error('語数カウント中にエラー:', error);
    document.getElementById('word-count').textContent = 'エラー';
  }
}
window.addEventListener('popstate', () => {
  syncUIWithURL();
});
// ページ読み込み後に語数を表示するようにするよ！
document.addEventListener('DOMContentLoaded', countWords);

// hover → tap対応
document.addEventListener("click", function (e) {
  const cell = e.target.closest(".has-hover");

  // 全部閉じる
  document.querySelectorAll(".has-hover").forEach(el => {
    if (el !== cell) el.classList.remove("active");
  });

  // 押したセルだけトグル
  if (cell) {
    cell.classList.toggle("active");
  }
});
