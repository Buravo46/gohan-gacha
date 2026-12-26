/* =====================================================
   utils.js ― 便利関数（どの画面からも使う小さな道具）
   ===================================================== */

/* idから要素を取得する。$("drawBtn") のように使う */
const $ = (id) => document.getElementById(id);

/* HTMLに文字を埋め込むとき、<  >  &  " を無害な形に変える（安全対策） */
function escapeHtml(text) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return text.replace(/[&<>"]/g, (c) => map[c]);
}

/* 配列からランダムに1件選ぶ（空なら undefined） */
const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

/* 日付を "2026-12-24" の形にする（端末の時刻で）。「同じ日かどうか」を比べるときと、ファイル名に使う */
function dayString(date = new Date()) {
  const two = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/* ---------- URL ---------- */

/* http:// または https:// で始まるURLか */
const isHttpUrl = (url) => /^https?:\/\//i.test(url);

/* 入力されたURLを整える。書き方が少し違っていても、エラーにせずに受け取る
   ・「おいしいカレー https://…」のように文字と一緒に貼り付けられたら、URLだけを取り出す
   ・「example.com/curry」のように https:// が無ければ、補う
   空なら ""、URLの形になっていなければ null を返す */
function normalizeUrl(text) {
  const value = text.trim();
  if (!value) return "";
  const found = value.match(/https?:\/\/[^\s<>"]+/i);
  if (found) return found[0];
  return /^[\w-]+(\.[\w-]+)*\.[a-z]{2,}([/?#]\S*)?$/i.test(value) ? "https://" + value : null;
}

/* ---------- 料理データ ---------- */

/* 入力された個人メモを整える。改行の書き方をそろえ、前後の空いた行を取る（途中の空行と、行の中身はそのまま） */
const tidyMemo = (text) => text.replace(/\r\n?/g, "\n").replace(/^\s*\n|\s+$/g, "");

/* 料理の合計数 */
const countDishes = (dishes) => MEAL_KEYS.reduce((sum, k) => sum + dishes[k].length, 0);

/* 料理データの複製（「元に戻す」のために、変更前の状態を取っておく） */
const cloneDishes = (dishes) => JSON.parse(JSON.stringify(dishes));

/* 空の料理データ { b:[], l:[], d:[] } */
const emptyDishes = () => Object.fromEntries(MEAL_KEYS.map((k) => [k, []]));

/* ---------- アイコン ----------
   JSで作る部品に入れる線のアイコン（Lucide の形。ISC License、一部は Feather 由来で MIT License。
   全文は THIRD_PARTY_NOTICES.md）。
   icon("check", 20) のように、名前と大きさ(px)を渡すとSVGのHTMLを返す */
const ICON_PATHS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  unlock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  memo: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8"/><path d="M8 17h5"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  redraw: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};
function icon(name, size = 18, strokeWidth = 2.2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

/* 料理に付けるボタン。ガチャの結果と料理リストで同じものを使う。1つの料理に1つだけ出す
   ・メモがある ………… 「メモ」 → メモの画面を開く（target は、どの料理かを表す data-memo の値）
   ・メモとレシピがある … 「メモ・レシピ」 → 同じくメモの画面。レシピは、その中のボタンから開く
   ・レシピだけ ………… 「レシピ」 → そのページを開く
   ・どちらもない ……… 何も出さない */
function dishLinkHtml(dish, target) {
  const name = escapeHtml(dish.n);
  if (dish.m) {
    return `<button type="button" class="pill" data-memo="${target}"
                    aria-label="「${name}」のメモ${dish.u ? "とレシピ" : ""}を見る">${
                      dish.u ? `<span>メモ<span class="pill-more">・レシピ</span></span>` : `${icon("memo", 16)}メモ`
                    }</button>`;
  }
  if (!dish.u) return "";
  return `<a class="pill" href="${escapeHtml(dish.u)}" target="_blank" rel="noopener"
             aria-label="「${name}」のレシピを開く">${icon("external", 16)}レシピ</a>`;
}

/* ---------- 描き直し ----------
   innerHTML で描き直すと、キーボードで選んでいた部品から選択（フォーカス）が外れてしまう。
   data-focus が同じ部品を描き直し後に選び直して、操作を続けられるようにする */
function renderKeepingFocus(container, html) {
  const active = document.activeElement;
  const key = container.contains(active) ? active.dataset.focus : null;
  container.innerHTML = html;
  if (key) container.querySelector(`[data-focus="${key}"]`)?.focus({ preventScroll: true });
}

/* ---------- お知らせ（画面下のスナックバー） ----------
   showSnack("削除しました", 元に戻す処理) のように使う。
   ・処理を渡すとボタンが付き、押すか閉じるまで消えない（別の画面に移っても残る）。
     数秒で消えると、気づいたときにはもう戻せないため。ボタンの文字は label で変えられる
   ・渡さなければ、4秒で自動的に消える */
let snackTimer;
let snackAction = null;

function showSnack(message, action, label = "元に戻す") {
  $("snackText").textContent = message;
  snackAction = action || null;
  $("snackUndo").hidden = !action;
  $("snackUndo").textContent = label;
  $("snackbar").hidden = false;
  clearTimeout(snackTimer);
  if (!action) snackTimer = setTimeout(hideSnack, 4000);
  announce(message);
}

function hideSnack() {
  clearTimeout(snackTimer);
  $("snackbar").hidden = true;
  snackAction = null;
}

/* 画面が変わるとき：読むだけのお知らせは消し、「元に戻す」のあるお知らせは残す */
function hideSnackOnMove() {
  if (!snackAction) hideSnack();
}

$("snackUndo").onclick = () => {
  const action = snackAction;
  hideSnack();
  if (action) action();
};
$("snackClose").onclick = hideSnack;

/* 読み上げソフトに文を伝える（画面には出ない） */
function announce(message) {
  const region = $("liveRegion");
  region.textContent = "";
  setTimeout(() => (region.textContent = message), 50);
}

/* ---------- 下から出てくるシート（<dialog>） ---------- */

const openedSheet = () => document.querySelector("dialog.sheet[open]");

/* 開く・閉じる。ブラウザの履歴も合わせて、スマホの「戻る」操作でシートだけが閉じるようにする
   （合わせないと、戻る操作で後ろの画面やアプリごと閉じてしまう。syncHistory は js/app.js） */
function openSheet(sheet) {
  hideSnackOnMove();
  sheet.showModal();
  syncHistory();
}
function closeSheet(sheet) {
  sheet.close();
  syncHistory();
}

for (const sheet of document.querySelectorAll("dialog.sheet")) {
  // 外側（暗い背景）をタップしたら閉じる
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) closeSheet(sheet);
  });
  sheet.addEventListener("close", () => {
    fitSheetToKeyboard();
    syncHistory(); // Escキーのように、closeSheet を通らずに閉じたときのため
  });
  for (const type of ["transitionend", "animationend"]) { // すべり出る動きが終わったら、測り直す
    sheet.addEventListener(type, (e) => e.target === sheet && fitSheetToKeyboard());
  }
  closeBySwipe(sheet);
}

/* シートの上部（つまみと見出し）を下へ引いたら閉じる。
   100px以上引くか、下へはじくように動かすと閉じ、それより小さければ元の位置に戻る */
function closeBySwipe(sheet) {
  const top = sheet.querySelector(".sheet-top");
  let start = null;
  const distance = (e) => Math.max(0, e.clientY - start.y);

  top.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.target.closest("button")) return;
    start = { y: e.clientY, time: e.timeStamp };
    top.setPointerCapture(e.pointerId); // 指が上部の外に出ても、続きを受け取る
    sheet.style.transition = "none";
  });
  top.addEventListener("pointermove", (e) => {
    if (start) sheet.style.transform = `translateY(${distance(e)}px)`;
  });
  const release = (e) => {
    if (!start) return;
    const moved = distance(e);
    const flicked = moved > 30 && moved / (e.timeStamp - start.time) > 0.5; // 1ミリ秒に0.5pxより速い
    start = null;
    sheet.style.transition = "";
    sheet.style.transform = "";
    if (e.type === "pointerup" && (moved > 100 || flicked)) closeSheet(sheet);
  };
  top.addEventListener("pointerup", release);
  top.addEventListener("pointercancel", release);
}

/* キーボードが出たら、重なる分だけシートを持ち上げる（iPhone 用）。
   iPhone はキーボードが画面の上に重なるだけなので、何もしないと下のボタンが隠れてしまう。
   Android（Chrome）は index.html の interactive-widget の設定で画面の方が縮むので、重なりは0になる */
function fitSheetToKeyboard() {
  const sheet = openedSheet();
  const view = window.visualViewport;
  let covered = 0;
  if (sheet && view && view.scale < 1.01) { // 画面を指で拡大しているときは何もしない
    const style = getComputedStyle(sheet);
    const lifted = parseFloat(style.marginBottom);
    const moved = new DOMMatrixReadOnly(style.transform).m42; // すべり出る途中・指で引いている途中のずれ
    const screenBottom = sheet.getBoundingClientRect().bottom - moved + lifted;
    covered = Math.max(0, Math.round(screenBottom - view.offsetTop - view.height));
  }
  const root = document.documentElement.style;
  root.setProperty("--keyboard-h", covered + "px");
  root.setProperty("--view-top", (covered ? view.offsetTop : 0) + "px");
}
window.visualViewport?.addEventListener("resize", fitSheetToKeyboard);
window.visualViewport?.addEventListener("scroll", fitSheetToKeyboard);

/* ---------- 入力欄のエラー表示 ----------
   入力欄のすぐ下にある id="○○Error" の要素に出す。message が空ならエラーを消す */
function setFieldError(input, message) {
  const errorEl = $(input.id + "Error");
  errorEl.hidden = !message;
  errorEl.querySelector("span").textContent = message || "";
  if (message) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}
