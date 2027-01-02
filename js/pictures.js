/* =====================================================
   pictures.js ― 料理・カプセル・時間帯の絵
   ・絵はすべて、円・楕円・曲線の座標を決めて一から描いたSVG。
     写真・既存のイラスト・素材集・絵文字の絵は使っていない（README の「アイコンと絵」）
   ・どの絵も 120×120 のマスに描いてあるので、好きな大きさで表示できる
   ===================================================== */

/* ---------- 描くための小さな道具 ---------- */
const oval = (cx, cy, rx, ry, fill, more = "") =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const shape = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, color, width, more = "") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const turn = (deg, x, y, body) => `<g transform="rotate(${deg} ${x} ${y})">${body}</g>`;
const put = (x, y, body, scale = 1, deg = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${scale})">${body}</g>`;
/* 色を塗り、左上から光が当たっているように陰影を重ねる */
const solid = (d, fill) => shape(d, fill) + shape(d, "url(#pic-shade)");

/* 陰影のもとになるグラデーション。ページに1回だけ入れて、すべての絵から使う */
const PICTURE_DEFS = `
  <linearGradient id="pic-shade" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/>
  </linearGradient>
  <linearGradient id="pic-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#efe8dc"/></linearGradient>
  <linearGradient id="pic-rice" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#e6dccb"/></linearGradient>
  <linearGradient id="cap-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd45c"/><stop offset="1" stop-color="#ffa51f"/></linearGradient>
  <linearGradient id="cap-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fdcae"/><stop offset="1" stop-color="#1fa877"/></linearGradient>
  <linearGradient id="cap-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a59dff"/><stop offset="1" stop-color="#6a5ce8"/></linearGradient>`;

/* ---------- うつわ ---------- */
const SHADOW = 'opacity=".15"';
function plate(y = 86, rx = 53, ry = 19, tint = "url(#pic-plate)") {
  return oval(60, y + 13, rx - 7, 7, "#2b1a10", SHADOW) + oval(60, y + 4, rx, ry, "#cfc3b2") + oval(60, y, rx, ry, tint)
    + oval(60, y, rx - 11, ry - 5.5, "#e3d9ca") + oval(60, y + 1.2, rx - 11.5, ry - 6, "#fbf8f3");
}
/* 茶碗・どんぶり。colors = [本体, 濃い色, ふち]、inside = 中身（手前のふちに隠れる）、ry = 口の開き具合（大きいほど上から見た形） */
const BOWLS = {
  red: ["#e8503a", "#9f2a1a", "#ffd0c2"], blue: ["#3c72c8", "#1f437f", "#d4e4ff"], white: ["#f3ecdf", "#c3b6a2", "#ffffff"],
  brown: ["#8d5b3d", "#54321f", "#d3a681"], black: ["#45424b", "#242229", "#8b8794"], glass: ["#bfe3ef", "#86bccd", "#f2fcff"],
};
function bowl(name, inside, { y = 58, ry = 13, soup = "" } = {}) {
  const [base, deep, rim] = BOWLS[name];
  const front = `M11 ${y}A49 ${ry} 0 0 0 109 ${y}C109 ${y + 27} 89 103 60 103S11 ${y + 27} 11 ${y}z`;
  return oval(60, 106, 33, 6, "#2b1a10", SHADOW) + shape("M43 99h34l-3 9H46z", deep)
    + oval(60, y, 49, ry, rim) + oval(60, y + 1, 45, ry - 2.5, soup || deep) + inside
    + solid(front, base) + line(`M11.5 ${y}A48.5 ${ry} 0 0 0 108.5 ${y}`, rim, 4);
}

/* ---------- 具 ---------- */
const RICE = "M19 62c-3-10 4-18 11-20 1-9 10-15 18-13 6-6 18-6 24 0 8-2 17 4 18 13 7 2 14 10 11 20-8 12-74 12-82 0z";
const riceGrains = [[36, 50, -30], [47, 38, 20], [58, 47, -15], [71, 36, 28], [82, 49, -25], [66, 56, 10], [44, 58, 5], [28, 58, 35], [92, 59, -10]]
  .map(([x, y, a]) => turn(a, x, y, oval(x, y, 4, 2.2, "#ddd1bd"))).join("");
const rice = shape(RICE, "url(#pic-rice)") + riceGrains;
const leaf = (x, y, s = 1, deg = 0, c = "#4aa35a") =>
  put(x, y, shape("M0 0C4-9 14-11 22-6 18 3 9 7 0 0z", c) + line("M2 0C8-3 14-5 19-5.5", "#2f7d41", 1.2), s, deg);
const negi = (list) => list.map(([x, y]) => oval(x, y, 3.2, 2.2, "#7fc45c") + oval(x, y, 1.3, 0.9, "#e3f5cf")).join(""); // 刻みねぎ
const yolk = (x, y, r = 9) => oval(x, y, r, r * 0.86, "#ffae1c") + oval(x - r * 0.3, y - r * 0.32, r * 0.32, r * 0.2, "#fff", 'opacity=".85"');
const friedEgg = (x, y, s = 1) => put(x, y,
  shape("M-22 2c-3-11 9-19 20-15C7-20 23-12 22 1c5 10-6 18-16 15C-4 23-22 15-22 2z", "#d9bf8f", 'transform="translate(0 2.5)"')
  + shape("M-22 2c-3-11 9-19 20-15C7-20 23-12 22 1c5 10-6 18-16 15C-4 23-22 15-22 2z", "#fff") + yolk(1, 1), s);
const cube = (x, y, s = 1, [t, l, r] = ["#ffffff", "#efe7d9", "#dcd0bd"]) => put(x, y, // 豆腐・じゃがいも・にんじん
  shape("M0-6 9-2 0 3-9-2z", t) + shape("M-9-2 0 3v7l-9-4z", l) + shape("M9-2 0 3v7l9-4z", r), s);
const POTATO = ["#ffe08a", "#f4c65c", "#dba63f"], CARROT = ["#ff9f55", "#f5812e", "#d9661a"];
const broccoli = (x, y, s = 1) => put(x, y, shape("M-3 2h6l2 9h-10z", "#a9d27b")
  + [[-7, 0, 6], [0, -5, 7], [7, 0, 6], [0, 2, 6]].map(([a, b, r]) => oval(a, b, r, r * 0.9, "#4c9f45")).join("")
  + [[-8, -2], [-1, -8], [6, -2]].map(([a, b]) => oval(a, b, 2.4, 2, "#7cc36a")).join(""), s);
const tomato = (x, y, r = 7) => oval(x, y, r, r * 0.92, "#e8442f") + oval(x - r * 0.3, y - r * 0.35, r * 0.34, r * 0.2, "#fff", 'opacity=".7"');
const lemon = (x, y, s = 1, deg = 0) => put(x, y, shape("M-12 0A12 12 0 0 0 12 0z", "#f7c62f") + shape("M-9.5 0A9.5 9.5 0 0 0 9.5 0z", "#fff3a8")
  + line("M0 0v8M0 0l-6 6M0 0l6 6", "#f7d95a", 1.4), s, deg);
const steam = (x = 60, y = 30) => `<g class="steam">${[-14, 0, 14].map((d, i) =>
  line(`M${x + d} ${y}c-5-5 5-9 0-${i === 1 ? 17 : 13}`, "#fff", 4, 'opacity=".78"')).join("")}</g>`;
const mound = (c) => solid("M22 84c-2-26 14-46 38-46s40 20 38 46c-10 9-66 9-76 0z", c);
const bits = (list, colors) => list.map(([x, y, a], i) => turn(a, x, y,
  `<rect x="${x - 3.5}" y="${y - 2.5}" width="7" height="5" rx="1.6" fill="${colors[i % colors.length]}"/>`)).join("");
const nori = "#22313b";
const onigiri = (x, y, s = 1) => put(x, y,
  line("M0-30c6 0 10 4 14 10 7 11 13 22 18 32 5 11 1 22-11 22h-42c-12 0-16-11-11-22 5-10 11-21 18-32 4-6 8-10 14-10z", "#d8ccb8", 3) + solid("M0-30c6 0 10 4 14 10 7 11 13 22 18 32 5 11 1 22-11 22h-42c-12 0-16-11-11-22 5-10 11-21 18-32 4-6 8-10 14-10z", "#fffdf8")
  + shape("M-13 14c0-3 2-5 5-5H8c3 0 5 2 5 5v20h-26z", nori), s);

/* ---------- 料理 ---------- */
const noodleLines = (color, dark) =>
  line("M20 56c10-10 22 8 34-2s22 8 46-3", dark, 7) + line("M20 55c10-10 22 8 34-2s22 8 46-3", color, 5)
  + line("M24 64c12-9 20 6 34-2s24 5 38-3", dark, 7) + line("M24 63c12-9 20 6 34-2s24 5 38-3", color, 5)
  + line("M34 72c10-7 18 4 28-1s18 2 26-3", dark, 7) + line("M34 71c10-7 18 4 28-1s18 2 26-3", color, 5);
const tangle = (base, dark, light) => oval(60, 74, 36, 19, dark) + oval(60, 71, 36, 19, base) + oval(60, 63, 25, 14, dark) + oval(60, 61, 25, 14, base)
  + line("M28 72c8 12 54 14 64-1M34 64c10 10 44 10 52 0M40 58c8 8 32 8 40 0M46 52c6 5 22 5 28 0M31 80c14 9 44 9 58 0", light, 2.6)
  + line("M29 76c10 11 52 12 62 0M37 61c8 9 38 9 46 0", dark, 1.8);

const DISH_ART = {
  toast: (name) => plate(94, 48, 14) + turn(-5, 60, 58,
    solid("M28 42c-10-5-8-22 7-22h50c15 0 17 17 7 22v44c0 5-3 8-8 8H36c-5 0-8-3-8-8z", "#cb8537")
    + shape("M34 40c-10-4-8-14 3-14h46c11 0 13 10 3 14v43c0 3-2 5-5 5H39c-3 0-5-2-5-5z", "#ffe6b5")
    + (/卵|玉子|たまご|目玉|エッグ/.test(name) ? friedEgg(60, 58, 1.02)
      : shape("M47 50l22-5 5 17-22 5z", "#f2c63a") + shape("M47 50l22-5 2 6-22 5z", "#ffe27a"))),
  rice: (name) => bowl("blue", rice + (/納豆/.test(name)
    ? [[46, 38], [56, 33], [67, 34], [76, 40], [52, 43], [62, 41], [71, 46], [60, 49], [43, 46]].map(([x, y], i) =>
        turn(i * 37, x, y, oval(x, y, 5.6, 4.2, i % 2 ? "#b8752c" : "#9a5c1d") + oval(x - 1.6, y - 1.4, 1.6, 1, "#f0c88f"))).join("")
      + negi([[50, 34], [64, 45], [73, 39]])
    : /卵|玉子|たまご/.test(name) ? yolk(60, 38, 11) : oval(60, 34, 9, 7.4, "#d93a34") + line("M56 32q4 3 8 .5", "#a92524", 1.6))),
  donburi: () => bowl("black", rice + solid("M24 50c4-16 22-24 38-23 17 0 32 9 35 23-8 10-64 10-73 0z", "#b96c33")
    + line("M34 48c6-8 14-12 22-13M50 52c6-8 14-11 24-11M70 53c5-6 11-8 18-7", "#e3a467", 4.5) + negi([[52, 42], [64, 37], [77, 45], [60, 49]]) + yolk(62, 41, 7)),
  onigiri: () => plate(94, 52, 14) + onigiri(38, 60, 0.86) + onigiri(78, 62, 0.98),
  yogurt: () => bowl("glass", oval(60, 52, 43, 16, "#fff") + oval(60, 48, 33, 11, "#fff")
    + put(42, 42, solid("M0-10c9 0 13 7 10 14C7 12 3 15 0 15S-7 12-10 4C-13-3-9-10 0-10z", "#e63f43") + shape("M-6-9 0-5l6-4-2-3h-8z", "#5cab4f") + [[-4, -1], [3, 0], [0, 6]].map(([x, y]) => oval(x, y, 0.9, 1.2, "#ffd98a")).join(""), 1.05, -14)
    + oval(66, 40, 11, 9, "#8cc63f") + oval(66, 40, 8.5, 6.8, "#b9e36a") + oval(66, 40, 3, 2.3, "#f3fbdc") + [0, 60, 120, 180, 240, 300].map((a) => turn(a, 66, 40, oval(71.5, 40, 1.3, 0.7, "#33431c"))).join("")
    + [[82, 47], [88, 54], [55, 53]].map(([x, y]) => oval(x, y, 5.6, 5.2, "#4a4fa8") + oval(x - 1.5, y - 1.8, 1.7, 1, "#aab0f0")).join("") + leaf(73, 53, 0.6, -10), { y: 58, ry: 15 }),
  udon: () => bowl("blue", noodleLines("#fffaf0", "#dcc79a") + shape("M36 50a13 11 0 0 1 26 0z", "#ff9fb2") + shape("M39 50a10 8 0 0 1 20 0z", "#fff")
    + solid("M66 45l22 5-7 14-22-5z", "#e2a24a") + negi([[48, 60], [55, 66], [42, 65], [77, 69]]), { y: 58, ry: 23, soup: "#e8b765" }),
  soba: () => bowl("black", noodleLines("#b99c83", "#806650") + oval(48, 53, 11, 8, "#fff") + yolk(48, 52, 6) + negi([[66, 52], [73, 57], [68, 62], [80, 53]]) + shape("M78 40l14 5-3 12-14-5z", nori), { y: 58, ry: 23, soup: "#a5632c" }),
  ramen: () => bowl("red", noodleLines("#ffe39a", "#d9a544") + solid("M30 49c4-9 22-11 27-3 3 8-5 14-14 14-9 1-16-4-13-11z", "#c98a63") + line("M35 50c4-5 13-6 17-2", "#f3cdb2", 3)
    + oval(72, 48, 10.5, 8, "#fff") + yolk(72, 48, 5.8) + shape("M84 32l15 6-4 18-14-6z", nori) + oval(58, 63, 8, 5.5, "#fff") + line("M54 63c1-3 7-3 7 0s-4 2.5-4 .5", "#ff7f9e", 1.7) + negi([[44, 65], [74, 63], [82, 60]]), { y: 58, ry: 23, soup: "#e79a4a" }),
  yakisoba: () => plate() + tangle("#c98242", "#8f5426", "#e8b073") + bits([[44, 60, 20], [58, 54, -30], [74, 62, 40], [52, 72, -10], [68, 76, 15], [84, 72, -20]], ["#8cc66a", "#f08a4b", "#cfe8a5"]) + shape("M52 48l8-4 8 4-3 5h-10z", "#e23f4c"),
  pasta: () => plate() + tangle("#f7cf6d", "#d9a13a", "#ffeab0") + solid("M42 58c0-10 10-14 18-13 9-2 19 4 18 13 1 8-9 11-18 10-9 1-18-2-18-10z", "#d8452c") + oval(53, 53, 4, 2.3, "#ff9b80") + leaf(60, 50, 0.85, -18) + leaf(60, 51, 0.7, 196),
  curry: () => plate(84, 55, 25) + shape("M18 82c2-16 22-24 40-20 22 2 45 8 44 22-2 12-26 18-46 16S16 94 18 82z", "#8b4513") + shape("M18 80c2-16 22-24 40-20 22 2 45 8 44 21-2 12-26 17-46 15S16 92 18 80z", "#b5652a")
    + shape("M12 82c-5-9 0-18 7-20 1-8 9-13 16-11 6-5 16-3 19 3 7 0 13 6 12 13 5 4 4 11-1 14-3 5-9 5-13 9-12 9-35 5-40-8z", "url(#pic-rice)") + [[24, 66, -30], [36, 58, 15], [48, 62, -20], [30, 76, 25], [44, 74, -10], [55, 72, 30], [22, 84, 10], [38, 86, -18]].map(([x, y, a]) => turn(a, x, y, oval(x, y, 3.4, 1.9, "#ddd1bd"))).join("")
    + cube(74, 74, 1, POTATO) + cube(89, 83, 0.85, CARROT) + cube(64, 86, 0.9, CARROT) + cube(80, 91, 0.75, POTATO) + line("M70 65c8-2 18 0 24 5", "#dc9350", 2.6),
  friedRice: () => plate() + mound("#f4c55f") + bits([[42, 62, 20], [56, 48, -30], [70, 54, 40], [82, 68, -10], [50, 74, 15], [66, 72, -20], [36, 78, 30], [76, 80, 5], [60, 62, 60]], ["#62ad55", "#ef6a50", "#ffe9a6"])
    + [[48, 54], [62, 82], [84, 78], [72, 44]].map(([x, y]) => oval(x, y, 3, 2.7, "#62ad55")).join("") + leaf(52, 39, 0.7, -12),
  fish: () => plate(86, 56, 17, "#dfe9f2") + solid("M12 74c8-19 38-26 64-14 8 3 14 7 18 11l15-10c3 9 2 21-1 29l-15-9c-5 5-12 9-20 11-27 7-52 1-61-18z", "#7e96ab")
    + shape("M14 77c18 8 52 9 78-2-4 7-12 13-20 15-26 7-50 2-58-13z", "#e6ecef") + oval(26, 70, 3, 3, "#fff") + oval(26, 70, 1.7, 1.7, "#1d2730") + line("M36 62c5 7 5 14 0 21", "#5f7588", 2)
    + line("M50 60l-6 14M62 58l-6 16M74 61l-5 14", "#5b4334", 3.2, 'opacity=".75"') + lemon(86, 95, 0.75, -14) + oval(30, 96, 10, 6, "#fff") + oval(30, 94, 7, 4, "#fff"),
  karaage: () => plate() + shape("M18 78c-4-12 6-18 12-16 2-10 14-14 20-8 8-8 20-4 22 4 10-6 22 0 22 10 8 2 12 12 4 18-20 8-62 8-80-8z", "#8ecb52") + shape("M22 80c12-6 60-8 76 2-20 8-60 8-76-2z", "#6fae3d")
    + [[40, 72, 15], [64, 58, 16], [82, 76, 14], [59, 80, 14]].map(([x, y, r], i) => turn(i * 50, x, y, solid(`M${x - r} ${y}c-1-9 6-13 ${r} -${r * 0.86} 9-2 ${r} 5 ${r} ${r * 0.8} 1 9-6 ${r * 0.8}-${r} ${r * 0.8}s-${r}-4-${r}-${r * 0.74}z`, "#c9772b"))
      + oval(x - 4, y - 5, 4.5, 2.6, "#eeb266") + oval(x + 5, y + 2, 2.6, 1.8, "#a65b18") + oval(x - 3, y + 5, 2, 1.4, "#a65b18")).join("") + lemon(94, 88, 0.85, -20),
  nabe: () => oval(60, 104, 40, 7, "#2b1a10", SHADOW) + shape("M8 58c-6 0-8 10 0 12h12V58zM112 58c6 0 8 10 0 12h-12V58z", "#5d3d2c") + oval(60, 56, 50, 23, "#e9d8bd") + oval(60, 57, 45, 19, "#f1c98c")
    + shape("M22 52c6-10 22-12 28-5 2 8-6 15-15 15-8 0-14-4-13-10z", "#cfe6a3") + shape("M28 54c5-4 12-6 18-5", "none", 'stroke="#f3fae0" stroke-width="3"') + cube(62, 48, 1.05) + cube(78, 55, 1)
    + solid("M36 66c0-7 8-10 13-10s13 3 13 10c-6 4-20 4-26 0z", "#8a5a3a") + line("M43 61l12 4M55 60l-11 6", "#e9d3b8", 2) + put(84, 66, [0, 72, 144, 216, 288].map((a) => turn(a, 0, 0, oval(0, -4.5, 3.6, 4, "#ff8b3d"))).join("") + oval(0, 0, 2.3, 2.3, "#ffc18f"))
    + line("M66 40l12-5M72 43l12-5", "#69b04e", 4) + solid("M10 58A50 23 0 0 0 110 58c0 26-18 44-50 44S10 84 10 58z", "#75503c") + line("M11 59A49.5 23 0 0 0 109 59", "#f3e6d2", 5) + steam(60, 28),
  meat: () => plate() + shape("M22 76c0-20 14-30 26-28 10 0 16 8 14 20z", "#d9efb1") + line("M27 72c2-10 8-17 16-19M34 72c2-9 8-15 16-17M42 71c2-7 6-12 12-13", "#a9d47a", 2.2) + tomato(28, 78, 7)
    + solid("M40 82c-3-12 8-20 20-18 10-6 26-2 27 8 9 2 10 14 0 17-14 6-42 6-47-7z", "#b4703f") + line("M44 80c5-8 14-10 22-6M58 88c4-9 14-12 24-7M56 70c7-4 18-4 24 2", "#e9bd93", 4) + line("M50 85c4-6 10-8 17-5M70 78c4-2 9-1 12 1", "#7d4520", 2.4) + leaf(86, 68, 0.6, 20),
  hamburg: () => plate() + broccoli(32, 66, 1.1) + turn(-20, 88, 74, `<rect x="78" y="69" width="20" height="9" rx="4.5" fill="#ff8f3f"/>`) + turn(-34, 84, 66, `<rect x="75" y="62" width="19" height="8" rx="4" fill="#f5792a"/>`)
    + solid("M30 82c-2-15 14-24 32-24s33 9 31 24c-6 11-57 11-63 0z", "#7c4727") + solid("M34 74c2-11 15-17 28-17s27 6 28 17c-3 5-7 1-10 6-3 6-8 0-12 1-5 1-6 7-11 5-4-2-5-6-10-5-6 1-12 0-13-7z", "#4d2513") + line("M46 65c6-3 14-4 21-3", "#b97a55", 3.2),
  omurice: () => plate() + solid("M16 80c6-22 24-34 45-34s39 12 43 34c-10 13-78 13-88 0z", "#ffc93c") + line("M30 66c10-9 20-12 32-12", "#ffeaa2", 4) + line("M38 74c5-9 9 5 14-3s9 5 14-3 9 4 15-3", "#dc3a28", 5.5) + leaf(86, 80, 0.7, 6) + tomato(28, 88, 5),
  egg: () => plate() + friedEgg(48, 72, 1.15) + friedEgg(76, 78, 1) + broccoli(88, 62, 0.8),
  salad: () => bowl("white", shape("M14 58c-6-14 8-20 14-17 0-12 14-16 21-9 7-10 21-8 23 1 11-5 21 3 19 12 9 0 17 8 13 15-10 8-80 10-90-2z", "#7dc24b") + shape("M24 56c2-12 14-14 20-7 6-10 18-8 20 1 8-6 20-2 22 7-12 8-50 8-62-1z", "#a6dc6c")
    + line("M34 54c3-4 6-6 9-7M58 53c2-4 5-6 8-7M80 55c2-4 4-6 7-7", "#d9f3b6", 2) + tomato(42, 42, 8) + tomato(74, 38, 7.5) + oval(60, 47, 9, 7, "#4f9d43") + oval(60, 47, 7, 5.3, "#dff2b8") + [[52, 34], [57, 31], [86, 48], [90, 53], [30, 50]].map(([x, y]) => oval(x, y, 2.8, 2.5, "#ffcf3a")).join("")),
  soup: () => bowl("red", oval(60, 60, 30, 9, "#dca968", 'opacity=".7"') + cube(46, 54, 0.95) + cube(66, 50, 1) + cube(80, 59, 0.85) + shape("M28 58c4-6 10-2 14-5 2 5-2 9-8 9-3 1-6-1-6-4zM54 66c4-5 9-1 14-4 1 5-3 8-8 8-3 0-6-1-6-4z", "#2f6b46") + negi([[56, 57], [73, 66], [38, 66], [88, 55]]) + steam(60, 30), { y: 58, ry: 20, soup: "#c68a47" }),
  stew: () => bowl("white", cube(40, 52, 1.25, POTATO) + cube(58, 48, 1.15, CARROT) + cube(76, 54, 1.25, POTATO) + cube(52, 64, 1.1, CARROT) + cube(68, 66, 1.05, POTATO) + solid("M80 64c2-5 12-6 15-1 0 5-15 7-15 1z", "#a5683d") + [[48, 44], [68, 58], [86, 50]].map(([x, y]) => turn(-24, x, y, `<rect x="${x - 6}" y="${y - 2}" width="12" height="4" rx="2" fill="#6bb24a"/>`)).join("") + steam(60, 28), { y: 58, ry: 21, soup: "#c98f53" }),
  mapo: () => bowl("white", oval(60, 60, 42, 16, "#d4452a") + [[42, 54], [58, 50], [75, 53], [50, 64], [67, 64], [84, 61]].map(([x, y]) => cube(x, y, 0.95, ["#fffaf0", "#f3dcc0", "#dfbf9d"])).join("") + negi([[50, 57], [66, 57], [76, 63], [58, 68]]) + line("M30 60c4 5 9 8 14 9", "#ff8f63", 2.6), { y: 58, ry: 21, soup: "#a92d18" }),
  gyoza: () => plate() + [[30, 70], [47, 65], [64, 65], [81, 70]].map(([x, y]) => turn((x - 56) * 0.5, x, y, solid(`M${x - 12} ${y + 14}c-6-20 6-32 13-31s16 14 11 31c-5 5-19 5-24 0z`, "#fbe9c6")
      + shape(`M${x - 12} ${y + 14}c-1-4-1-6-1-8 7 4 19 4 25 0 0 2 0 5-1 8-5 5-18 5-23 0z`, "#d18f3d") + line(`M${x - 5} ${y - 13}l-3 9M${x + 1} ${y - 16}v9M${x + 6} ${y - 12}l3 8`, "#d8bd8b", 1.9))).join("") + oval(94, 91, 9, 5, "#fff") + oval(94, 91, 6.5, 3.3, "#6b3a1c"),
  sushi: () => oval(60, 103, 46, 6, "#2b1a10", SHADOW) + solid("M10 82h100v9a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z", "#c99256") + shape("M10 82l10-12h80l10 12z", "#e3b67f") + shape("M20 94h10v8H20zM90 94h10v8H90z", "#a87440")
    + [[36, "#ff8d57", "#ffd2b5"], [84, "#dc3b40", "#ff8c86"]].map(([x, c, s]) => solid(`M${x - 19} 76c-1-9 5-14 19-14s20 5 19 14c-5 5-33 5-38 0z`, "#fffdf6") + solid(`M${x - 22} 66c1-14 12-19 24-18 12 0 20 6 21 17-4 7-9 2-22 3-12 1-20 4-23-2z`, c) + line(`M${x - 10} 53l-5 11M${x} 51l-4 12M${x + 10} 52l-3 11`, s, 2.3)).join(""),
  pizza: () => plate(84, 55, 25) + oval(60, 82, 47, 21, "#a9642a") + oval(60, 78, 47, 21, "#dd9c4d") + oval(60, 77.5, 40, 16.5, "#ffd05e") + oval(56, 75, 30, 11, "#ffe08a", 'opacity=".7"')
    + [[38, 74], [58, 68], [80, 74], [50, 86], [72, 86]].map(([x, y]) => oval(x, y, 7.5, 4.3, "#c93a26") + oval(x - 1.5, y - 1.2, 3, 1.3, "#ef7a5f")).join("") + leaf(62, 78, 0.65, -20) + leaf(42, 82, 0.55, 14) + line("M60 57v41M20 78h80", "#d38a3c", 1.3, 'opacity=".7"'),
  burger: () => plate(94, 46, 13) + solid("M22 86h76c0 9-6 12-14 12H36c-8 0-14-3-14-12z", "#dc9243") + solid("M20 78c0-4 3-6 7-6h66c4 0 7 2 7 6s-3 8-7 8H27c-4 0-7-4-7-8z", "#6f3d22") + shape("M22 71l18 0 9 10 9-10h40l-4 3H24z", "#ffc83a")
    + shape("M18 66c5-6 9 2 14-2s9 3 14 0 9 3 14 0 9 3 14 0 9 3 14-1 9-1 14 3c-2 6-8 3-13 6s-9-1-14 1-9-1-15 1-9-2-14 0-10 0-14-2-12 1-14-6z", "#84c44c") + solid("M20 62c0-20 18-32 40-32s40 12 40 32c0 3-2 4-5 4H25c-3 0-5-1-5-4z", "#e6a04c")
    + [[44, 44, -20], [60, 38, 0], [76, 44, 20], [52, 53, 10], [70, 54, -10], [35, 54, -30], [86, 55, 30]].map(([x, y, a]) => turn(a, x, y, oval(x, y, 2.6, 1.6, "#fff0c9"))).join(""),
  sandwich: () => plate(92, 50, 15) + [[8, 0], [34, 8]].map(([dx, dy]) => put(dx, dy, solid("M6 76 44 28l30 48z", "#f8e2b8") + shape("M6 76h68v5H6z", "#ef6b56") + shape("M4 81c6 5 10-1 16 2s10-2 16 1 10-2 16 1 10-2 18 1l6-4H4z", "#82c44b") + shape("M6 86h68v7H8z", "#fff3d6") + line("M8 75 44 29l28 46", "#d39a4d", 3))).join(""),
  okonomi: () => plate(86, 54, 20) + solid("M16 78c0-16 20-24 44-24s44 8 44 24c0 14-20 20-44 20S16 92 16 78z", "#c98a3e") + oval(60, 73, 42, 17, "#7a3a18") + line("M26 72l12-9 6 17 10-21 8 23 10-22 7 18 13-13", "#fff6dc", 2.8) + [[36, 76], [50, 68], [66, 78], [78, 67], [88, 74], [56, 82]].map(([x, y]) => oval(x, y, 2.2, 1.4, "#5aa14a")).join("") + line("M46 60c3-4 5 2 8-3M68 58c3-3 5 2 8-2", "#f0b58a", 2.4),
  pancake: () => plate(92, 50, 15) + [[84, 0], [73, 1], [62, 2]].map(([y, i]) => oval(60, y + 5, 36 - i, 12, "#c9812f") + oval(60, y, 36 - i, 12, "#f2bd68")).join("") + shape("M30 60c10-9 50-9 60 0 2 8-5 8-7 14-3 6-8 0-8-5-10 4-16 0-24 3-2 7-8 7-9 0-8 0-14-5-12-12z", "#b5641e", 'opacity=".85"') + shape("M50 52l18-3 4 10-18 4z", "#ffe27a") + shape("M54 63l18-4v4l-18 4z", "#eec244"),
  set: () => oval(60, 104, 52, 7, "#2b1a10", SHADOW) + solid("M11 52h98l9 42a5 5 0 0 1-5 6H7a5 5 0 0 1-5-6z", "#8f5831") + shape("M15 55h90l8 39H7z", "#b87a4b")
    + oval(60, 60, 31, 11, "#cfc3b2") + oval(60, 57, 31, 11, "url(#pic-plate)") + solid("M39 55c0-14 11-20 21-20s21 6 21 20c-6 6-36 6-42 0z", "#c1722f") + line("M48 46c5-5 12-6 18-5M55 53c4-3 9-3 13-1", "#efbf85", 3) + leaf(76, 56, 0.7, -34)
    + put(1, 40, bowl("blue", rice), 0.5) + put(59, 40, bowl("red", cube(46, 54, 1.4) + cube(72, 56, 1.3) + negi([[60, 62], [86, 62], [58, 48]]), { ry: 19, soup: "#c68a47" }), 0.5),
};

/* 料理名に入っている言葉から、絵を選ぶ（上から順に調べて、最初に当てはまったもの）。
   当てはまらないときは、定食のおぼん */
const DISH_WORDS = [
  [/お好み焼|おこのみ|たこ焼|タコ焼|もんじゃ|チヂミ/, "okonomi"],
  [/オムライス/, "omurice"],
  [/ピザ|ピッツァ|グラタン|ドリア|ラザニア/, "pizza"],
  [/バーガー|ホットドッグ/, "burger"],
  [/サンド/, "sandwich"],
  [/パンケーキ|ホットケーキ|フレンチトースト|ワッフル/, "pancake"],
  [/トースト|食パン|パン(?!プキン)|ベーグル|クロワッサン/, "toast"],
  [/焼き?そば|焼き?うどん/, "yakisoba"],
  [/ラーメン|らーめん|拉麺|担[々担]麺|ちゃんぽん|チャンポン|つけ麺|冷やし中華|冷麺/, "ramen"],
  [/うどん|そうめん|素麺|にゅうめん|フォー|ほうとう/, "udon"],
  [/そば|蕎麦/, "soba"],
  [/パスタ|スパゲ|ナポリタン|ペペロンチーノ|カルボナーラ|ミートソース|マカロニ/, "pasta"],
  [/寿司|すし|鮨|刺し?身|海鮮|手巻/, "sushi"],
  [/丼|どんぶり/, "donburi"],
  [/カレー|ハヤシ|ハッシュド/, "curry"],
  [/チャーハン|炒飯|焼き?飯|焼きめし|ピラフ|ガパオ|ビビンバ|パエリア|炊き込み/, "friedRice"],
  [/餃子|ぎょうざ|ギョーザ|ギョウザ|焼売|シュウマイ|しゅうまい|春巻|小籠包/, "gyoza"],
  [/唐揚|から揚|からあげ|カラアゲ|天ぷら|てんぷら|フライ(?!ドライス|パン)|コロッケ|カツ(?!オ)|とんかつ|竜田|ナゲット|南蛮/, "karaage"],
  [/ハンバーグ|ミートボール|ミートローフ/, "hamburg"],
  [/麻婆|マーボ|チリ/, "mapo"],
  [/シチュー|ポトフ|肉じゃが|煮物|煮込|筑前煮|角煮/, "stew"],
  [/回鍋|生姜焼|しょうが焼|ショウガ焼|焼き?肉|ステーキ|炒め|チンジャオ|青椒/, "meat"],
  [/鍋|おでん|しゃぶ|すき焼|チゲ|湯豆腐/, "nabe"],
  [/魚|鮭|サーモン|さば|サバ|鯖|さんま|サンマ|秋刀魚|ぶり|ブリ|鰤|アジ|鯵|タラ|鱈|ホッケ|ほっけ|イワシ|いわし|カレイ|鯛|うなぎ|西京/, "fish"],
  [/汁|スープ|ポタージュ|雑炊|粥|おかゆ/, "soup"],
  [/サラダ|野菜|キャベツ|トマト/, "salad"],
  [/おにぎり|おむすび|いなり/, "onigiri"],
  [/ヨーグルト|フルーツ|果物|りんご|リンゴ|バナナ|グラノーラ|シリアル|フレーク|スムージー/, "yogurt"],
  [/ご飯|ごはん|御飯|ライス|茶漬|納豆/, "rice"],
  [/卵|玉子|たまご|目玉焼|オムレツ|エッグ/, "egg"],
  [/肉|豚|牛|鶏|チキン|ポーク|ビーフ/, "meat"],
];
const dishArtName = (name) => (DISH_WORDS.find(([words]) => words.test(name)) || [, "set"])[1];

document.body.insertAdjacentHTML(
  "afterbegin",
  `<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs>${PICTURE_DEFS}</defs></svg>`,
);

/* 120×120 の絵を、画面に置けるSVGにする（飾りなので読み上げない） */
const picture = (body, className = "") => `<svg class="pic ${className}" viewBox="0 0 120 120" aria-hidden="true">${body}</svg>`;
const dishPicture = (name) => picture(DISH_ART[dishArtName(name)](name));

/* ---------- カプセル（食事ごとの色） ----------
   ・まだ決まっていない … 中に「？」
   ・固定中 ……………… 料理が透明なカプセルに入っている
   CSSで動かせるように、上半分（cap-top）と下半分（cap-bottom）を分けてある */
const CAPSULE_RIM = { b: "#fff0c4", l: "#d3f8e7", d: "#dcd8ff" };
const CAPSULE_INK = { b: "#9a5c00", l: "#14704a", d: "#4a3fc0" };
const questionMark = (color) => line("M50 41c0-7 4-11 10-11s10 4 10 10c0 7-9 7-9.5 14", color, 6) + oval(60.5, 61.5, 3.6, 3.6, color);

function capsulePicture(key, inside = questionMark(CAPSULE_INK[key]), className = "") {
  return picture(`
    ${oval(60, 110, 30, 5, "#2b1a10", SHADOW)}
    <g class="cap-body">
      <g class="cap-top">${shape("M16 66a44 44 0 0 1 88 0A44 11 0 0 1 16 66z", "#fff", 'opacity=".62"')}</g>
      <g class="cap-inside">${inside}</g>
      <g class="cap-top">${line("M18.5 62a41.5 41.5 0 0 1 83 0", "#fff", 5, 'opacity=".9"')}${line("M29 51a33 33 0 0 1 14-19", "#fff", 5.5)}${oval(50, 27.5, 2.8, 2.8, "#fff")}</g>
      <g class="cap-bottom">
        ${shape("M16 66A44 11 0 0 0 104 66A44 44 0 0 1 16 66z", `url(#cap-${key})`)}
        ${shape("M104 66A44 11 0 0 1 72 76.7c7 13 2 25-9 33.2A44 44 0 0 0 104 66z", "#000", 'opacity=".1"')}
        ${line("M17 66.5A43.5 11 0 0 0 103 66.5", CAPSULE_RIM[key], 6)}
      </g>
    </g>`, className);
}

/* 料理を透明なカプセルに入れた絵（固定中） */
function lockedPicture(key, name) {
  return picture(`
    ${oval(60, 114, 34, 5, "#2b1a10", SHADOW)}
    ${oval(60, 60, 53, 53, "#fff", 'opacity=".34"')}
    ${put(16, 14, DISH_ART[dishArtName(name)](name), 0.73)}
    ${shape("M12.5 83A47.5 12 0 0 0 107.5 83A53 53 0 0 1 12.5 83z", `url(#cap-${key})`)}
    ${line("M12.5 83A47.5 12 0 0 0 107.5 83", CAPSULE_RIM[key], 5)}
    ${line("M10 79A53 53 0 1 1 110 79", "#fff", 4, 'opacity=".92"')}
    ${line("M21 46a42 42 0 0 1 18-22", "#fff", 5.5)}${oval(47, 19.5, 2.8, 2.8, "#fff")}`);
}

/* 結果が出る瞬間：料理の上で、カプセルが上下に開く */
const openingPicture = (key, name) =>
  dishPicture(name).replace('class="pic ', 'class="pic is-dish ') + capsulePicture(key, "", "is-opening");

/* 空のカプセル（料理がまだないとき） */
const emptyCapsulePicture = (key) => picture(`
    ${oval(60, 112, 32, 5, "#2b1a10", SHADOW)}
    ${turn(24, 88, 60, shape("M42 48a34 34 0 0 1 68 0A34 8.5 0 0 1 42 48z", "#fff", 'opacity=".7"') + line("M44 45.5a32 32 0 0 1 64 0", "#fff", 4) + line("M53 37a25 25 0 0 1 10-13", "#fff", 4.5) + line("M42 48A34 8.5 0 0 0 110 48", CAPSULE_RIM[key], 4))}
    ${oval(52, 74, 40, 10, "#000", 'opacity=".22"')}
    ${shape("M12 74A40 10 0 0 0 92 74A40 38 0 0 1 12 74z", `url(#cap-${key})`)}
    ${line("M12.5 74.5A39.5 10 0 0 0 91.5 74.5", CAPSULE_RIM[key], 5)}`);

/* ---------- 朝・昼・夕 ---------- */
const cloud = (x, y, s, o) => put(x, y, `<path d="M-20 8c-8 0-9-11-1-12 1-9 13-12 18-5 6-5 15 0 14 7 8 1 7 10 0 10z" fill="#fff" opacity="${o}"/>`, s);
const star = (x, y, r, o = 1) => shape(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, "#fff4c7", `opacity="${o}"`);

/* 食事カードの背景（112×170）。朝は朝日、昼は青空、夕は月夜。下はテーブル */
const SCENES = {
  b: { sky: ["#ffe7ad", "#ffc583"], table: ["#ffa95c", "#ff9a48"],
    body: oval(56, 80, 60, 60, "#fff6d6", 'opacity=".45"') + oval(56, 80, 45, 45, "#fffbea", 'opacity=".75"') + cloud(20, 22, 0.62, 0.8) + cloud(98, 40, 0.5, 0.65) },
  l: { sky: ["#8fe0cf", "#d3f6e2"], table: ["#63cb9d", "#4dbb8b"],
    body: oval(56, 78, 52, 52, "#fff", 'opacity=".45"') + oval(94, 20, 10, 10, "#ffe27a") + oval(94, 20, 15, 15, "#ffe27a", 'opacity=".35"') + cloud(26, 26, 0.72, 0.95) + cloud(84, 46, 0.45, 0.8) },
  d: { sky: ["#3f3796", "#7468dc"], table: ["#352c85", "#2a226e"],
    body: oval(56, 80, 52, 52, "#a79ffc", 'opacity=".42"') + shape("M95 12a13 13 0 1 0 9 20 11 11 0 0 1-9-20z", "#ffe9a8") + star(18, 20, 4.5) + star(44, 11, 3, 0.8) + star(10, 52, 3, 0.7) + star(70, 26, 2.5, 0.8) + star(104, 58, 3.5, 0.8) },
};
function scenePicture(key) {
  const { sky, table, body } = SCENES[key];
  return `<svg class="scene" viewBox="0 0 112 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <linearGradient id="table-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${table[0]}"/><stop offset="1" stop-color="${table[1]}"/></linearGradient>
    </defs>
    <rect width="112" height="170" fill="url(#sky-${key})"/>${body}
    <path d="M-10 116Q56 104 122 116V180H-10z" fill="url(#table-${key})"/>
  </svg>`;
}

/* おまかせのカードの背景（224×110）。上の SCENES と同じ色と部品を、横長に並べ直したもの */
const WIDE_SCENES = {
  b: oval(112, 58, 64, 64, "#fff6d6", 'opacity=".45"') + oval(112, 58, 47, 47, "#fffbea", 'opacity=".75"') + cloud(34, 24, 0.7, 0.8) + cloud(192, 38, 0.55, 0.65),
  l: oval(112, 56, 56, 56, "#fff", 'opacity=".45"') + oval(194, 20, 10, 10, "#ffe27a") + oval(194, 20, 15, 15, "#ffe27a", 'opacity=".35"') + cloud(38, 26, 0.78, 0.95) + cloud(170, 50, 0.48, 0.8),
  d: oval(112, 58, 56, 56, "#a79ffc", 'opacity=".42"') + put(96, 2, shape("M95 12a13 13 0 1 0 9 20 11 11 0 0 1-9-20z", "#ffe9a8")) + star(22, 20, 4.5) + star(56, 12, 3, 0.8) + star(14, 54, 3, 0.7) + star(160, 26, 2.5, 0.8) + star(206, 58, 3.5, 0.8) + star(36, 40, 2.5, 0.7),
};
function wideScenePicture(key) {
  const { sky, table } = SCENES[key];
  return `<svg class="scene" viewBox="0 0 224 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="wide-sky-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <linearGradient id="wide-table-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${table[0]}"/><stop offset="1" stop-color="${table[1]}"/></linearGradient>
    </defs>
    <rect width="224" height="110" fill="url(#wide-sky-${key})"/>${WIDE_SCENES[key]}
    <path d="M-10 84Q112 72 234 84V120H-10z" fill="url(#wide-table-${key})"/>
  </svg>`;
}

/* 食事の印（タブ・追加先・編集シート）。朝日・昼の太陽・月 */
const MEAL_ART = {
  b: () => shape("M26 74a34 34 0 0 1 68 0z", "#ffb52e") + line("M60 16v10M22 32l7 7M98 32l-7 7M6 66h9M105 66h9", "#ffb52e", 7) + line("M10 86h100M30 102h60", "#f08a3c", 7),
  l: () => oval(60, 60, 25, 25, "#ffb52e") + line("M60 10v12M60 98v12M10 60h12M98 60h12M25 25l8 8M87 87l8 8M95 25l-8 8M33 87l-8 8", "#ffb52e", 7),
  d: () => shape("M68 14a46 46 0 1 0 38 70A40 40 0 0 1 68 14z", "#7f77f5") + shape("M94 22Q95 33 106 34Q95 35 94 46Q93 35 82 34Q93 33 94 22z", "#ffc93f"),
};
const mealPicture = (key) => picture(MEAL_ART[key](), "pic-meal");
