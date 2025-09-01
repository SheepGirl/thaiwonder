# 🚀 Railway部署指南

## 步驟1: Railway設定

### 建立Railway帳號
1. 前往 **https://railway.app/**
2. 點擊 "Start a New Project"
3. 選擇 "Deploy from GitHub repo"
4. 連結您的GitHub帳號

### 部署專案
1. 選擇此GitHub repository
2. Railway會自動偵測Node.js專案
3. 點擊 "Deploy"

## 步驟2: 設定PostgreSQL資料庫

### 新增資料庫服務
1. 在Railway專案中點擊 "New"
2. 選擇 "Database" → "PostgreSQL"
3. 等待資料庫初始化完成

### 連接資料庫
Railway會自動生成環境變數：
- `DATABASE_URL` - PostgreSQL連線字串
- `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`

## 步驟3: 設定環境變數

在Railway專案設定中新增：

```bash
NODE_ENV=production
GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=your_app_password
SESSION_SECRET=your_random_secret_string
```

## 步驟4: 部署配置

Railway會使用以下配置檔案：
- `railway.json` - 部署設定
- `Procfile` - 啟動指令
- `.railwayignore` - 忽略檔案

### 自動檢測的啟動指令
```bash
npm run build && npm start
```

## 步驟5: 資料庫遷移

### 方法1: 手動匯入
1. 從Replit導出資料：
```bash
pg_dump $DATABASE_URL > backup.sql
```

2. 匯入到Railway：
```bash
# 使用Railway CLI
railway login
railway run psql $DATABASE_URL < backup.sql
```

### 方法2: 使用Drizzle推送
```bash
# 在Railway環境中執行
railway run npm run db:push
```

## 步驟6: 測試部署

1. Railway會提供一個網址，格式類似：
   `https://your-app-name.railway.app`

2. 測試關鍵功能：
   - 訂單建立
   - 訂單修改
   - JPG/PDF下載
   - 中文字符顯示

## 步驟7: 自訂域名（選配）

1. 在Railway專案設定中
2. 點擊 "Settings" → "Domains"
3. 新增您的自訂域名
4. 設定DNS記錄

## 預期結果

✅ **完全解決的問題**：
- JPG下載中文亂碼
- 訂單修改失敗
- 部署環境不穩定

✅ **改善的功能**：
- 更快的回應速度
- 更穩定的部署
- 更好的錯誤處理

## 支援聯絡

如需協助：
1. Railway文檔：https://docs.railway.app/
2. 社群支援：https://discord.gg/railway
3. 或聯繫我繼續協助配置

## 成本估算

預估月費：
- 小型應用：$5-10美元
- 中型應用：$15-25美元
- 包含PostgreSQL資料庫

比Replit Pro更經濟且穩定。