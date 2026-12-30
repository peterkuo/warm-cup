# 專案交接（HANDOFF）

## 目標與使用情境
- 獨立純靜態 Web App「溫著一杯茶」（`warm-cup` / Warm Cup），現行版本 `v002 · Beta`。
- 給加班晚歸伴侶或天冷父母的不肉麻台式關心：發送端選 4 款熱飲（焙茶、薑茶、熱可可、白開水）＋ ≤ 20 字叮嚀編進 URL hash；接收端長按陶器杯 2.5 秒雙手捧杯，杯身泛暖與極輕溫水共鳴音，鬆手後木質杯墊浮出那行字與底部「這杯慢慢喝，不用回」。
- 主要裝置：一般全裝置工具（行動裝置單手／雙手觸控優先，桌面滑鼠與鍵盤 `Space`/`Enter` 皆可用）。

## 已確認偏好、專案例外與原因
- 採 `v002 · Beta`（`version.js` 維持 `const RELEASE = 'v002';`，頁首顯示 `v002 · Beta by TaiOne`）。
- R053 分享歸類：屬帶 URL hash 參數之傳遞／互動型工具，分享與複製按鈕置於主頁結果區。
- 離線單檔保留 `#feedback` 與 `#otherApps` 兩個底部外部連結，已在 `tools/history.mjs` 與 `tools/verify.mjs` 精確白名單放行。
- 捷徑評估：不需 Siri 捷徑或固定啟動參數，核心流程為即時組出一次性 URL hash 傳遞；「多份安裝」無分開記帳需求，故不額外增設。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：主介面、陶器杯 SVG、雙手捧杯 2.5 秒互動與 Web Audio 共鳴音。
- `locales.js`：完整 18 語系系統外殼＋`zh-TW` / `en` 及 16 語系產品短句（全語系預設句皆 ≤ 20 Unicode 字元）。
- `version.js`：`const RELEASE = 'v002';`；`sw.js` 分離 `browser`（自動查版）與 `manual`（手動更新）快取。
- `localStorage` 僅存 `warm-cup.language` 與 `warm-cup.prefs`（`schemaVersion: 1`，預設開啟音效），全包 `try/catch`。
- `icons/app-{180,192,512}.png`：由 `tools/icons.mjs` 原創演算法產生（宣紙底、圓潤鐵點陶杯與胡桃木杯墊）。
- 單檔離線版：`offline.html` 由 `tools/offline.mjs` 產生，保留完整功能、MIT 授權與底部連結白名單。

## 本次規範對齊與同步狀態
- 2026-12-26（`v002 · Beta`）：依 `docs/REVIEW.md`（原評分 83）完成 Top 3 與關鍵 Bug 修繕：
  1. **真．雙手捧杯與互動邊界修復**：`app.js` 改用 `activePointers = new Set()` 追蹤多指觸控（僅 `size === 0` 才結束長按）、`isPreviewing` 新增 `← 回去改字`（`#backEditBtn`）無須苦等 2.5 秒且揭示後 `#sendAnotherBtn` 同步改文案、`hashchange` 無參數回退 `prepare`、`cupPad` `blur` 同步處理 `ready` 狀態、`noteInput` 補上 IME `compositionstart`/`compositionend`/`isComposing` 保護、`buildShareUrl` 濾除 `?lang`/`?fbclid` 查詢參數。
  2. **手機首屏保分享區＋隱藏亂碼網址欄**：收斂 `prepare` 模式 `--top-gap` 與縮略杯尺寸確保 `#shareResult` 留在手機首屏；`#shareUrl` 預設隱藏（僅複製失敗作為退路顯示）；18 語系 `linkReady` 改自然白話並補齊 `backToEdit`、`defaultNoteHint`（空白叮嚀時顯示將附預設句提示）；支援 `navigator.share` 時將 `#shareBtn` 升級為主焦點；Toast 升級 `popover="manual"` Top Layer（R098）。
  3. **視覺與長句細節**：補齊 `.cup-art stop` `stop-color` transition、統一白開水陶杯圖示、將 `.coaster-reveal` 改為正常文流微負上距避免 20 字換行遮擋杯底與壓迫 `#closingLine`。
  4. 重建單檔 `offline.html` 並擴充 `tools/verify.mjs` 回歸斷言。
- 2026-12-25：依 `webapp-kit/AGENTS.md` 與 `docs/TASTE.md` 從零建立首版 `v001 · Beta`。
- 公開目錄 `webApps`：已透過 `publish-app.mjs warm-cup --sync --queue` 投遞至 `directory_queue`，待 `webApps` 專屬窗口批次 `flush` 上架。
- 本機 Local 測試清單：`catalog.mjs --add warm-cup "溫著一杯茶"` 初次遇 `@catalog` 短鎖忙碌逾時，待 `@catalog` 閒置時補登刷新。

## 預覽、測試、建置與發布指令
```sh
node tools/icons.mjs
node tools/offline.mjs
node tools/prepare-preview.mjs
node tools/preview.mjs
node --test tools/verify.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/warm-cup`（公開，分支 `main`）
- 程式碼首版提交：`6a630c83909bf46bd1c0f8f12b63c120ca57b575`（`main` 與 `origin/main` 一致）
- GitHub Pages 來源：`main` / `/`（`https_enforced: true`）
- Pages API 部署：`8842515294`（`status: "built"`、`state: "success"`）
- 正式網址：`https://peterkuo.github.io/warm-cup/`

## 已測項目與結果、實機待測項目
- `v002`（2026-12-26）：
  - `node tools/offline.mjs`：重建 `offline.html` 成功。
  - `node --test tools/verify.mjs`：18/18 PASS（含多指 `Set`、IME `isComposing`、`buildShareUrl` 濾除 query、`.cup-art stop` 過渡、`popover="manual"` Top Layer Toast 與 18 語系完整驗證）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs warm-cup`：PASS（0 error, 0 warn）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs warm-cup`：PASS（5/5 gates）。
- `v001`（2026-12-25）基準驗證：
  - 無頭 Edge 端到端實測：`zh-TW` 發送 `#d=ginger&m=...` → 接收端未揭示 → 短按 600ms 退溫不揭示 → 長按 2.7s 達 `ready:暖了，鬆手吧` → 鬆手浮出 `路上慢點，杯子在桌上` 與 `這杯慢慢喝，不用回`；`de` / `ar` RTL / `zh-TW` 桌面與手機零水平溢位、主按鍵 ≥ 44×44px、`file:// offline.html` 正常解析 `#d=cocoa`、0 error；已完成手機與桌機截圖及 `icons/app-512.png` 目視複驗。
- 待實機與外網確認：
  1. 本機環境直連 `peterkuo.github.io:443` 逾時（同環境連 `webApps` 亦逾時），尚未於本機直接抓取線上 HTML／`version.js` 做逐位比對。
  2. iPhone Safari 靜音開關下之音訊降級、長按 2.5 秒手感與觸覺回饋；Android Chrome 安裝圖示與震動回饋；LINE / Messages 貼上 URL hash 完整性。

## 已知限制與下一步
- 本機 GitHub OAuth Token 僅具 `gist`、`read:org`、`repo` scope，缺少 `workflow` scope，故首版未推送 `.github/workflows/verify.yml`（可日後補授權再加回）。
- URL hash 含文字內容，會存在於通訊軟體與瀏覽器歷史紀錄；不可用於密碼或敏感個資。
- 建議 `webApps` 批次 `flush` 消化 `warm-cup` 投遞箱，並在 Beta 轉正前執行 5 角色黑盒假人驗貨（Persona QA）。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。

## v004 wave4 WARM-CUP-P2-001

只按預覽不寫入剪貼簿。 Chrome 本機模擬，未驗實機或獨立複驗。 證據見 _codex-review/lifecycle-20261229/phase6/wave4/T2/warm-cup.json。未提交或發布。

## v004 靜態覆核

單欄容器可縮排、縮減手機安全區外留白、語言選單移入說明頂端、目錄連結統一識別碼、離頁暫停音效或解除常亮。Chrome 桌機與手機模擬、網頁與離線回測，未用真實硬體。見 _codex-review/lifecycle-20261229/phase9/T2/warm-cup.json，待獨立複驗，未提交或發布。


## 本機封存相容補驗 v004（未提交、未發布）
只在檢查 v003 時辨認原目錄連結，封存內容保留舊標記。現版需唯一 moreApps。證據見工作區 _codex-review/lifecycle-20261229/phase9/cross-archive/warm-cup/evidence.json。

## v004 實景書桌背景與構圖鎖定升級（已通過評審團 2.1 `93 / 100`）
- 原封接入 `R230` 核准母版 `./real-backdrop.js`（`mode: 'dom', anchor: 'desk', domContactShadow: false`，背景設定面板錨定於說明 `<dialog>` 首屏頂端），`stageEl` 綁定共用錨點容器 `#cupAnchor`（一體包覆陶杯 `#cupPad` 與木墊浮字 `#coasterReveal`，並統一 `prepare` 與 `hold` 雙模式桌面落點），移動縮放時木墊浮字同步緊貼木墊且不影響 `<header>`、`#prepareView`、`#holdView` 與 `#toast`。
- `style.css` 新增 `html.rb-dom-active` 背景透明化、桌機右側懸浮／手機底部緊湊面板避讓（構圖時 `opacity: 0.16` 幽靈輪廓防遮擋）、熱茶蒸氣高對比柔影與明暗色調（`data-rb-tone="light"|"dark"`）高對比毛玻璃襯底，讓陶杯與熱氣直接靜置於實景書桌照片上。
- 完整保留 `tools/history.mjs` 既有 `v003` `legacyLink` 相容邏輯，精準補上 `indexedDB.open(` 封存前綴隔離驗證；`locales.js` 全 18 語系（對齊 `real-backdrop.js` 實際按鈕名稱）、`index.html` 預設英文與 `sw.js` 快取清單同步更新。
- 驗證與評審紀錄：`node --test tools/verify.mjs` **18/18 PASS**、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 PASS**、獨立唯讀評審團 2.1（`R227 r2`）總體質 **`93 / 100`**、實景環境融合 **`94 / 100`**（**0 P0 / 0 P1**）。
