/* =====================================================
   config.js ― 設定値（ここを変えるとアプリの中身が変わる）
   ===================================================== */

/* 保存キー。変えると、これまで登録したデータが見えなくなるので注意 */
const STORAGE_KEY = "kondate-b";

/* 食事の種類。key は保存データの中でも使われる（b=朝 / l=昼 / d=夕）。
   short はガチャボタンの説明で使う短い呼び名。
   食事を増やすときは、CSSの .meal-x の色（css/base.css）と、背景の絵（js/pictures.js の SCENES など）も追加する */
const MEALS = [
  { key: "b", label: "朝食", short: "朝" },
  { key: "l", label: "昼食", short: "昼" },
  { key: "d", label: "夕食", short: "夕" },
];
const MEAL_KEYS = MEALS.map((m) => m.key);
const MEAL_LABEL = Object.fromEntries(MEALS.map((m) => [m.key, m.label])); // b → "朝食"
const MEAL_SHORT = Object.fromEntries(MEALS.map((m) => [m.key, m.short])); // b → "朝"
const MEAL_KEY_BY_LABEL = Object.fromEntries(MEALS.map((m) => [m.label, m.key])); // "朝食" → b

/* ガチャの種類。ガチャ画面の上のボタンで切り替える。値は保存データ（store.kind）にも使われる
   ・KIND_MEALS ……… 朝・昼・夕：食事ごとに、その食事の料理から1品ずつ決める
   ・KIND_OMAKASE …… おまかせ：朝食・昼食・夕食の料理をすべて候補にして、1品だけ決める */
const KIND_MEALS = "meals";
const KIND_OMAKASE = "omakase";
const OMAKASE = "o";             // おまかせのカードを表す印（食事の key と同じ場所で使う）
const OMAKASE_LABEL = "おまかせ";

/* 表示用の文字 */
const UNDRAWN = "？"; // まだ抽選していないとき

/* 数値の設定 */
const MAX_HISTORY = 5;       // 最近の献立に残す日数（1日1行）
const MAX_NAME_LENGTH = 30;  // 料理名の最大文字数
const SPIN_FRAMES = 12;      // 抽選中に表示が切り替わる回数
const SPIN_INTERVAL_MS = 70; // 切り替わる間隔（ミリ秒）

/* 初めて開いたときに入っているサンプル料理 */
const DEFAULT_DISHES = {
  b: ["トースト＋目玉焼き", "納豆ご飯", "おにぎり", "ヨーグルトとフルーツ"],
  l: ["うどん", "チャーハン", "カレー", "パスタ"],
  d: ["焼き魚", "唐揚げ", "鍋", "生姜焼き", "ハンバーグ"],
};

/* テーマカラー（設定画面の丸ボタンの数と同じ）
   どの色も、文字と背景のコントラスト比が 4.5:1 以上になる組み合わせを確認済み。
     swatch : 丸ボタンに表示する2色
     bg     : 画面の背景（スマホ上部バーの色にも使う）。背景をもっと濃く／薄くしたいときはここを変える
     hue    : 文字・枠線・ふつうのボタンなどに、ほんのり付ける色合い（0〜360の角度。css/base.css で使う）
     cta    : ガチャボタンのグラデーション（濃い文字 #2b1a10 を載せる）
     button : 「追加」「保存」などのボタンの色（濃い文字 #2b1a10 を載せる）
     ink    : 選択中の文字・アイコンの色（白い背景に載せる）
     soft   : 選択中の背景の薄い色
     dark   : ダークモードのときの色（buttonText はボタンに載せる文字の色） */
const THEMES = [
  {
    name: "オレンジ",
    swatch: ["#ff7a45", "#ffb347"],
    bg: "#fff3e8",
    hue: 64,
    cta: ["#ff7a45", "#ffb347"],
    button: "#ff7a45",
    ink: "#b4410f",
    soft: "#ffeadf",
    dark: {
      bg: "#1e1710",
      ink: "#ff9a70",
      soft: "#4a3328",
      button: "#a94a26",
      buttonText: "#ffffff",
      cta: ["#a94a26", "#ad5427"],
    },
  },
  {
    name: "グリーン",
    swatch: ["#2fb67c", "#8fd694"],
    bg: "#e9f8f0",
    hue: 160,
    cta: ["#2fb67c", "#8fd694"],
    button: "#2fb67c",
    ink: "#146c36",
    soft: "#def3ea",
    dark: {
      bg: "#111b15",
      ink: "#8fd694",
      soft: "#23382e",
      button: "#8fd694",
      buttonText: "#1c1714",
      cta: ["#8fd694", "#6fdcaa"],
    },
  },
  {
    name: "ブルー",
    swatch: ["#3b82f6", "#7dd3fc"],
    bg: "#ebf4ff",
    hue: 258,
    cta: ["#3b82f6", "#7dd3fc"],
    button: "#3b82f6",
    ink: "#1d4ed8",
    soft: "#dfebfe",
    dark: {
      bg: "#131921",
      ink: "#7dd3fc",
      soft: "#1f2f42",
      button: "#7dd3fc",
      buttonText: "#1c1714",
      cta: ["#93c5fd", "#7dd3fc"],
    },
  },
  {
    name: "ピンク",
    swatch: ["#ec4899", "#f9a8d4"],
    bg: "#fff0f7",
    hue: 350,
    cta: ["#ec4899", "#f9a8d4"],
    button: "#ec4899",
    ink: "#be185d",
    soft: "#fce2ef",
    dark: {
      bg: "#1f1519",
      ink: "#f9a8d4",
      soft: "#45243a",
      button: "#f9a8d4",
      buttonText: "#1c1714",
      cta: ["#f9a8d4", "#fbcfe8"],
    },
  },
  {
    name: "パープル",
    swatch: ["#8b5cf6", "#c4b5fd"],
    bg: "#f4f1ff",
    hue: 294,
    cta: ["#a78bfa", "#c4b5fd"], // 紫は濃い文字との差が足りないので、始まりの色を少し明るくしている
    button: "#a78bfa",
    ink: "#6d28d9",
    soft: "#ece5fe",
    dark: {
      bg: "#191720",
      ink: "#c4b5fd",
      soft: "#2f2850",
      button: "#c4b5fd",
      buttonText: "#1c1714",
      cta: ["#c4b5fd", "#aaa4ff"],
    },
  },
];
