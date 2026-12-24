/* =====================================================
   theme.js ― 見た目の設定：テーマカラー・画面の色（ライト／ダーク／端末に合わせる）・文字の大きさ
   ===================================================== */

/* ---------- テーマカラー ---------- */

/* テーマを適用し、丸ボタンを描画する。index が未指定ならオレンジ（0番） */
function applyTheme(index) {
  const selected = THEMES[index] ? index : 0;
  const theme = THEMES[selected];

  // CSS変数を書き換える（ライト用とダーク用の両方。どちらを使うかはCSS側で決まる）
  const colors = {
    "--theme-hue": theme.hue,
    "--theme-bg": theme.bg,
    "--theme-bg-dark": theme.dark.bg,
    "--theme-ink": theme.ink,
    "--theme-soft": theme.soft,
    "--theme-btn": theme.button,
    "--theme-cta-1": theme.cta[0],
    "--theme-cta-2": theme.cta[1],
    "--theme-ink-dark": theme.dark.ink,
    "--theme-soft-dark": theme.dark.soft,
    "--theme-btn-dark": theme.dark.button,
    "--theme-btn-fg-dark": theme.dark.buttonText,
    "--theme-cta-1-dark": theme.dark.cta[0],
    "--theme-cta-2-dark": theme.dark.cta[1],
  };
  for (const [name, value] of Object.entries(colors)) {
    document.documentElement.style.setProperty(name, value);
  }
  updateThemeColor(); // 背景色が変わるので、スマホの上部バーも合わせる

  // 丸ボタン：左上と右下で2色に分けて見せる。選ばれているものにはチェックを付ける
  $("themeName").textContent = theme.name;
  renderKeepingFocus(
    $("themePicker"),
    THEMES.map(
      (t, i) => `
        <button type="button" data-theme-index="${i}" data-focus="theme-${i}"
                aria-pressed="${i === selected}" aria-label="${t.name}"
                style="background: linear-gradient(135deg, ${t.swatch[0]} 0 50%, ${t.swatch[1]} 50% 100%)">
          ${i === selected ? icon("check", 20, 3) : ""}
        </button>`,
    ).join(""),
  );
}

/* 丸ボタンを押したとき */
$("themePicker").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  store.th = Number(btn.dataset.themeIndex);
  saveStore();
  applyTheme(store.th);
};

/* ---------- 画面の色 ---------- */
const MODES = ["light", "dark", "auto"];

/* 画面の色を適用し、選択ボタンの表示を合わせる。
   「端末に合わせる」（auto）のときは data-theme を外し、スマホの設定（CSSの prefers-color-scheme）に任せる */
function applyMode(mode) {
  const current = MODES.includes(mode) ? mode : "auto";
  if (current === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", current);

  for (const btn of $("modePicker").querySelectorAll("button")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.mode === current));
  }
  updateThemeColor();
}

/* 画面の色のボタンを押したとき */
$("modePicker").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  store.mode = btn.dataset.mode;
  saveStore();
  applyMode(store.mode);
};

/* スマホの上部バーの色を、いまの背景色に合わせる */
function updateThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if (bg) document.querySelector("meta[name=theme-color]").content = bg;
}
// 「端末に合わせる」のとき、スマホ側でライト／ダークが切り替わったら追従する
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", updateThemeColor);

/* ---------- 文字の大きさ ---------- */

/* 文字の大きさを適用する。large が 1 なら <html data-text="large">（倍率はCSS側で定義） */
function applyTextSize(large) {
  if (large) document.documentElement.setAttribute("data-text", "large");
  else document.documentElement.removeAttribute("data-text");

  for (const btn of $("sizePicker").querySelectorAll("button")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.large === (large ? "1" : "0")));
  }
}

/* 「ふつう」「大きい」を押したとき */
$("sizePicker").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  store.large = Number(btn.dataset.large);
  saveStore();
  applyTextSize(store.large);
};
