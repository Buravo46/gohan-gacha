/* =====================================================
   dishes.js ― 料理リスト画面と、追加・編集・メモのシート
   ===================================================== */

/* 料理を変えたときに、関係する画面をまとめて描き直す
   （料理リスト・ガチャ画面の「○品から」・設定画面の「○品をファイルに保存」） */
function refreshDishViews() {
  renderDishList();
  renderGacha();
  renderExportSummary();
}

/* ---------- 表示 ---------- */

/* 料理リストの1行分のHTML。行全体を押すと編集シートが開く */
function dishRowHtml(dish, index) {
  const name = escapeHtml(dish.n);
  return `
    <li class="dish-row">
      <button type="button" class="dish-edit" data-edit="${index}" aria-label="「${name}」を編集"></button>
      ${dishPicture(dish.n)}
      <span class="dish-name">${name}</span>
      ${dishLinkHtml(dish, index)}
      <span class="dish-chevron">${icon("chevron", 20, 2)}</span>
    </li>`;
}

/* 料理が1つもないときの表示 */
function emptyStateHtml(key) {
  return `
    <div class="card empty-state">
      ${emptyCapsulePicture(key)}
      <h2>${MEAL_LABEL[key]}の料理がまだありません</h2>
      <p>ここに入れた料理から、ガチャが${MEAL_LABEL[key]}を選びます</p>
      <button type="button" class="btn btn--primary" data-add-first>${icon("plus", 20, 2.6)}最初の料理を追加</button>
    </div>`;
}

/* 料理リスト画面（合計・食事タブ・一覧）を描画する */
function renderDishList() {
  // 「（全14品）」は途中で折り返さない（数字だけの値なので innerHTML でも安全）
  $("dishTotal").innerHTML = `ガチャはこのリストから選びます<span class="nowrap">（全${countDishes(store.D)}品）</span>`;

  renderKeepingFocus(
    $("mealTabs"),
    MEAL_KEYS.map(
      (k) => `
        <button type="button" class="meal-${k}" data-meal="${k}" data-focus="tab-${k}" aria-pressed="${k === ui.mealTab}">
          ${mealPicture(k)}
          <span>${MEAL_LABEL[k]}</span>
          <span class="tab-count">${store.D[k].length}<span class="sr-only">品</span></span>
        </button>`,
    ).join(""),
  );

  const key = ui.mealTab;
  const dishes = store.D[key];
  $("dishList").innerHTML = dishes.length
    ? `<ul class="card dish-list meal-${key}" aria-label="${MEAL_LABEL[key]}の料理">${dishes.map(dishRowHtml).join("")}</ul>`
    : emptyStateHtml(key);

  $("fabLabel").textContent = `${MEAL_LABEL[key]}に追加`;
  updateFab();
}

/* 右下の「＋ ○○に追加」は、料理リスト画面で、料理が1つ以上あるときだけ出す
   （空のときは、真ん中の「最初の料理を追加」ボタンを使う） */
function updateFab() {
  $("fabRow").hidden = ui.tab !== "dishes" || !store.D[ui.mealTab].length;
}

/* ---------- 一覧の操作 ---------- */

/* 食事タブの切替 */
$("mealTabs").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  ui.mealTab = btn.dataset.meal;
  renderDishList();
};

/* 行を押す → 編集 ／「メモ」→ メモを見る ／「最初の料理を追加」→ 追加 */
$("dishList").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.edit !== undefined) openEditSheet(Number(btn.dataset.edit));
  if (btn.dataset.memo !== undefined) openMemoSheet(ui.mealTab, store.D[ui.mealTab][btn.dataset.memo]);
  if (btn.hasAttribute("data-add-first")) openAddSheet();
};

$("addFab").onclick = () => openAddSheet();

/* ---------- 入力の確認（追加・編集で共通） ---------- */

/* 入力された料理を確かめて { n, u, m } の形で返す（URLとメモは、空なら付けない）。直すところがあればエラーを出して null を返す。
   ignoreIndex は編集中の料理の番号（自分自身を「もうあります」と言わないように） */
function readDish(key, nameInput, memoInput, urlInput, ignoreIndex = -1) {
  const name = nameInput.value.trim().slice(0, MAX_NAME_LENGTH);
  const url = normalizeUrl(urlInput.value);
  const memo = tidyMemo(memoInput.value);

  let nameError = "";
  if (!name) nameError = "料理名を入力してください";
  else if (store.D[key].some((d, i) => i !== ignoreIndex && d.n === name)) {
    nameError = `「${name}」は${MEAL_LABEL[key]}にもうあります`;
  }
  const urlError = url === null ? "URLの形になっていません（例：https://example.com/curry）" : "";

  setFieldError(nameInput, nameError);
  setFieldError(urlInput, urlError);
  if (nameError || urlError) {
    (nameError ? nameInput : urlInput).focus();
    return null;
  }
  return { n: name, ...(url && { u: url }), ...(memo && { m: memo }) };
}

/* URLを入力し終わったら、整えた形にして見せる（https:// の付け忘れ・前後の余分な文字を直す） */
function tidyUrlInput(input) {
  const url = normalizeUrl(input.value);
  if (url) input.value = url;
}

/* ---------- 追加シート ----------
   1品ずつ「追加」していき、追加した料理はシートの下に並ぶ（× で取り消せる）。
   入力途中の文字は、シートを閉じても消えない */

function openAddSheet(meal = ui.mealTab) {
  ui.addMeal = meal;
  ui.mealTab = meal; // 後ろの一覧も同じ食事にする
  ui.addedNow = [];
  showAddField("addMemo", Boolean($("addMemo").value));
  showAddField("addUrl", Boolean($("addUrl").value));
  setFieldError($("addName"), "");
  setFieldError($("addUrl"), "");
  renderAddSheet();
  renderDishList();
  openSheet($("addSheet"));
  saveDraft();
}

/* 入力途中の文字を保存する。スマホは裏にあるアプリを予告なく終わらせることがあるので、
   1文字ごとに保存しておき、次に開いたときに続きから入力できるようにする */
function saveDraft() {
  const n = $("addName").value;
  const m = $("addMemo").value;
  const u = $("addUrl").value;
  const draft = n || m || u ? { k: ui.addMeal, n, m, u, open: $("addSheet").open } : undefined;
  if (JSON.stringify(draft) === JSON.stringify(store.draft)) return;
  store.draft = draft;
  saveStore();
}
$("addSheet").addEventListener("close", saveDraft);

/* メモ欄（addMemo）・URL欄（addUrl）を出す／しまう。出しているときは、料理名の改行キーを「次へ」にする */
function showAddField(id, show) {
  $(id + "Toggle").hidden = show;
  $(id + "Field").hidden = !show;
  $("addName").enterKeyHint = nextAddField() ? "next" : "done";
}

/* 料理名の次に入力する欄（出している方。どちらも出していなければ undefined） */
const nextAddField = () => ["addMemo", "addUrl"].filter((id) => !$(id + "Field").hidden).map($)[0];

/* 入力中の料理名に合う絵を見せる（まだ何も入力していなければ「？」のカプセル）。
   絵が変わらないときは描き直さない（1文字ごとに弾まないように） */
function showNamePicture(box, key, name) {
  const art = name.trim() ? dishArtName(name) + /卵|玉子|たまご|目玉|エッグ|納豆/.test(name) : "";
  const now = key + art;
  if (box.dataset.now === now) return;
  const isNew = Boolean(box.dataset.now);
  box.dataset.now = now;
  box.classList.remove("meal-b", "meal-l", "meal-d", "is-new-pic");
  box.innerHTML = art ? dishPicture(name) : capsulePicture(key);
  void box.offsetWidth; // 続けて変わったときも、動きを最初からやり直す
  box.classList.add(`meal-${key}`);
  if (isNew) box.classList.add("is-new-pic");
}

/* 追加先のボタンと、この画面で追加した料理の一覧を描画する */
function renderAddSheet() {
  renderKeepingFocus(
    $("addMealPicker"),
    MEAL_KEYS.map(
      (k) => `
        <button type="button" class="meal-${k}" data-meal="${k}" data-focus="pick-${k}" aria-pressed="${k === ui.addMeal}">
          ${mealPicture(k)}${MEAL_LABEL[k]}
        </button>`,
    ).join(""),
  );

  showNamePicture($("addPic"), ui.addMeal, $("addName").value);

  const added = ui.addedNow;
  $("addedBox").hidden = !added.length;
  $("addedTitle").textContent = `この画面で追加した料理（${added.length}品）`;
  $("addedList").innerHTML = added
    .map(
      (a, i) => `
        <li class="meal-${a.k}">
          ${dishPicture(a.n)}
          <span class="added-name">${escapeHtml(a.n)}</span>
          <span class="added-meal">${MEAL_LABEL[a.k]}</span>
          <button type="button" class="added-remove" data-remove="${i}"
                  aria-label="「${escapeHtml(a.n)}」の追加を取り消す">${icon("x")}</button>
        </li>`,
    )
    .reverse() // 新しく追加したものを上に出す
    .join("");
}

/* 追加先を選ぶ。後ろの一覧も同じ食事に切り替える */
$("addMealPicker").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  ui.addMeal = btn.dataset.meal;
  ui.mealTab = ui.addMeal;
  setFieldError($("addName"), "");
  renderAddSheet();
  renderDishList();
  saveDraft();
};

/* 入力欄を空にする */
function clearAddInputs() {
  $("addName").value = "";
  $("addMemo").value = "";
  $("addUrl").value = "";
  saveDraft();
}

/* 入力された料理を追加する。追加できたら true、エラーなら false */
function addDishFromInput() {
  const key = ui.addMeal;
  const dish = readDish(key, $("addName"), $("addMemo"), $("addUrl"));
  if (!dish) return false;

  store.D[key].push(dish);
  saveStore();
  ui.addedNow.push({ k: key, n: dish.n });
  clearAddInputs();
  renderAddSheet();
  refreshDishViews();
  announce(`「${dish.n}」を${MEAL_LABEL[key]}に追加しました`);
  return true;
}

/* 「追加」ボタン（またはキーボードの改行）：追加して、続けて入力できるようにする */
$("addForm").onsubmit = (e) => {
  e.preventDefault();
  if (addDishFromInput()) $("addName").focus();
};

/* メモ欄・URL欄を出しているときは、料理名の改行キーでその欄へ進む（書く前に追加されてしまわないように）。
   日本語の変換を確定する改行（isComposing・229）では進まない */
$("addName").onkeydown = (e) => {
  if (e.key !== "Enter" || e.isComposing || e.keyCode === 229 || !nextAddField()) return;
  e.preventDefault();
  nextAddField().focus();
};

/* 「完了」：入力途中の料理があれば追加してから閉じる。
   すでにリストにある料理で、メモもURLも書いていなければ、入力を消してそのまま閉じる（何も失われないので）。
   URLの形が違うなど、直せば追加できるときは閉じずにエラーを見せる */
$("addDone").onclick = () => {
  const name = $("addName").value.trim().slice(0, MAX_NAME_LENGTH);
  const onlyName = !$("addMemo").value.trim() && !$("addUrl").value.trim();
  if (onlyName && store.D[ui.addMeal].some((d) => d.n === name)) clearAddInputs();
  else if (name && !addDishFromInput()) return;
  closeSheet($("addSheet"));
};

/* 入力し直したら、エラーを消して、下書きを保存する */
for (const input of [$("addName"), $("addUrl")]) {
  input.oninput = () => {
    setFieldError(input, "");
    showNamePicture($("addPic"), ui.addMeal, $("addName").value);
    saveDraft();
  };
}
$("addMemo").oninput = saveDraft;
$("addUrl").onchange = () => {
  tidyUrlInput($("addUrl"));
  saveDraft();
};

/* 「＋ 個人メモを付ける」「＋ レシピのURLを付ける」→ その欄を出す */
for (const id of ["addMemo", "addUrl"]) {
  $(id + "Toggle").onclick = () => {
    showAddField(id, true);
    $(id).focus();
  };
}

/* 追加した料理の × ：追加を取り消す */
$("addedList").onclick = (e) => {
  const btn = e.target.closest("button[data-remove]");
  if (!btn) return;
  const index = Number(btn.dataset.remove);
  const item = ui.addedNow[index];
  const list = store.D[item.k];
  const at = list.findIndex((d) => d.n === item.n);
  if (at >= 0) list.splice(at, 1);
  ui.addedNow.splice(index, 1);
  saveStore();
  renderAddSheet();
  refreshDishViews();
  announce(`「${item.n}」の追加を取り消しました`);
  $("addTitle").focus({ preventScroll: true }); // 押したボタンが消えるので、見出しに移す
};

/* ---------- 編集シート ---------- */

/* 料理リストの index 番目の料理を編集する。
   typed を渡すと、書きかけの内容 { n, m, u } から続ける。
   fromMemo が true なら、保存・キャンセルの後にメモの画面へ戻る */
function openEditSheet(index, typed, fromMemo = false) {
  const key = ui.mealTab;
  const dish = store.D[key][index];
  ui.editing = { key, index, fromMemo };

  $("editHead").className = `sheet-head meal-${key}`;
  $("editMeal").textContent = MEAL_LABEL[key];
  $("editName").value = typed ? typed.n : dish.n;
  $("editMemo").value = (typed ? typed.m : dish.m) || "";
  $("editUrl").value = typed ? typed.u : dish.u || "";
  showNamePicture($("editIcon"), key, $("editName").value);
  setFieldError($("editName"), "");
  setFieldError($("editUrl"), "");
  updateEditUrlOpen();
  openSheet($("editSheet"));
}

/* 編集シートに、いま入力されている内容 */
const typedInEdit = () => ({ n: $("editName").value, m: $("editMemo").value, u: $("editUrl").value });

/* その内容が、元の料理から変わっているか */
function isEditChanged() {
  const dish = store.D[ui.editing.key][ui.editing.index];
  const typed = typedInEdit();
  return typed.n !== dish.n || typed.m !== (dish.m || "") || typed.u !== (dish.u || "");
}

/* 書きかけの内容 typed から、編集を続ける */
function resumeEdit({ key, index, typed, fromMemo }) {
  ui.mealTab = key;
  renderDishList();
  openEditSheet(index, typed, fromMemo);
}

/* URL欄が正しい形のときだけ、横に「開く」を出す */
function updateEditUrlOpen() {
  const url = $("editUrl").value.trim();
  const link = $("editUrlOpen");
  link.hidden = !isHttpUrl(url);
  if (!link.hidden) link.href = url;
}

$("editName").oninput = () => {
  setFieldError($("editName"), "");
  showNamePicture($("editIcon"), ui.editing.key, $("editName").value);
};
$("editUrl").oninput = () => {
  setFieldError($("editUrl"), "");
  updateEditUrlOpen();
};
$("editUrl").onchange = () => {
  tidyUrlInput($("editUrl"));
  updateEditUrlOpen();
};

/* 編集を終えて閉じる（保存・キャンセル・削除）。
   メモの画面から来ていたら、そこへ戻る（料理やメモを消したときは戻らない） */
function finishEdit(deleted) {
  const { key, index, fromMemo } = ui.editing;
  ui.editing = null;
  const dish = store.D[key][index];
  if (fromMemo && !deleted && dish.m) {
    $("editSheet").close(); // 続けて次のシートを開くので、履歴は openSheet がまとめて合わせる
    openMemoSheet(key, dish);
  } else {
    closeSheet($("editSheet"));
  }
}

/* 保存：入力を確かめてから更新する */
$("editForm").onsubmit = (e) => {
  e.preventDefault();
  const { key, index } = ui.editing;
  const old = store.D[key][index];
  const dish = readDish(key, $("editName"), $("editMemo"), $("editUrl"), index);
  if (!dish) return;

  store.D[key][index] = dish;
  // 今日の献立に出ている料理なら、そちらの名前も新しくする
  if (store.last[key] === old.n) store.last[key] = dish.n;
  for (const shown of [ui.result, ui.previous || {}]) {
    if (shown[key]?.n === old.n) shown[key] = dish;
  }
  // おまかせの結果も同じ
  if (store.last[OMAKASE] === old.n) store.last[OMAKASE] = dish.n;
  for (const name of ["omakase", "previousO"]) {
    if (ui[name]?.k === key && ui[name].n === old.n) ui[name] = { k: key, ...dish };
  }
  saveToday();
  finishEdit();
  refreshDishViews();
  announce(`「${dish.n}」を保存しました`);
};

$("editCancel").onclick = () => finishEdit();

/* 保存せずに閉じたとき（外側のタップ・下へのスワイプ・戻る操作）：
   書きかえた内容があれば捨てずに、お知らせから編集に戻れるようにする */
$("editSheet").addEventListener("close", () => {
  if (!ui.editing || $("editSheet").open) return; // 保存・キャンセル・削除で閉じたとき／もう次の料理を開いているとき
  const editing = { ...ui.editing, typed: typedInEdit() };
  const changed = isEditChanged();
  ui.editing = null;
  if (!changed) return;
  const { n } = store.D[editing.key][editing.index];
  showSnack(`「${n}」の変更は保存していません`, () => resumeEdit(editing), "編集に戻る");
});

/* 削除：確認は出さずにすぐ消し、お知らせの「元に戻す」で取り消せるようにする */
$("editDelete").onclick = () => {
  const { key, index } = ui.editing;
  const [removed] = store.D[key].splice(index, 1);
  saveStore();
  finishEdit(true);
  refreshDishViews();

  showSnack(`「${removed.n}」を削除しました`, () => {
    // 元の位置に戻す（消した後に同じ名前を入れ直していたら、重ねない）
    if (!store.D[key].some((d) => d.n === removed.n)) store.D[key].splice(index, 0, removed);
    ui.mealTab = key;
    saveStore();
    refreshDishViews();
    showSnack(`「${removed.n}」を戻しました`);
  });
};

/* ---------- メモの画面 ----------
   料理しながら見るので、文字を大きめにして、メモを1行ずつ区切って見せる。
   メモのほかにレシピのURLもあれば、下に「レシピを開く」を出す */

function openMemoSheet(key, dish) {
  ui.memo = { key, n: dish.n };
  $("memoHead").className = `sheet-head meal-${key}`;
  $("memoPic").innerHTML = dishPicture(dish.n);
  $("memoTitle").textContent = dish.n;
  $("memoEdit").hidden = memoDishIndex() < 0; // 今日の献立に残っているだけで、リストからは消した料理は編集できない

  // メモの空行は、行としては出さず、次の行との間を広くあける
  $("memoLines").innerHTML = dish.m
    .split("\n")
    .map((line, i, all) => {
      if (!line.trim()) return "";
      const gap = i > 0 && !all[i - 1].trim();
      return `<li${gap ? ' class="is-apart"' : ""}>${escapeHtml(line)}</li>`;
    })
    .join("");

  $("memoRecipe").hidden = !dish.u;
  if (dish.u) $("memoRecipe").href = dish.u;
  setFieldError($("memoRecipe"), "");
  $("memoSheet").scrollTop = 0;
  openSheet($("memoSheet"));
}

/* メモの画面で開いている料理が、料理リストの何番目か（なければ -1） */
const memoDishIndex = () => store.D[ui.memo.key].findIndex((d) => d.n === ui.memo.n);

/* 「編集」：編集シートに切り替える */
$("memoEdit").onclick = () => {
  const { key } = ui.memo;
  const index = memoDishIndex();
  $("memoSheet").close(); // 続けて次のシートを開くので、履歴は openSheet がまとめて合わせる
  resumeEdit({ key, index, fromMemo: true });
};

$("memoClose").onclick = () => closeSheet($("memoSheet"));
$("memoSheet").addEventListener("close", () => {
  if (!$("memoSheet").open) ui.memo = null; // すぐ開き直したときは、そのまま
});
