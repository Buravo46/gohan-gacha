/* =====================================================
   app.js ― タブ切替・戻る操作・ホーム画面に追加・起動処理（最後に読み込まれる）
   ===================================================== */

/* ---------- タブ切替 ---------- */
const TABS = ["gacha", "dishes", "settings"];

/* いまのタブ（ui.tab）に合わせて、画面とタブバーの表示を切り替える */
function renderTab() {
  for (const name of TABS) {
    $("view-" + name).hidden = name !== ui.tab;
  }
  for (const btn of $("tabBar").querySelectorAll("button")) {
    if (btn.dataset.tab === ui.tab) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }
  $("ctaBar").hidden = ui.tab !== "gacha"; // ガチャボタンはガチャ画面だけ
  updateFab();                             // ＋ボタンは料理リスト画面だけ
}

/* 画面を切り替える。スクロール位置は画面ごとに覚えておき、戻ってきたら続きから見られるようにする */
function switchTab(tab) {
  if (tab === ui.tab) return;
  ui.scroll[ui.tab] = scrollY;
  ui.tab = tab;
  renderTab();
  hideSnackOnMove();
  scrollTo(0, ui.scroll[tab] || 0);
}

/* タブを押したとき */
function goTab(tab) {
  if (tab === ui.tab) return scrollTo(0, 0); // いまのタブをもう一度押したら、先頭に戻る
  switchTab(tab);
  syncHistory();
}

$("tabBar").onclick = (e) => {
  const btn = e.target.closest("button");
  if (btn) goTab(btn.dataset.tab);
};

/* ---------- 戻る操作（Android の戻る・iPhone の端からのスワイプ・ブラウザの戻るボタン） ----------
   「戻る」で シート → ほかの画面 → ガチャ画面 → アプリを閉じる の順に戻れるように、
   ブラウザの履歴を、いま見えている画面と同じ重なりにしておく。
     ガチャ画面 ………………………… [ガチャ]
     料理リスト ………………………… [ガチャ][料理リスト]
     料理リストで追加シート …… [ガチャ][料理リスト][シート] */
let goingBack = false; // アプリの側から1つ戻して、それが終わるのを待っているところか

/* 履歴のいまの場所 { tab:"dishes", sheet:"addSheet" }（sheet は、シートの分のときだけ） */
const historyState = () => history.state || { tab: "gacha" };

/* 履歴を、いま見えている画面に合わせる（画面を切り替えた後と、シートを開け閉めした後に呼ぶ） */
function syncHistory() {
  if (goingBack) return; // 戻り終わったら、下の popstate からもう一度呼ばれる
  const sheet = openedSheet();
  const now = historyState();

  // 1つ多く重なっているとき（シートを閉じた後・ガチャ画面に戻った後）：1つ戻す。終わるまで少し時間がかかる
  if (now.sheet ? !sheet : ui.tab === "gacha" && now.tab !== "gacha") {
    goingBack = true;
    history.back();
    return;
  }
  // 読み込み直した後など、シートの分がもう積んであるとき
  if (now.sheet) return history.replaceState({ tab: ui.tab, sheet: sheet.id }, "");

  if (ui.tab !== now.tab) {
    if (now.tab === "gacha") history.pushState({ tab: ui.tab }, "");
    else history.replaceState({ tab: ui.tab }, "");
  }
  if (sheet) history.pushState({ tab: ui.tab, sheet: sheet.id }, "");
}

window.addEventListener("popstate", () => {
  if (goingBack) {
    goingBack = false; // アプリの側から戻し終わった。その間に別のボタンが押されていたら、続きを合わせる
  } else {
    // 利用者が戻った（進んだ）とき：画面の方を、履歴に合わせる
    // （シートを開いているときの1つ前は、同じ画面のシートなしの状態なので、シートだけが閉じる）
    const { tab, sheet } = historyState();
    switchTab(tab);
    if (!sheet && openedSheet()) closeSheet(openedSheet());
  }
  syncHistory();
});

/* ---------- 離れて戻ったときに、続きから使えるようにする ----------
   スマホは、裏にあるアプリを予告なく終わらせることがある。次に開いたとき、離れる前の状態に戻す。
   ・どの画面にいたか、どのシートを開いていたか … ブラウザの履歴（history.state）に入っている
   ・スクロール位置、編集シートの書きかけ、見ていたメモ … 離れた時点で、下の rememberScreen で保存する
   ・追加シートの書きかけ ……………………………… 1文字ごとに保存している（js/dishes.js の saveDraft） */
const SCREEN_KEY = STORAGE_KEY + "-screen";

function rememberScreen() {
  let editing = null;
  if (ui.editing) {
    const { key, index, fromMemo } = ui.editing;
    editing = { key, index, fromMemo, was: store.D[key][index].n, typed: typedInEdit(), changed: isEditChanged() };
  }
  try {
    localStorage.setItem(SCREEN_KEY, JSON.stringify({ meal: ui.mealTab, y: scrollY, editing, memo: ui.memo }));
  } catch (e) {
    /* 保存できない環境では、画面の先頭から始まるだけ */
  }
}

function rememberedScreen() {
  try {
    return JSON.parse(localStorage.getItem(SCREEN_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function restoreScreen() {
  const state = history.state;
  const { meal, y, editing, memo } = rememberedScreen();
  const canEdit = editing && store.D[editing.key][editing.index]?.n === editing.was;
  const draft = store.draft;
  if (draft) {
    $("addName").value = draft.n;
    $("addMemo").value = draft.m || "";
    $("addUrl").value = draft.u;
  }

  // 新しく開いたとき：ガチャ画面から。ただし、書きかけの文字があれば、そのシートの続きから
  if (!state) {
    history.replaceState({ tab: "gacha" }, "");
    if (draft?.open) {
      goTab("dishes");
      openAddSheet(draft.k);
    } else if (canEdit && editing.changed) {
      goTab("dishes");
      resumeEdit(editing);
    }
    return;
  }

  // 読み込み直されたとき（履歴が残っている）：いた場所に戻す
  ui.mealTab = meal || ui.mealTab;
  ui.tab = state.tab;
  renderDishList();
  renderTab();
  scrollTo(0, y || 0);
  if (state.sheet === "addSheet") openAddSheet(draft?.k);
  else if (state.sheet === "editSheet" && canEdit) resumeEdit(editing);
  else if (state.sheet === "memoSheet" && memo) {
    const dish = store.D[memo.key].find((d) => d.n === memo.n);
    if (dish?.m) openMemoSheet(memo.key, dish);
  }
  syncHistory(); // 続きから始められないシート（CSVの読み込みなど）の分を片付ける
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") rememberScreen();
  else refreshDay(); // 日付が変わっていたら、新しい日の献立にする
});
window.addEventListener("pagehide", rememberScreen);
setInterval(refreshDay, 60 * 1000); // 開いたまま日付が変わったとき（1分ごとに確かめる）

/* ---------- 画面下の固定部分 ----------
   ガチャボタン・タブバーなどの高さを、本文の下の余白（--dock-h）に入れる。
   文字の大きさやお知らせの有無で高さが変わっても、本文の最後が隠れないようにするため */
function watchDockHeight() {
  const dock = $("dock");
  const apply = () => document.documentElement.style.setProperty("--dock-h", dock.offsetHeight + "px");
  if ("ResizeObserver" in window) new ResizeObserver(apply).observe(dock);
  apply();
}

/* ---------- 通信がないとき ----------
   このアプリは通信なしで使えるが、レシピのページだけは開けない。
   エラー画面に飛ばさず、開けない理由を知らせる */
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[target="_blank"]');
  if (!link) return;
  const message = navigator.onLine ? "" : "通信がないため、レシピのページを開けません";
  if (message) e.preventDefault();
  // お知らせはシートの後ろに隠れるので、シートの中のリンクは、その場所に出す
  if (link === $("editUrlOpen")) setFieldError($("editUrl"), message);
  else if (link === $("memoRecipe")) setFieldError(link, message);
  else if (message) showSnack(message);
});

/* iPhone の Safari で「押している間」の見た目（:active）を効かせるためのおまじない */
document.addEventListener("touchstart", () => {}, { passive: true });

/* ---------- ホーム画面に追加 ---------- */

/* Android の Chrome などで使える「インストール」の確認画面（使えない環境では null のまま） */
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => (installPrompt = e));
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  $("appGroup").hidden = true;
});

/* すでにホーム画面から開いているか */
const isStandalone = () =>
  matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

/* iPhone・iPad か（iPadはパソコンのふりをするので、タッチ対応かどうかでも見分ける） */
const isIOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/* 「ホーム画面に追加」：確認画面が使えればそれを出し、使えなければ手順のシートを出す */
$("installBtn").onclick = async () => {
  if (installPrompt) {
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      installPrompt = null; // 確認画面は1回しか使えない
      if (choice.outcome === "accepted") $("appGroup").hidden = true;
      return;
    } catch (e) {
      installPrompt = null; // 使えなかったときは、下の手順のシートを出す
    }
  }
  $("installFor").textContent = isIOS ? "iPhone（Safari）の場合" : "Android（Chrome）の場合";
  $("stepsIos").hidden = !isIOS;
  $("stepsAndroid").hidden = isIOS;
  $("installNote").hidden = !isIOS; // 保存場所が別になるのは iPhone だけ
  setInstallExportLabel("CSVに書き出す", "download");
  openSheet($("installSheet"));
};

/* シートの中の「CSVに書き出す」ボタンの表示 */
function setInstallExportLabel(text, iconName) {
  $("installExport").innerHTML = icon(iconName, 18, iconName === "check" ? 2.6 : 2.2) + text;
}

$("installExport").onclick = async () => {
  const result = await exportCsv();
  if (result.ok) setInstallExportLabel("書き出しました", "check");
  else if (result.message) setInstallExportLabel(result.message, "download");
};

$("installClose").onclick = () => closeSheet($("installSheet"));

/* ---------- 起動 ---------- */
history.scrollRestoration = "manual";           // スクロール位置は restoreScreen と switchTab で戻す
loadStore();                                    // 1. 保存データを読み込む
applyTheme(store.th);                           // 2. テーマカラー
applyMode(store.mode);                          //    画面の色（ライト／ダーク／端末に合わせる）
applyTextSize(store.large);                     //    文字の大きさ
refreshDishViews();                             // 3. 各画面を描画
renderTab();
// すでにホーム画面から開いている／Claude上の公開ページのときは「ホーム画面に追加」を出さない
$("appGroup").hidden = isStandalone() || Boolean(window.claude);
watchDockHeight();
restoreScreen();                                // 4. 離れる前の場所に戻す

/* ---------- PWA：オフライン対応（Service Worker） ----------
   sw.js と同じ場所に置いて https で公開すると有効になる。
   Claude上の公開ページでは何もしない。 */
if ("serviceWorker" in navigator && !window.claude) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
