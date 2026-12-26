/* =====================================================
   csv.js ― CSVの書き出し・読み込み（バックアップ・引っ越し用）
   形式：1行目 "食事,料理名,URL,メモ"  2行目以降 "朝食,納豆ご飯,https://…,メモの文"
   （メモの列がない、以前のCSVも読み込める）
   ===================================================== */

/* ---------- 書き出し ---------- */

/* CSVの1つの値を安全な形にする（カンマ・改行・引用符を含むときは " で囲む） */
function csvQuote(value) {
  return /[",\n\r]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
}

/* ファイルとして保存する。
   Claude上の公開ページでは downloads 機能、通常のWebサイトでは通常のダウンロードを使う */
async function saveFile(filename, text) {
  const downloads = await (window.claude ? window.claude.use("downloads") : null);
  if (downloads) {
    await downloads.save({ filename, data: text });
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* 料理リストをCSVに書き出す。
   結果を { ok:true, filename } か { ok:false, message } で返す（message が空なら何も表示しない） */
async function exportCsv() {
  const rows = ["食事,料理名,URL,メモ"];
  for (const k of MEAL_KEYS) {
    for (const dish of store.D[k]) {
      rows.push([MEAL_LABEL[k], dish.n, dish.u || "", dish.m || ""].map(csvQuote).join(","));
    }
  }
  if (rows.length < 2) return { ok: false, message: "登録済みの料理がありません" };

  const filename = `kondate_${dayString()}.csv`;
  // 先頭の ﻿（BOM）を付けると、Excelで開いても文字化けしない
  const text = "﻿" + rows.join("\r\n");
  try {
    await saveFile(filename, text);
    return { ok: true, filename };
  } catch (e) {
    // 保存をやめた場合（declined）は何も出さない
    return { ok: false, message: e.code === "declined" ? "" : "書き出せませんでした" };
  }
}

/* 「CSVに書き出す」 */
$("exportBtn").onclick = async () => {
  const result = await exportCsv();
  if (result.ok) showSnack(`${result.filename} を書き出しました`);
  else if (result.message) showSnack(result.message);
};

/* 「CSVに書き出す」の下の説明（料理の数） */
function renderExportSummary() {
  $("exportSub").textContent = `料理リスト${countDishes(store.D)}品をファイルに保存`;
}

/* ---------- 読み込み ---------- */

/* CSVの文字列 → 2次元配列（引用符・改行入りの値にも対応） */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } // "" は " 1文字
        else inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++; // 改行コード CRLF
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/* ファイルの中身を文字列にする。まずUTF-8、失敗したらShift_JIS（Excelの古い形式） */
async function readCsvText(file) {
  const bytes = await file.arrayBuffer();
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (e) {
    text = new TextDecoder("shift_jis").decode(bytes);
  }
  return text.replace(/^﻿/, ""); // 先頭のBOMを取る
}

/* CSVの行を食事ごとの料理に分ける。形式が正しくない行は skipped に数える */
function rowsToDishes(rows) {
  const byMeal = emptyDishes();
  let skipped = 0;
  let total = 0;

  rows
    .filter((r) => r.some((cell) => cell.trim())) // 空行は無視
    .forEach((r, i) => {
      const mealLabel = (r[0] || "").trim();
      const name = (r[1] || "").trim().slice(0, MAX_NAME_LENGTH);
      const url = normalizeUrl(r[2] || ""); // 手で入力するときと同じく、https:// が無くても受け取る
      const memo = tidyMemo(r[3] || "");
      if (i === 0 && mealLabel === "食事") return; // ヘッダー行

      const key = MEAL_KEY_BY_LABEL[mealLabel];
      if (!key || !name || url === null) {
        skipped++;
        return;
      }
      byMeal[key].push({ n: name, ...(url && { u: url }), ...(memo && { m: memo }) });
      total++;
    });
  return { byMeal, skipped, total };
}

/* 読み込んだ料理を base に登録する。同じ名前は重複させず、URLやメモが未登録なら、それだけ補う。
   新しく増えた料理の数を返す */
function mergeDishes(base, byMeal) {
  let added = 0;
  for (const k of MEAL_KEYS) {
    for (const dish of byMeal[k]) {
      const existing = base[k].find((d) => d.n === dish.n);
      if (!existing) {
        base[k].push({ ...dish });
        added++;
      } else {
        if (!existing.u && dish.u) existing.u = dish.u;
        if (!existing.m && dish.m) existing.m = dish.m;
      }
    }
  }
  return added;
}

/* 読み込み待ちのファイルの中身（シートで「追加する／入れ替える」を選ぶまで取っておく） */
let pendingImport = null;

/* 「CSVから読み込む」→ 見えないファイル選択を開く */
$("importBtn").onclick = () => $("csvFile").click();

/* ファイルが選ばれたら中身を調べて、読み込み方を選ぶシートを出す */
$("csvFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // 同じファイルをもう一度選べるようにする
  if (!file) return;

  let parsed;
  try {
    parsed = rowsToDishes(parseCsv(await readCsvText(file)));
  } catch (err) {
    return showSnack("ファイルを読み込めませんでした");
  }
  if (!parsed.total) return showSnack("読み込める料理が見つかりませんでした");

  pendingImport = { ...parsed, fileName: file.name };
  openImportSheet();
};

/* 読み込み方を選ぶシート。どちらを選ぶと何品になるかを、先に計算して見せる */
function openImportSheet() {
  const { byMeal, skipped, total, fileName } = pendingImport;
  const now = countDishes(store.D);
  const addCount = mergeDishes(cloneDishes(store.D), byMeal); // 追加した場合に増える数（試しに計算）
  const replaceCount = mergeDishes(emptyDishes(), byMeal);    // 入れ替えた場合の数（ファイル内の重複は除く）
  const sameCount = total - addCount;

  $("csvFileName").textContent = fileName;
  $("csvFound").textContent = `${total}品が見つかりました`;
  $("csvChips").innerHTML = MEAL_KEYS.map(
    (k) => `<span class="chip meal-${k}">${MEAL_LABEL[k]} ${byMeal[k].length}</span>`,
  ).join("");

  $("csvSkipped").hidden = !skipped;
  $("csvSkipped").querySelector("span").textContent = `${skipped}行は形式が違うため読み込めません`;

  $("csvAddDesc").textContent =
    `今の${now}品は残り、合計${now + addCount}品に` +
    (sameCount ? `（同じ料理${sameCount}品は重ねません）` : "");
  $("csvReplaceDesc").textContent = `今の${now}品は消え、ファイルの${replaceCount}品だけになります`;

  document.querySelector('input[name="csvMode"][value="add"]').checked = true;
  updateImportButton();
  openSheet($("csvSheet"));
}

/* 選ばれている読み込み方 "add" | "replace" */
const importMode = () => document.querySelector('input[name="csvMode"]:checked').value;

/* 決定ボタンの文字と見た目を、選んだ読み込み方に合わせる（入れ替えは消える操作なので、目立たせず赤い枠にする） */
function updateImportButton() {
  const replace = importMode() === "replace";
  $("csvConfirm").textContent = replace ? "入れ替える" : "追加する";
  $("csvConfirm").className = "btn " + (replace ? "btn--danger" : "btn--primary");
}

$("csvSheet").onchange = (e) => {
  if (e.target.name === "csvMode") updateImportButton();
};
$("csvCancel").onclick = () => closeSheet($("csvSheet"));
$("csvSheet").addEventListener("close", () => (pendingImport = null));

/* 読み込みを取り消した後の料理リスト。読み込む前（before）に戻し、
   読み込んだ直後（after）から手で追加・変更した料理があれば、消さずに残す */
function listBeforeImport(before, after) {
  const restored = cloneDishes(before);
  for (const k of MEAL_KEYS) {
    const imported = after[k].map((d) => JSON.stringify(d));
    for (const dish of store.D[k]) {
      if (imported.includes(JSON.stringify(dish))) continue;
      const at = restored[k].findIndex((d) => d.n === dish.n);
      if (at >= 0) restored[k][at] = dish;
      else restored[k].push(dish);
    }
  }
  return restored;
}

/* 「追加する」「入れ替える」：読み込んで、お知らせの「元に戻す」で取り消せるようにする */
$("csvConfirm").onclick = () => {
  if (!pendingImport) return;
  const replace = importMode() === "replace";
  const before = cloneDishes(store.D);

  const base = replace ? emptyDishes() : store.D;
  const added = mergeDishes(base, pendingImport.byMeal);
  store.D = base;
  const after = cloneDishes(store.D);
  saveStore();
  closeSheet($("csvSheet"));
  refreshDishViews();

  const total = countDishes(store.D);
  let message = `${total}品に入れ替えました`;
  if (!replace) {
    const filled = JSON.stringify(before) !== JSON.stringify(after); // 料理は増えなくても、メモやURLが付いたか
    message = filled ? "今ある料理に、メモやURLを付けました" : "新しく増えた料理はありませんでした";
    if (added) message = `${added}品を追加しました（全${total}品）`;
  }

  showSnack(message, () => {
    store.D = listBeforeImport(before, after);
    saveStore();
    refreshDishViews();
    showSnack(`読み込む前に戻しました（全${countDishes(store.D)}品）`);
  });
};
