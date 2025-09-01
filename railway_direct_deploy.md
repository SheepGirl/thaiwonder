# 🚀 Railway直接部署方案（推薦）

## 為什麼選擇直接部署
- ⚡ 最快：15分鐘完成
- 🔒 最簡單：無需Git設定
- 💯 最可靠：避免GitHub同步問題

## 步驟1: 準備專案檔案

### 在Replit中：
1. 點擊左上角三點選單 (⋮)
2. 選擇 "Download as zip"
3. 下載並解壓縮到電腦

## 步驟2: 前往Railway

1. 開啟 https://railway.app/
2. 點擊 "Start a New Project"
3. 選擇 "Deploy from local folder"

## 步驟3: 上傳專案

1. 拖拽解壓後的資料夾到Railway
2. Railway會自動偵測Node.js專案
3. 點擊 "Deploy"

## 步驟4: 新增PostgreSQL

1. 在Railway專案中點擊 "New"
2. 選擇 "Database" → "PostgreSQL"
3. 等待資料庫啟動

## 步驟5: 設定環境變數

在Railway專案設定中新增：
```
NODE_ENV=production
GMAIL_USER=您的Gmail帳號
GMAIL_APP_PASSWORD=您的Gmail應用程式密碼
SESSION_SECRET=任意隨機字串
```

## 步驟6: 匯入資料庫

### 使用Railway CLI：
```bash
# 安裝Railway CLI
npm install -g @railway/cli

# 登入
railway login

# 連接到您的專案
railway link

# 匯入資料
railway run psql $DATABASE_URL < railway_migration_backup.sql
```

### 或使用網頁介面：
1. 在Railway資料庫設定中找到連線資訊
2. 使用任何PostgreSQL客戶端連接
3. 執行備份檔案中的SQL指令

## 預期結果

✅ **完全正常的功能**：
- 訂單建立和管理
- JPG/PDF下載（中文完美）
- 資料庫操作穩定
- 快速回應時間

## 立即開始

現在就可以：
1. 下載Replit專案
2. 前往Railway.app
3. 開始部署

需要我協助任何特定步驟嗎？