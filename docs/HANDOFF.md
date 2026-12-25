# 專案交接（HANDOFF）

## 目標與使用情境
- 獨立純靜態 Web App「溫著一杯茶」（`warm-cup` / Warm Cup），首版 `v001 · Beta`。
- 給加班晚歸伴侶或天冷父母的不肉麻台式關心：發送端選 4 款熱飲之一＋ ≤ 20 字叮嚀編進 URL hash；接收端長按陶器杯 2.5 秒雙手捧杯，杯身泛暖與極輕溫水共鳴音，鬆手後木質杯墊浮出那行字與底部「這杯慢慢喝，不用回」。
- 主要裝置：一般全裝置工具（行動裝置單手／雙手觸控優先，桌面滑鼠與鍵盤 `Space`/`Enter` 皆可用）。

## 已確認偏好、專案例外與原因
- 採 `v001 · Beta`（`version.js` 維持 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。
- R053 分享歸類：屬帶 URL hash 參數之傳遞／互動型工具，分享與複製按鈕置於主頁結果區。
- 離線單檔保留 `#feedback` 與 `#otherApps` 兩個外部連結，已在 `tools/history.mjs` 與 `tools/verify.mjs` 精確白名單放行。
- 捷徑評估：不需 Siri 捷徑或固定啟動參數，核心流程為即時組出一次性 URL hash 傳遞；「多份安裝」無分開記帳需求，故不額外增設。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：主介面、陶器杯 SVG、雙手捧杯 2.5 秒互動與 Web Audio 共鳴音。
- `locales.js`：完整 18 語系系統外殼＋`zh-TW` / `en` 及 16 語系產品短句。
- `version.js`：`const RELEASE = 'v001';`；`sw.js` 分離 `browser`（自動查版）與 `manual`（手動更新）快取。
- `localStorage` 僅存 `warm-cup.language` 與 `warm-cup.prefs`（`schemaVersion: 1`，預設開啟音效），全包 `try/catch`。
- 單檔離線版：`offline.html` 由 `tools/offline.mjs` 產生，保留完整功能、MIT 授權與底部連結白名單。

## 本次規範對齊與狀態
- 2026-12-25：依 `webapp-kit/AGENTS.md` 與 `docs/TASTE.md` 從零建立首版 `v001 · Beta`。
- 公開清單 `webApps`：待發布後以 `publish-app.mjs warm-cup --publish --auto-queue` 投遞箱同步。

## 預覽、測試、建置與發布指令
```sh
node tools/icons.mjs
node tools/offline.mjs
node tools/prepare-preview.mjs
node tools/preview.mjs
node --test tools/verify.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 狀態：建置驗收中（發布後補齊 commit、Pages 與正式網址）。
- 預期儲存庫：`https://github.com/peterkuo/warm-cup`（分支 `main`，Pages 來源 `main` / `/`）
- 預期正式網址：`https://peterkuo.github.io/warm-cup/`

## 已測項目與結果、實機待測項目
- 待補執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`stability-lint`、`stability-smoke`。
- 待實機確認：iPhone Safari 靜音開關下之音訊降級與長按 2.5 秒手感／觸覺回饋、Android Chrome 安裝圖示與震動回饋、LINE/Messages 貼上 URL hash 完整性。

## 已知限制與下一步
- URL hash 含文字內容，會存在於通訊軟體與瀏覽器歷史紀錄；不可用於密碼或敏感個資。
- 發布後請補驗正式站並視使用者意願安排 Beta 轉正前之 5 角色黑盒假人驗貨（Persona QA）。
