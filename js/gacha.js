/* =====================================================
   gacha.js ― ガチャ画面（抽選・食事カード・ガチャボタン・最近の献立・共有）
   ガチャは2種類ある（js/config.js の KIND_MEALS と KIND_OMAKASE）。画面の上のボタンで切り替える
   ・朝・昼・夕 … 食事ごとに、その食事の料理から1品ずつ決める
   ・おまかせ …… 朝食・昼食・夕食の料理をすべて候補にして、1品だけ決める
   2つの結果と「最近の献立」は、別々に持つ
   ===================================================== */

/* いま選んでいるガチャの種類が、おまかせか */
const isOmakase = () => store.kind === KIND_OMAKASE;

/* その食事の結果がもう出ているか */
const isDrawn = (key) => ui.result[key].n !== UNDRAWN;

/* ガチャボタンで抽選する食事（「食べる」で、固定していなくて、料理が1つ以上あるもの） */
const drawTargets = () => MEAL_KEYS.filter((k) => store.ON[k] && !ui.locked[k] && store.D[k].length);

/* 画面に出す結果。メモとレシピのURLは料理リストのいまの内容を使う（決まった後に付けても、すぐ反映される） */
const resultDish = (key) =>
  store.D[key].find((d) => d.n === ui.result[key].n) || ui.result[key];

/* おまかせの候補：朝食・昼食・夕食の料理をすべて並べたもの。どの食事の料理かを k に入れる。
   ・同じ名前の料理が2つの食事に入っていれば、2品として数える（その料理が当たりやすくなる）
   ・「食べる」スイッチは朝・昼・夕のガチャの設定なので、ここでは見ない */
const omakasePool = () => MEAL_KEYS.flatMap((k) => store.D[k].map((d) => ({ k, ...d })));

/* 画面に出すおまかせの結果。メモとレシピのURLは料理リストのいまの内容を使う */
const omakaseDish = () =>
  store.D[ui.omakase.k].find((d) => d.n === ui.omakase.n) || ui.omakase;

/* ---------- 抽選 ---------- */

/* 食事 key の料理から1件選ぶ。前回と同じ料理は避ける（候補が他に無ければ許可） */
function pickDish(key) {
  const dishes = store.D[key];
  const others = dishes.filter((d) => d.n !== store.last[key]);
  return randomItem(others.length ? others : dishes);
}

/* 端末の設定で「動きを減らす」を選んでいるか */
const prefersCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 抽選を実行する。
   onlyKey を渡すと、その食事だけ引き直す。
   渡さなければ「食べる」で固定していない食事をまとめて抽選する。 */
function drawGacha(onlyKey) {
  if (ui.busy) return;
  const targets = onlyKey ? [onlyKey] : drawTargets();
  if (!targets.length) return; // 理由はボタンの下の文字で伝えている

  // 結果はランダムで二度と同じにならないので、引き直す前の結果を取っておく（「元に戻す」用）
  const before = Object.fromEntries(targets.filter(isDrawn).map((k) => [k, ui.result[k]]));

  ui.busy = true;
  renderCta();
  if (prefersCalm()) return finishDraw(targets, before); // 演出を省いて、すぐ結果を出す

  // 抽選中の演出：カプセルが揺れている間、候補の名前を次々に見せる
  // （カードは最初に1回だけ描き、その後は名前だけを書きかえる。描き直すと揺れが途中で止まるため）
  ui.spinning = targets;
  renderMealCards();
  navigator.vibrate?.(12);
  let frame = 0;
  const step = () => {
    if (frame++ >= SPIN_FRAMES) return finishDraw(targets, before);
    for (const k of targets) {
      const name = document.querySelector(`.meal-card.meal-${k} .meal-name`);
      if (name) name.textContent = randomItem(store.D[k]).n;
    }
    setTimeout(step, SPIN_INTERVAL_MS);
  };
  step();
}

/* 抽選の確定：結果を決めて、保存・表示・演出を行う */
function finishDraw(targets, before) {
  for (const k of targets) {
    ui.result[k] = pickDish(k);
    store.last[k] = ui.result[k].n;
  }
  ui.previous = Object.keys(before).length ? before : null;
  ui.busy = false;
  ui.spinning = [];
  saveToday();

  ui.opening = targets; // この描画のときだけ、カプセルが開く演出
  renderGacha();
  ui.opening = [];

  announce(targets.map((k) => `${MEAL_LABEL[k]}は${ui.result[k].n}`).join("、") + "に決まりました");
  navigator.vibrate?.(targets.flatMap(() => [22, 118])); // 対応スマホなら、開くのに合わせて軽く振動
  launchConfetti(targets);
}

/* ---------- 抽選（おまかせ） ---------- */

/* おまかせの候補から1件選ぶ。前回と同じ名前の料理は避ける（候補が他に無ければ許可） */
function pickOmakase() {
  const pool = omakasePool();
  const others = pool.filter((d) => d.n !== store.last[OMAKASE]);
  return randomItem(others.length ? others : pool);
}

/* おまかせの抽選を実行する */
function drawOmakase() {
  if (ui.busy) return;
  const pool = omakasePool();
  if (!pool.length) return; // 理由はボタンの下の文字で伝えている

  const before = ui.omakase; // 引き直す前の結果（「元に戻す」用）
  ui.busy = true;
  renderCta();
  if (prefersCalm()) return finishOmakase(before); // 演出を省いて、すぐ結果を出す

  // 抽選中の演出：3つのカプセルが揺れている間、候補の名前を次々に見せる
  ui.spinning = [OMAKASE];
  renderMealCards();
  navigator.vibrate?.(12);
  let frame = 0;
  const step = () => {
    if (frame++ >= SPIN_FRAMES) return finishOmakase(before);
    const name = document.querySelector(".omakase-card .meal-name");
    if (name) name.textContent = randomItem(pool).n;
    setTimeout(step, SPIN_INTERVAL_MS);
  };
  step();
}

/* おまかせの抽選の確定：結果を決めて、保存・表示・演出を行う */
function finishOmakase(before) {
  const picked = pickOmakase();
  ui.busy = false;
  ui.spinning = [];
  if (!picked) return renderGacha(); // 抽選中に料理がすべて消されたとき

  ui.omakase = picked;
  store.last[OMAKASE] = picked.n;
  ui.previousO = before;
  saveToday();

  ui.opening = [OMAKASE]; // この描画のときだけ、カプセルが開く演出
  renderGacha();
  ui.opening = [];

  announce(`${OMAKASE_LABEL}は${picked.n}に決まりました`);
  navigator.vibrate?.([22, 118]);
  launchConfetti([OMAKASE]);
}

/* ---------- 元に戻す ---------- */

/* 「元に戻す」で戻せる食事（引き直した後に固定したものは、気に入った印なので戻さない） */
const undoableKeys = () => Object.keys(ui.previous || {}).filter((k) => store.ON[k] && !ui.locked[k]);

/* 引き直す前の結果に戻す（選んでいるガチャの種類の結果だけ） */
function undoDraw() {
  if (ui.busy) return;
  let message;
  if (isOmakase()) {
    if (!ui.previousO) return;
    ui.omakase = ui.previousO;
    store.last[OMAKASE] = ui.omakase.n;
    ui.previousO = null;
    message = `${OMAKASE_LABEL}は${ui.omakase.n}`;
  } else {
    const keys = undoableKeys();
    for (const k of keys) {
      ui.result[k] = ui.previous[k];
      store.last[k] = ui.result[k].n;
    }
    ui.previous = null;
    message = keys.map((k) => `${MEAL_LABEL[k]}は${ui.result[k].n}`).join("、");
  }
  saveToday();
  renderGacha();
  announce(message + "に戻しました");
  $("gachaTitle").focus({ preventScroll: true }); // 押したボタンが消えるので、見出しに移す
}

/* アプリに戻ってきたとき：日付が変わっていたら、新しい日の献立を決められる状態にする
   （昨日の献立は「最近の献立」に残っている） */
function refreshDay() {
  if (ui.busy || ui.day === dayString()) return;
  loadToday();
  renderGacha();
}

/* ---------- 表示 ---------- */

/* 食事カードの左の絵。いまの状態を、カプセルで表す */
function mealPictureHtml(key, dish) {
  const count = store.D[key].length;
  if (!store.ON[key]) return capsulePicture(key, "");
  if (!dish) return count ? capsulePicture(key) : emptyCapsulePicture(key);
  if (ui.opening.includes(key)) return openingPicture(key, dish.n);
  return ui.locked[key] ? lockedPicture(key, dish.n) : dishPicture(dish.n);
}

/* まだ決まっていないとき：選ばれる料理の絵を、4つまで並べる（同じ絵は1つにまとめる） */
function poolHtml(key) {
  const seen = new Set();
  const shown = store.D[key]
    .filter((d) => !seen.has(dishArtName(d.n)) && seen.add(dishArtName(d.n)))
    .slice(0, 4);
  const more = store.D[key].length - shown.length;
  return `
    <div class="meal-pool">
      <span class="sr-only">まだ決まっていません</span>
      ${shown.map((d) => dishPicture(d.n)).join("")}
      ${more ? `<span class="pool-more" aria-hidden="true">+${more}</span>` : ""}
    </div>`;
}

/* 食事カード1枚分のHTML */
function mealCardHtml(key) {
  const on = Boolean(store.ON[key]);
  const locked = Boolean(ui.locked[key]);
  const isSpinning = ui.spinning.includes(key);
  const isOpening = ui.opening.includes(key);
  const dish = on && isDrawn(key) && !isSpinning ? resultDish(key) : null; // 決まった料理（まだ・抽選中なら null）
  const count = store.D[key].length;

  // 状態に応じてクラスを付ける（見た目はCSS側で定義）
  const classes = ["meal-card", `meal-${key}`];
  if (!on) classes.push("is-off");
  if (dish && locked) classes.push("is-locked");
  if (dish?.m || dish?.u) classes.push("has-link");
  if (isSpinning) classes.push("is-spinning");
  if (isOpening) classes.push("is-popping");
  const order = Math.max(ui.spinning.indexOf(key), ui.opening.indexOf(key), 0); // 演出の順番（朝 → 昼 → 夕）

  // 食事名の横の小さな文字：何品から選ぶのか／お休みか
  const sub = !on ? "お休み" : count ? `${count}品から` : "料理なし";

  let body = "";
  if (isSpinning) {
    body = `<p class="meal-name" aria-hidden="true"></p><div class="meal-actions"></div>`;
  } else if (dish) {
    // 結果：料理名、メモ・レシピ、その下に固定／引き直し
    const redraw = locked || !count
      ? ""
      : `<button type="button" data-redraw="${key}" data-focus="redraw-${key}"
                 aria-label="${MEAL_LABEL[key]}だけ引き直す">${icon("redraw")}引き直す</button>`;
    body = `
      <p class="meal-name">${escapeHtml(dish.n)}</p>
      ${dishLinkHtml(dish, key)}
      <div class="meal-actions button-row">
        <button type="button" data-lock="${key}" data-focus="lock-${key}" aria-pressed="${locked}">
          ${icon(locked ? "lock" : "unlock")}${locked ? "固定中" : "固定する"}
        </button>
        ${redraw}
      </div>`;
  } else if (on && count) {
    body = poolHtml(key);
  } else if (on) {
    // 料理が1つもない：ここからすぐ追加できるようにする
    body = `
      <button type="button" class="meal-add" data-add="${key}" data-focus="add-${key}"
              aria-label="${MEAL_LABEL[key]}の料理を追加">${icon("plus", 20, 2.6)}料理を追加</button>`;
  }

  return `
    <section class="${classes.join(" ")}" style="--order: ${order}" aria-label="${MEAL_LABEL[key]}">
      <div class="meal-scene">${scenePicture(key)}<div class="meal-pic">${mealPictureHtml(key, dish)}</div></div>
      <div class="meal-main">
        <div class="meal-head">
          <div class="meal-title">
            <span class="meal-label">${MEAL_LABEL[key]}</span>
            <span class="meal-sub">${sub}</span>
          </div>
          <label class="meal-switch">
            食べる
            <input type="checkbox" role="switch" data-toggle="${key}" data-focus="toggle-${key}"
                   aria-label="${MEAL_LABEL[key]}を食べる" ${on ? "checked" : ""}>
            <span class="switch-track" aria-hidden="true"></span>
          </label>
        </div>
        ${body}
      </div>
    </section>`;
}

/* おまかせでまだ決まっていないとき：候補の料理の絵を、朝・昼・夕から順に1つずつ取って、7つまで並べる
   （同じ絵は1つにまとめる。絵の後ろの色は、その料理が入っている食事の色） */
function omakasePoolHtml() {
  const seen = new Set();
  const shown = [];
  const longest = Math.max(...MEAL_KEYS.map((k) => store.D[k].length));
  for (let i = 0; i < longest; i++) {
    for (const k of MEAL_KEYS) {
      const dish = store.D[k][i];
      if (!dish || shown.length >= 7 || seen.has(dishArtName(dish.n))) continue;
      seen.add(dishArtName(dish.n));
      shown.push(dishPicture(dish.n).replace('class="pic ', `class="pic meal-${k} `));
    }
  }
  const more = countDishes(store.D) - shown.length;
  return `
    <div class="meal-pool">
      <span class="sr-only">まだ決まっていません</span>
      ${shown.join("")}
      ${more ? `<span class="pool-more" aria-hidden="true">+${more}</span>` : ""}
    </div>`;
}

/* おまかせのカードのHTML。上に絵、下に文字。決まる前と後で高さが変わらないようにしてある */
function omakaseCardHtml() {
  const isSpinning = ui.spinning.includes(OMAKASE);
  const isOpening = ui.opening.includes(OMAKASE);
  const dish = ui.omakase && !isSpinning ? omakaseDish() : null; // 決まった料理（まだ・抽選中なら null）
  const key = dish ? ui.omakase.k : ""; // その料理が入っている食事
  const count = countDishes(store.D);

  const classes = ["meal-card", "omakase-card"];
  if (dish) classes.push(`meal-${key}`);
  if (isSpinning) classes.push("is-spinning");
  if (isOpening) classes.push("is-popping");

  // 上の絵：決まる前は朝・昼・夕の3つのカプセル、決まった後は、その料理と、料理が入っている食事の背景
  const scene = dish
    ? `${wideScenePicture(key)}<div class="meal-pic">${isOpening ? openingPicture(key, dish.n) : dishPicture(dish.n)}</div>`
    : MEAL_KEYS.map(
        (k, i) => `
          <div class="omakase-slot" style="--order: ${i}">
            ${scenePicture(k)}<div class="meal-pic">${store.D[k].length ? capsulePicture(k) : emptyCapsulePicture(k)}</div>
          </div>`,
      ).join("");

  let body;
  if (isSpinning) {
    body = `<p class="meal-name" aria-hidden="true"></p>`;
  } else if (dish) {
    // 結果：料理名、メモ・レシピ、その下に、どの食事のリストの料理か
    body = `
      <div class="omakase-result">
        <p class="meal-name">${escapeHtml(dish.n)}</p>
        ${dishLinkHtml(dish, OMAKASE)}
      </div>
      <p class="omakase-from">${mealPicture(key)}${MEAL_LABEL[key]}の料理リストから</p>`;
  } else if (count) {
    body = omakasePoolHtml();
  } else {
    // 料理が1つもない：ここからすぐ追加できるようにする
    body = `
      <button type="button" class="meal-add" data-add="${ui.mealTab}" data-focus="add-${OMAKASE}">
        ${icon("plus", 20, 2.6)}料理を追加
      </button>`;
  }

  const lists = MEAL_KEYS.map((k) => MEAL_LABEL[k]).join("・");
  return `
    <section class="${classes.join(" ")}" aria-label="${OMAKASE_LABEL}">
      <div class="meal-scene omakase-scene${dish ? "" : " is-waiting"}">${scene}</div>
      <div class="meal-main">
        <div class="meal-head">
          <div class="meal-title">
            <span class="meal-label">${OMAKASE_LABEL}</span>
            <span class="meal-sub">${count ? `${lists}の${count}品から` : "料理なし"}</span>
          </div>
        </div>
        <div class="omakase-body">${body}</div>
      </div>
    </section>`;
}

/* 食事カードを描画する（おまかせのときは、おまかせのカード1枚） */
function renderMealCards() {
  renderKeepingFocus($("mealCards"), isOmakase() ? omakaseCardHtml() : MEAL_KEYS.map(mealCardHtml).join(""));
}

/* ガチャの種類のボタン：選んでいる方に印を付ける */
function renderKinds() {
  for (const btn of $("gachaKinds").querySelectorAll("button")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.kind === store.kind));
  }
}

/* 見出し：今日の日付と、引き直した後だけ出す「元に戻す」 */
function renderHeader() {
  $("todayLabel").textContent = new Date().toLocaleDateString("ja-JP", {
    month: "long",
    day: "numeric",
    weekday: "short",
  });
  $("undoDraw").hidden = isOmakase() ? !ui.previousO : !undoableKeys().length;
}

/* ガチャボタンの下の説明文。押すと何が決まるのかを、いまの状態から作る
   例：「朝食・昼食・夕食をまとめて決める」「夕食を引き直す（昼は固定・朝はお休み）」 */
function ctaSubText(targets) {
  const onKeys = MEAL_KEYS.filter((k) => store.ON[k]);
  const offKeys = MEAL_KEYS.filter((k) => !store.ON[k]);
  const lockedKeys = onKeys.filter((k) => ui.locked[k]);
  const emptyKeys = onKeys.filter((k) => !ui.locked[k] && !store.D[k].length);

  // 回せないとき：理由だけでなく、どうすれば回せるかを伝える
  if (!targets.length) {
    if (!onKeys.length) return "「食べる」をオンにすると回せます";
    if (emptyKeys.length) return "料理を追加すると回せます";
    return "すべて固定中（固定を外すと回せます）";
  }

  const join = (keys, names) => keys.map((k) => names[k]).join("・");
  let verb = "を引き直す";
  if (targets.every((k) => !isDrawn(k))) {
    verb = targets.length === MEAL_KEYS.length ? "をまとめて決める" : "を決める";
  }
  const notes = [];
  if (lockedKeys.length) notes.push(join(lockedKeys, MEAL_SHORT) + "は固定");
  if (offKeys.length) notes.push(join(offKeys, MEAL_SHORT) + "はお休み");
  if (emptyKeys.length) notes.push(join(emptyKeys, MEAL_SHORT) + "は料理なし");
  return join(targets, MEAL_LABEL) + verb + (notes.length ? `<span>（${notes.join("・")}）</span>` : "");
}

/* おまかせのときの、ガチャボタンの下の説明文 */
function omakaseSubText() {
  if (!countDishes(store.D)) return "料理を追加すると回せます";
  return ui.omakase ? "1品を引き直す" : "全部の料理から1品を決める";
}

/* ガチャボタンと共有ボタンの表示を、いまの状態に合わせる */
function renderCta() {
  $("drawLabel").textContent = ui.busy ? "抽選中…" : "ガチャを回す";
  $("drawBtn").setAttribute("aria-busy", String(ui.busy));
  if (ui.busy) return; // 抽選中は、説明文と共有ボタンを動かさない

  if (isOmakase()) {
    $("drawSub").textContent = omakaseSubText();
    $("drawBtn").setAttribute("aria-disabled", String(!countDishes(store.D)));
    $("shareBtn").hidden = !ui.omakase; // 共有ボタンは、1品が決まったら出す
    return;
  }

  const targets = drawTargets();
  $("drawSub").innerHTML = ctaSubText(targets); // 決まった言葉だけを組み合わせた文なので、innerHTML でも安全
  $("drawBtn").setAttribute("aria-disabled", String(!targets.length));

  // 共有ボタンは、食べる食事がすべて決まったときだけ出す（料理が1つもない食事は待たない）
  const onKeys = MEAL_KEYS.filter((k) => store.ON[k]);
  $("shareBtn").hidden =
    !onKeys.some(isDrawn) || onKeys.some((k) => !isDrawn(k) && store.D[k].length);
}

/* 最近の献立（表）を描画する。選んでいるガチャの種類の履歴だけを出す。履歴がなければ表ごと隠す */
function renderHistory() {
  const dayLabel = (time) => {
    const date = new Date(time);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  if (isOmakase()) {
    $("historyCard").hidden = !store.histO.length;
    const rows = store.histO.map(
      (h) => `
        <tr>
          <th scope="row">${dayLabel(h.t)}</th>
          <td class="meal-${h.k}"><div class="history-one">${dishPicture(h.n)}<span>${escapeHtml(h.n)}</span></div></td>
        </tr>`,
    );
    $("historyTable").innerHTML = `
      <thead><tr><th scope="col">日付</th><th scope="col">${OMAKASE_LABEL}</th></tr></thead>
      <tbody>${rows.join("")}</tbody>`;
    return;
  }

  $("historyCard").hidden = !store.hist.length;
  if (!store.hist.length) return;

  const head = MEAL_KEYS.map((k) => `<th scope="col">${MEAL_LABEL[k]}</th>`).join("");
  const body = store.hist
    .map((h) => {
      const cells = MEAL_KEYS.map((k) =>
        h.r[k]
          ? `<td class="meal-${k}">${dishPicture(h.r[k])}${escapeHtml(h.r[k])}</td>`
          : `<td><span aria-hidden="true">—</span><span class="sr-only">なし</span></td>`,
      ).join("");
      return `<tr><th scope="row">${dayLabel(h.t)}</th>${cells}</tr>`;
    })
    .join("");
  $("historyTable").innerHTML = `
    <thead><tr><th scope="col">日付</th>${head}</tr></thead>
    <tbody>${body}</tbody>`;
}

/* ガチャ画面をまとめて描画する */
function renderGacha() {
  renderKinds();
  renderHeader();
  renderMealCards();
  renderCta();
  renderHistory();
}

/* 紙吹雪：開いたカプセルから、小さな紙が飛び散る（1枚ずつ要素を作り、落ち終わったら消す） */
const CONFETTI_COLORS = ["#ffb52e", "#ff6b5e", "#3ecf9a", "#5aa9ff", "#a78bfa"];

function launchConfetti(keys) {
  if (prefersCalm()) return;
  keys.forEach((key, order) => {
    const card = key === OMAKASE ? ".omakase-card" : `.meal-card.meal-${key}`;
    const box = document.querySelector(`${card} .meal-pic`).getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const angle = ((i + Math.random()) / 14) * 2 * Math.PI;
      const far = 46 + Math.random() * 60;
      const paper = document.createElement("i");
      paper.className = "confetti";
      paper.style.cssText = `
        left: ${box.left + box.width / 2}px; top: ${box.top + box.height / 2}px;
        background: ${CONFETTI_COLORS[i % CONFETTI_COLORS.length]};
        animation-delay: ${order * 0.14 + 0.1}s;
        --dx: ${Math.cos(angle) * far}px; --dy: ${Math.sin(angle) * far - 24}px; --turn: ${Math.random() * 720 - 360}deg`;
      document.body.append(paper);
      setTimeout(() => paper.remove(), 1700);
    }
  });
}

/* ---------- 操作 ---------- */

/* ガチャの種類を切り替える。選んだ種類は保存して、次に開いたときも同じ種類から始める */
$("gachaKinds").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn || ui.busy || btn.dataset.kind === store.kind) return; // 抽選中は切り替えない
  store.kind = btn.dataset.kind;
  saveStore();
  renderGacha();
};

/* カード内のボタン：固定／引き直す／メモ／料理を追加 */
$("mealCards").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn || ui.busy) return;
  if (btn.dataset.lock) {
    ui.locked[btn.dataset.lock] = !ui.locked[btn.dataset.lock];
    saveToday();
    renderGacha();
  }
  if (btn.dataset.redraw) drawGacha(btn.dataset.redraw);
  if (btn.dataset.memo === OMAKASE) openMemoSheet(ui.omakase.k, omakaseDish());
  else if (btn.dataset.memo) openMemoSheet(btn.dataset.memo, resultDish(btn.dataset.memo));
  if (btn.dataset.add) openAddSheet(btn.dataset.add);
};

/* 「食べる」スイッチ */
$("mealCards").onchange = (e) => {
  const key = e.target.dataset.toggle;
  if (!key) return;
  if (ui.busy) {
    e.target.checked = !e.target.checked; // 抽選中は切り替えない
    return;
  }
  store.ON[key] = e.target.checked ? 1 : 0;
  saveToday();
  renderGacha();
};

/* ガチャを回すボタン・元に戻すボタン */
$("drawBtn").onclick = () => (isOmakase() ? drawOmakase() : drawGacha());
$("undoDraw").onclick = undoDraw;

/* 結果をテキストで共有する（共有メニューが無い環境ではクリップボードにコピー） */
$("shareBtn").onclick = async () => {
  const withUrl = (dish) => dish.n + (dish.u ? " " + dish.u : "");
  const title = isOmakase() ? `今日の${OMAKASE_LABEL}` : "今日の献立";
  const lines = isOmakase()
    ? [withUrl(omakaseDish())]
    : MEAL_KEYS.map((k) => `${MEAL_LABEL[k]}：${store.ON[k] && isDrawn(k) ? withUrl(resultDish(k)) : "なし"}`);
  const message = title + "\n" + lines.join("\n");

  try {
    if (navigator.share) {
      await navigator.share({ text: message });
    } else {
      await navigator.clipboard.writeText(message);
      showSnack(`${title}をコピーしました（LINEなどに貼り付けできます）`);
    }
  } catch (e) {
    if (e.name !== "AbortError") showSnack("共有できませんでした"); // 共有をやめたときは何も出さない
  }
};
