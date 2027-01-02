function getConjARaw(_word, stem, long_stem, stem2, stem3, _type, ruletype, baseOverrides) {

  s = stem + ""; s_2 = stem2 + "";
  p = stem + "r"; p_2 = stem2 + "r";



  // 母音の置き換え
  stemVi = (stem ?? "").replace(/(áo|ao|[áéóúö́])/g, '$&i'); // 2026-12-05 ë→ao 改革：áo は uö と同様に二字一母音として i を後ろに付ける
  stem2Vi = (stem2 ?? "").replace(/(uö|ao|ua|[aeouö])/g, '$&i'); // 2026-12-06 弱化改革：ua も ao・uö と同様に二字一母音として扱う // 2026-12-05 ë→ao 改革：ao を uö と同様に単位として扱う

  // stem1
  stemui = (stem ?? "").replace(/[óú]/g, 'í');
  stemoö = (stem ?? "").replace('ó', 'ö́');
  stemeao = (stem ?? "").replace('é', 'áo');

  // stem2
  stem2ua = (stem2 ?? "").replace(/ju(?![aeouöáéóúö́])/g, 'y').replace(/(?<=[pbtdkgmnqfvszcxhrlj])([ou])(?![aeouöaoáéóúö́áo])/g, (m, c) => c === 'o' ? 'ao' : 'ua'); // 2026-12-06 弱化改革：弱化 o→ao、u→ua（どちらも /ʌ/）
  stem2ui = (stem2 ?? "").replace(/(?<=[pbtdkgmnqfvszcxhrlj])[ou](?![aeouöaoáéóúö́áo])/g, 'i');
  stem2oö = (stem2 ?? "").replace(/(?<=[pbtdkgmnqfvszcxhrlj])o/g, 'ö');
  stem2eao = (stem2 ?? "").replace(/(?<=[pbtdkgmnqfvszcxhrlj])e/g, 'ao');
  // ö→e (2026-11-27変更: 旧 ö→ue)。uö は u が残り ö→e で ue になる。変数名 stem2öue は旧称のまま。
  stem2öue = (stem2 ?? "").replace(/(?<=[pbtdkgmnqfvszcxhrlju])[ö](?![aeouöaoáéóúö́áo])/g, 'e');
  stem2jui = (stem2 ?? "").replace(/j[ou]/, 'y');
  stem2q = (stem2 ?? "").replace(/^[mnq][iu]/, 'ũ');

  // baseOverrides: 語幹バリアントを差し替えるよ（nRules と同じ仕組み、2026-12-09 追加）
  // Cdic.json に "baseOverrides": {"stem2ua": "..."} と書くと、そのバリアントから
  // 作られる形はすべて差し替えた基底から作り直されるよ。
  // s2 / s3 / p2 / p3 は stem2ua から作られるので、このブロックより後ろで計算するよ。
  if (baseOverrides) {
    if (baseOverrides.stemVi != null) stemVi = baseOverrides.stemVi;
    if (baseOverrides.stem2Vi != null) stem2Vi = baseOverrides.stem2Vi;
    if (baseOverrides.stemui != null) stemui = baseOverrides.stemui;
    if (baseOverrides.stemoö != null) stemoö = baseOverrides.stemoö;
    if (baseOverrides.stemeao != null) stemeao = baseOverrides.stemeao;
    if (baseOverrides.stem2ua != null) stem2ua = baseOverrides.stem2ua;
    if (baseOverrides.stem2ui != null) stem2ui = baseOverrides.stem2ui;
    if (baseOverrides.stem2oö != null) stem2oö = baseOverrides.stem2oö;
    if (baseOverrides.stem2eao != null) stem2eao = baseOverrides.stem2eao;
    if (baseOverrides.stem2öue != null) stem2öue = baseOverrides.stem2öue;
    if (baseOverrides.stem2jui != null) stem2jui = baseOverrides.stem2jui;
    if (baseOverrides.stem2q != null) stem2q = baseOverrides.stem2q;
  }
  s2 = stem2ua + "ála";
  s3 = stem2ua + "óna";
  p2 = stem2ua + "árva";
  p3 = stem2ua + "árma";

  function uniqueForms(...forms) {
    const plain = [];
    const normal = [];
    for (const f of forms) {
      if (f == null) continue;
      if (typeof f === "string" && f.charCodeAt(0) === 0) plain.push(f.slice(1));
      else normal.push(f);
    }
    const rx = /jí|ji|ii|íi|iúi|iui/;
    const filtered = [...new Set(normal.filter(form => !rx.test(form)))];
    if (filtered.length) return filtered;
    if (normal.length) return [normal[0]];
    const pf = [...new Set(plain.filter(form => !rx.test(form)))];
    if (pf.length) return pf;
    if (plain.length) return [plain[0]];
    return [forms[0]];
  }
  // 変換が素の stem2 と変わらない場合は先頭に \0 を付けた plain 形を返す。
  // uniqueForms は変化形がある時は plain 形を除き、変化形が一つもない時だけ plain 形を表示する。
  function nz(t, sfx) { return t === stem2 ? "\0" + (t + sfx) : t + sfx; }

  if (ruletype === "no") {
    return {};

    // p / b 基本形
  } else if (["p", "b", "k", "g", "m", "q"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(s + "las").join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }


    // p / b 明音形
  } else if (["pj", "bj", "kj", "gj", "mj", "qj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(s + "hlas").join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }

    // f 基本形
  } else if (["f", "v", "sh", "zh", "ch", "xh", "h", "rh"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(s + "las").join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }


    // f / v 明音形
  } else if (["fj", "vj", "shj", "zhj", "chj", "xhj", "hj", "rhj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "las", // fádlas（f 型の叙述形に h は入らない。2026-11-22みゅら指摘。例：záiflas／záifjas）
        s + "jas", // fádjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }

    // t / d 基本形
  } else if (["t", "d"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "hlas", // fádhlas
        s + "jas", // fádjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }


    // t / d 明音形
  } else if (["tj", "dj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "hlas", // fádhlas
        s + "jas", // fádjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }

    // s 基本形
  } else if (["s", "sj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "sas", // fádhlas
        s + "jas", // fádjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }


    // z
  } else if (["z", "zj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "zas", // -zzas
        s + "jas", // -zjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }

    // c 基本形
  } else if (["c", "cj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "cas", // fádhlas
        s + "jas", // fádjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }


    // x
  } else if (["x", "xj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "xas", // -zzas
        s + "jas", // -zjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }

    // n 基本形
  } else if (["n", "nj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "nas", // fádhlas
        s + "jas", // fádjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }

    // L
  } else if (["r", "l", "rj", "lj"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "las", // fádhlas（r 基本型は rl→ll で -llas になる）
        ...(ruletype === "rj" ? [s + "jas"] : []), // r 明音型は -jas も併記（záiflas の záiflas／záifjas にならう。例：gjalfáillas／gjalfáirjas）
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "áosen", nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "áona", nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),

    }

    // j
  } else if (["j"].includes(ruletype)) {
    return {
      // 単数一致-原級
      s: s_2 + "í",

      f_s: uniqueForms(stem2Vi + "íhao", nz(stem2ui, "íhao"), nz(stem2oö, "íhao"), nz(stem2jui, "íhao"), nz(stem2öue, "íhao")).join("<br>"),

      d_s: uniqueForms(stem2Vi + "éze", nz(stem2ui, "éze"), nz(stem2oö, "éze"), nz(stem2jui, "éze"), nz(stem2öue, "éze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "áisi", nz(stem2eao, "áisi"), nz(stem2öue, "áisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "éni", nz(stem2ui, "éni"), nz(stem2oö, "éni"), nz(stem2jui, "éni"), nz(stem2öue, "éni")).join("<br>"),

      h_s: uniqueForms(
        s + "jas", // fádjas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2,

      f_s2: uniqueForms(stem2ua + "áli", nz(stem2eao, "áli"), nz(stem2öue, "áli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "ález", nz(stem2eao, "ález"), nz(stem2öue, "ález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "ális", nz(stem2eao, "ális"), nz(stem2öue, "ális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "álen", nz(stem2eao, "álen"), nz(stem2öue, "álen")).join("<br>"),

      h_s2: uniqueForms(nz(stem2ui, "áosen"), nz(stem2oö, "áosen"), nz(stem2jui, "áosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3,

      f_s3: uniqueForms(stem2ua + "óni", nz(stem2eao, "óni"), nz(stem2öue, "óni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "ónza", nz(stem2eao, "ónza"), nz(stem2öue, "ónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "ónas", nz(stem2eao, "ónas"), nz(stem2öue, "ónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "ónuön", nz(stem2eao, "ónuön"), nz(stem2öue, "ónuön")).join("<br>"),

      h_s3: uniqueForms(nz(stem2ui, "áona"), nz(stem2oö, "áona"), nz(stem2jui, "áona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }

    // 母音終了
  } else if (["a", "e", "i", "o", "u", "ö", "ao", "y"].includes(ruletype)) {
    // 母音終了型の s2/s3/p2/p3：語幹末母音と接辞の母音連続を避ける。
    // s2/s3 は j を挿入（qja + ála → qjajála）、p2/p3 は語幹末母音を落とす（qja + árva → qjárva）。
    const s2v = /[aeiouöaoáéóú]$/.test(stem2ua) ? stem2ua + "j" + "ála" : s2;
    const s3v = /[aeiouöaoáéóú]$/.test(stem2ua) ? stem2ua + "j" + "óna" : s3;
    const dropFinalV = (s) => (s.endsWith("ao") || s.endsWith("uö") || s.endsWith("ua")) ? s.slice(0, -2) : s.slice(0, -1); // 2026-12-06: 弱化 ua も二字一母音として落とす // 2026-12-05: ao/uö は二字一母音として落とす
    const p2v = /[aeiouöaoáéóú]$/.test(stem2ua) ? dropFinalV(stem2ua) + "árva" : p2;
    const p3v = /[aeiouöaoáéóú]$/.test(stem2ua) ? dropFinalV(stem2ua) + "árma" : p3;
    return {
      // 単数一致-原級
      s: s_2 + "jí",

      f_s: uniqueForms(nz(stem2ui, "jíhao"), nz(stem2oö, "jíhao"), nz(stem2jui, "jíhao"), nz(stem2öue, "jíhao")).join("<br>"),

      d_s: uniqueForms(nz(stem2ui, "jéze"), nz(stem2oö, "jéze"), nz(stem2jui, "jéze"), nz(stem2öue, "jéze")).join("<br>"),

      e_s: uniqueForms(stem2ua + "jáisi", nz(stem2eao, "jáisi"), nz(stem2öue, "jáisi")).join("<br>"),

      ad_s: uniqueForms(stem2Vi + "jéni", nz(stem2ui, "jéni"), nz(stem2oö, "jéni"), nz(stem2jui, "jéni"), nz(stem2öue, "jéni")).join("<br>"),

      h_s: uniqueForms(
        s + "las", // dólas
      ).join("<br>"),

      // 単数一致-比較級
      s2: s2v,

      f_s2: uniqueForms(stem2ua + "jáli", nz(stem2eao, "jáli"), nz(stem2öue, "jáli")).join("<br>"),

      d_s2: uniqueForms(stem2ua + "jález", nz(stem2eao, "jález"), nz(stem2öue, "jález")).join("<br>"),

      e_s2: uniqueForms(stem2ua + "jális", nz(stem2eao, "jális"), nz(stem2öue, "jális")).join("<br>"),

      ad_s2: uniqueForms(stem2ua + "jálen", nz(stem2eao, "jálen"), nz(stem2öue, "jálen")).join("<br>"),

      h_s2: uniqueForms(stem2Vi + "jáosen", nz(stem2ui, "jáosen"), nz(stem2oö, "jáosen"), nz(stem2jui, "jáosen")).join("<br>"),

      // 単数一致-最上級
      s3: s3v,

      f_s3: uniqueForms(stem2ua + "jóni", nz(stem2eao, "jóni"), nz(stem2öue, "jóni")).join("<br>"),

      d_s3: uniqueForms(stem2ua + "jónza", nz(stem2eao, "jónza"), nz(stem2öue, "jónza")).join("<br>"),

      e_s3: uniqueForms(stem2ua + "jónas", nz(stem2eao, "jónas"), nz(stem2öue, "jónas")).join("<br>"),

      ad_s3: uniqueForms(stem2ua + "jónuön", nz(stem2eao, "jónuön"), nz(stem2öue, "jónuön")).join("<br>"),

      h_s3: uniqueForms(stem2Vi + "jáona", nz(stem2ui, "jáona"), nz(stem2oö, "jáona"), nz(stem2jui, "jáona")).join("<br>"),


      // 複数一致-原級
      p: uniqueForms(stem2ua + "rá", nz(stem2öue, "rá")).join("<br>"),

      f_p: uniqueForms(stem2Vi + "ríhao", nz(stem2ui, "ríhao"), nz(stem2oö, "ríhao"), nz(stem2jui, "ríhao"), nz(stem2öue, "ríhao")).join("<br>"),

      d_p: uniqueForms(stem2Vi + "réze", nz(stem2ui, "réze"), nz(stem2oö, "réze"), nz(stem2jui, "réze"), nz(stem2öue, "réze")).join("<br>"),

      e_p: uniqueForms(stem2ua + "ráisi", nz(stem2eao, "ráisi"), nz(stem2öue, "ráisi")).join("<br>"),

      ad_p: uniqueForms(stem2Vi + "réni", nz(stem2ui, "réni"), nz(stem2oö, "réni"), nz(stem2jui, "réni"), nz(stem2öue, "réni")).join("<br>"),

      h_p: uniqueForms(
        p + "alas", // fádralas
      ).join("<br>"),

      // 複数一致-比較級
      p2: p2v,

      f_p2: uniqueForms(stem2ua + "ráli", nz(stem2eao, "ráli"), nz(stem2öue, "ráli")).join("<br>"),

      d_p2: uniqueForms(stem2ua + "rález", nz(stem2eao, "rález"), nz(stem2öue, "rález")).join("<br>"),

      e_p2: uniqueForms(stem2ua + "rális", nz(stem2eao, "rális"), nz(stem2öue, "rális")).join("<br>"),

      ad_p2: uniqueForms(stem2ua + "rálen", nz(stem2eao, "rálen"), nz(stem2öue, "rálen")).join("<br>"),

      h_p2: uniqueForms(stem2Vi + "ráosen", nz(stem2ui, "ráosen"), nz(stem2oö, "ráosen"), nz(stem2jui, "ráosen")).join("<br>"),

      // 複数一致-最上級
      p3: p3v,

      f_p3: uniqueForms(stem2ua + "róni", nz(stem2eao, "róni"), nz(stem2öue, "róni")).join("<br>"),

      d_p3: uniqueForms(stem2ua + "rónza", nz(stem2eao, "rónza"), nz(stem2öue, "rónza")).join("<br>"),

      e_p3: uniqueForms(stem2ua + "rónas", nz(stem2eao, "rónas"), nz(stem2öue, "rónas")).join("<br>"),

      ad_p3: uniqueForms(stem2ua + "rónuön", nz(stem2eao, "rónuön"), nz(stem2öue, "rónuön")).join("<br>"),

      h_p3: uniqueForms(stem2Vi + "ráona", nz(stem2ui, "ráona"), nz(stem2oö, "ráona"), nz(stem2jui, "ráona")).join("<br>"),
    }
  }
}

// tl·dl·lr·rl → ll の同化（2026-11-13、みゅら確認済；lr は 2026-11-17 追加；rl は 2026-11-22 追加）。nRules.js と同じ規則。
// 例：pitálas の h_s形 pit＋las → pillas、mantálas の h_s mónt＋las → mónllas。
// 名飾詞の一致形（h_s など）で、語幹＋接辞 "las" の境界で tl·dl が生じることがある。
// rl は禁止子音連続のため ll になる（辞書に rl は 0件、ll は 31件）。例：gjalfáirlas の h_s gjalfáir＋las → gjalfáillas。
// mr·ml·qr·ql → mhr·mhl·qhr·qhl の h 挿入（2026-12-02、みゅら指示で追加）。nRules.js と同じ規則。
function getConjA(_word, stem, long_stem, stem2, stem3, _type, ruletype, baseOverrides) {
  const r = getConjARaw(_word, stem, long_stem, stem2, stem3, _type, ruletype, baseOverrides);
  if (r == null) return r;
  const out = {};
  for (const [k, v] of Object.entries(r)) {
    out[k] = typeof v === "string" ? v.replace(/tl/g, "ll").replace(/dl/g, "ll").replace(/lr/g, "ll").replace(/rl/g, "ll").replace(/mr/g, "mhr").replace(/ml/g, "mhl").replace(/qr/g, "qhr").replace(/ql/g, "qhl") : v;
  }
  // 副飾形（2026-11-14、みゅら指定。2026-12-21に -ú→-úl へ変更）。stem2＋接辞。
  // p/b/t/d/k/g/m/q 型（明音型含む）は -úl と -húl の2形。母音終了型（a/e/i/o/u/ö/ao/y）は -vúl。
  // f/v/h 基本型は -uél（xóvlas→xovuél）、f/v 明音型は -él。それ以外は -úl。
  if (Object.keys(out).length > 0 && stem2 != null && stem2 !== "") {
    const s2 = stem2;
    if (["f", "v", "h"].includes(ruletype)) {
      out.adv = s2 + "uél";
    } else if (["fj", "vj"].includes(ruletype)) {
      out.adv = s2 + "él";
    } else if (["p", "b", "t", "d", "k", "g", "m", "q", "pj", "bj", "tj", "dj", "kj", "gj", "mj", "qj"].includes(ruletype)) {
      out.adv = s2 + "úl<br>" + s2 + "húl";
    } else if (["a", "e", "i", "o", "u", "ö", "ao", "y"].includes(ruletype)) {
      out.adv = s2 + "vúl";
    } else {
      out.adv = s2 + "úl";
    }
  }
  return out;
}
