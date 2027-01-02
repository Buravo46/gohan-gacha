/* =====================================================
   state.js ― アプリの状態と、保存・読み込み
   ===================================================== */

/* ---------- 保存されるデータ（localStorage） ----------
   store.D    : 食事ごとの料理   { b:[{n:"料理名", u:"URL(任意)", m:"個人メモ(任意)"}], l:[…], d:[…] }
   store.last : 前回出た料理名   { b:"…", … }  → 同じ料理が続けて出にくくする
   store.ON   : 食べる食事       { b:1, l:1, d:1 }  （0 = 食べない）
   store.today: 今日の献立       { day:"2026-12-24", r:{ b:{n,u,m}, … }, lock:{ b:true, … } }
                                 → アプリを開き直しても残る。日付が変わったら使わない
   store.hist : 最近の献立       [{ t:時刻, r:{ b:"料理名"|null, … } }]  1日1行、新しい順
   store.kind : ガチャの種類     "meals"（朝・昼・夕）| "omakase"（おまかせ）。未選択なら朝・昼・夕
   store.histO: おまかせの最近の献立  [{ t:時刻, k:料理が入っている食事, n:"料理名" }]  1日1行、新しい順
                                 → 朝・昼・夕の献立（store.hist）とは分けて残す
   おまかせの結果は store.today.o（{ k:料理が入っている食事, n, u, m }）に、
   前回出た料理名は store.last.o に入る
   store.draft: 追加シートの入力途中の文字  { k:"b", n:"料理名", m:"メモ", u:"URL", open:シートを開いていたか }
   store.th   : テーマカラー番号（未選択なら undefined = オレンジ）
   store.mode : 画面の色 "auto"（端末に合わせる）| "light" | "dark"（未選択なら自動）
   store.large: 1 = 大きい文字（約30%拡大）/ 0または未設定 = ふつう */
let store = {
  D: JSON.parse(JSON.stringify(DEFAULT_DISHES)), // 初期値のコピー（古いスマホでも動く書き方）
  last: {},
  ON: Object.fromEntries(MEAL_KEYS.map((k) => [k, 1])),
  hist: [],
};

/* ---------- 画面の状態（result と locked は store.today にも保存する） ----------
   day      : 画面に出している献立の日付  "2026-12-24"
   result   : 今日の結果       { b:{n,u,m}, … }（まだなら n が "？"）
   locked   : 固定中の食事     { b:true, … }
   previous : 引き直す前の結果  { b:{n,u,m}, … }（「元に戻す」用。引き直した食事だけ入る。なければ null）
   omakase  : おまかせの結果   { k:料理が入っている食事, n, u, m }（まだなら null。store.today.o にも保存する）
   previousO: おまかせを引き直す前の結果（「元に戻す」用。なければ null）
   tab      : 表示中の画面     "gacha" | "dishes" | "settings"
   scroll   : 画面ごとのスクロール位置（戻ってきたときに続きから見られるように）
   mealTab  : 料理リストで選んでいる食事
   busy     : 抽選アニメーション中か
   spinning : 抽選中の食事（カプセルが揺れている）。おまかせの抽選中は ["o"]
   opening  : 結果が出た直後の食事（カプセルが開く）。おまかせは ["o"]
   addMeal  : 追加シートで選んでいる追加先
   addedNow : 追加シートを開いてから追加した料理 [{k:"b", n:"料理名"}]
   editing  : 編集シートで開いている料理 { key:"b", index:0, fromMemo:メモの画面から開いたか }（閉じているときは null）
   memo     : メモの画面で開いている料理 { key:"b", n:"料理名" }（閉じているときは null） */
const ui = {
  day: "",
  result: {},
  locked: {},
  previous: null,
  omakase: null,
  previousO: null,
  tab: "gacha",
  scroll: {},
  mealTab: "b",
  busy: false,
  spinning: [],
  opening: [],
  addMeal: "b",
  addedNow: [],
  editing: null,
  memo: null,
};

/* 保存する。保存できない環境でもアプリは動かし、何が起きていて、どうすればよいかを画面に出す */
let saveFailed = false;

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    if (saveFailed) showSaveNotice(""); // また保存できるようになったら、注意を消す
    saveFailed = false;
  } catch (e) {
    saveFailed = true;
    showSaveNotice(
      "この端末に保存できませんでした。アプリを閉じると、いまの変更は消えます。" +
        "残したいときは、設定の「CSVに書き出す」でファイルに保存してください。",
    );
  }
}

/* 画面の上に注意を出す（空なら消す） */
function showSaveNotice(message) {
  $("saveNotice").hidden = !message;
  $("saveNotice").querySelector("span").textContent = message;
}

/* 起動時に読み込む。足りない項目は補い、古い形式も新しい形式に直す */
function loadStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) store = JSON.parse(saved);
  } catch (e) {
    showSaveNotice(
      "保存していたデータを読み込めなかったので、最初の状態で開きました。" +
        "書き出したCSVがあれば、設定の「CSVから読み込む」で料理を戻せます。",
    );
  }
  store.D = store.D || {};
  store.ON = store.ON || Object.fromEntries(MEAL_KEYS.map((k) => [k, 1]));
  store.hist = store.hist || [];
  store.histO = store.histO || [];
  store.last = store.last || {};
  if (store.kind !== KIND_OMAKASE) store.kind = KIND_MEALS;
  // 古い形式（料理名の文字列だけ）を {n:料理名} に変換
  for (const k of MEAL_KEYS) {
    store.D[k] = (store.D[k] || []).map((x) => (typeof x === "string" ? { n: x } : x));
  }
  // 最近の献立を1日1行にそろえる（以前は、回すたびに1行増えていた）。新しい順なので、最初の1行を残す
  const days = new Set();
  store.hist = store.hist.filter((h) => {
    const day = dayString(new Date(h.t));
    return !days.has(day) && days.add(day);
  });
  loadToday();
}

/* 今日の献立を画面の状態に読み込む。保存されているのが別の日の献立なら、まっさらな状態から始める */
function loadToday() {
  ui.day = dayString();
  const saved = store.today?.day === ui.day ? store.today : { r: {}, lock: {} };
  ui.result = Object.fromEntries(MEAL_KEYS.map((k) => [k, saved.r[k] || { n: UNDRAWN }]));
  ui.locked = { ...saved.lock };
  ui.previous = null;
  ui.omakase = saved.o && MEAL_KEYS.includes(saved.o.k) ? saved.o : null;
  ui.previousO = null;
}

/* 今日の献立を保存する。最近の献立（朝・昼・夕は store.hist、おまかせは store.histO）の今日の行も、いまの内容に合わせる */
function saveToday() {
  const drawn = MEAL_KEYS.filter((k) => ui.result[k].n !== UNDRAWN);
  ui.day = dayString();
  store.today = {
    day: ui.day,
    r: Object.fromEntries(drawn.map((k) => [k, ui.result[k]])),
    lock: ui.locked,
    ...(ui.omakase ? { o: ui.omakase } : {}),
  };
  const isPastDay = (h) => dayString(new Date(h.t)) !== ui.day;
  if (drawn.length) {
    const row = Object.fromEntries(
      MEAL_KEYS.map((k) => [k, store.ON[k] && drawn.includes(k) ? ui.result[k].n : null]), // 食べない食事は null
    );
    const today = Object.values(row).some(Boolean) ? [{ t: Date.now(), r: row }] : [];
    store.hist = [...today, ...store.hist.filter(isPastDay)].slice(0, MAX_HISTORY);
  }
  if (ui.omakase) {
    const today = { t: Date.now(), k: ui.omakase.k, n: ui.omakase.n };
    store.histO = [today, ...store.histO.filter(isPastDay)].slice(0, MAX_HISTORY);
  }
  saveStore();
}
