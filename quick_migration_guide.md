# 30分鐘快速遷移指南

## 🚀 Railway 快速部署（推薦）

### 步驟1: 準備Railway帳號
1. 前往 https://railway.app/
2. 使用GitHub帳號登入
3. 獲得$5免費額度

### 步驟2: 一鍵部署
```bash
# 安裝Railway CLI
npm install -g @railway/cli

# 登入
railway login

# 在專案目錄下執行
railway deploy
```

### 步驟3: 設定PostgreSQL
```bash
# 新增PostgreSQL服務
railway add postgresql

# 自動生成DATABASE_URL
```

### 步驟4: 設定環境變數
```bash
railway variables:set NODE_ENV=production
railway variables:set GMAIL_USER=your_email@gmail.com
railway variables:set GMAIL_APP_PASSWORD=your_app_password
```

## 🔄 資料遷移

### 導出現有資料
```bash
# 從Replit導出
pg_dump $DATABASE_URL > backup.sql
```

### 匯入到Railway
```bash
# 匯入到Railway PostgreSQL
railway run psql $DATABASE_URL < backup.sql
```

## ⚡ Vercel + Neon 方案

### 步驟1: Neon資料庫
1. 前往 https://neon.tech/
2. 建立免費帳號（3GB免費）
3. 複製連線字串

### 步驟2: Vercel部署
```bash
# 安裝Vercel CLI
npm install -g vercel

# 部署
vercel

# 設定環境變數
vercel env add DATABASE_URL
```

## 🧪 測試環境

建議順序：
1. **Railway** - 5分鐘設定，最容易
2. **Render** - 10分鐘設定，最穩定
3. **Vercel** - 15分鐘設定，最快速

## 💡 保留Replit方案

如果您想繼續使用Replit，我們可以：
1. 建立獨立的資料庫（外部Neon）
2. 使用外部檔案儲存
3. 優化部署配置

您希望我立即幫您設定哪個平台？我可以引導您完成整個過程。