# Warm Cup (`warm-cup`) 專案規則

本專案為獨立純靜態 Web App，位於 `C:\projects\webApp\warm-cup`，遵循共用規範 `C:\projects\webApp\webapp-kit\AGENTS.md` 與 `docs/TASTE.md`。

## 專案定位與專屬規則
- 顯示名稱：`溫著一杯茶`（`zh-TW`）／ `Warm Cup`（`en`）；儲存庫與 Pages 路徑同名為 `warm-cup`。
- 首版採 `v001 · Beta`：`version.js` 維持嚴格格式 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`（純文字、不可點擊）。
- 核心互動：
  - 發送端選 4 款熱飲（焙茶、薑茶、熱可可、白開水）＋ ≤ 20 字短句，編進 URL hash `#d=<drink>&m=<note>`（零上傳、零後端）。
  - 接收端長按陶器杯 2.5 秒「雙手捧杯」→ 暖意光暈漸增＋極輕溫水共鳴音（嚴禁無聲音訊防休眠）→ 鬆手後木質杯墊浮出那行字與底部「這杯慢慢喝，不用回」。
- 安全底線：所有 URL hash 解碼文字一律走 `textContent`，禁止 `innerHTML`；`localStorage` 僅使用 `getItem` / `setItem` / `removeItem` 並包 `try/catch`，方便 `history.mjs` 隔離封存。
- 離線白名單：僅放行 `https://peterkuo.github.io/webApps/feedback/?...` 與 `https://peterkuo.github.io/webApps/` 兩個底部外部連結，其餘外部 `href`/`src` 嚴禁。
- 分享按鈕配置（R053）：本工具屬帶 URL hash 參數之互動傳遞型工具，分享按鈕位於主頁結果區。

## 常用指令
```sh
node tools/icons.mjs              # 產生 icons/app-{180,192,512}.png
node tools/offline.mjs            # 重建單檔 offline.html
node tools/prepare-preview.mjs    # 核對預覽版號並重建 offline.html
node tools/preview.mjs            # 本機預覽 http://127.0.0.1:4173
node --test tools/verify.mjs      # 執行單元與規範驗證
node tools/publish.mjs            # 發布並同步歷史版本（建議經由 webapp-kit/tools/publish-app.mjs）
```

## 接手閱讀順序
1. `AGENTS.md`
2. `docs/HANDOFF.md`
3. `docs/KNOWLEDGE.md`
