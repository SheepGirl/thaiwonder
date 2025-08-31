import puppeteer from "puppeteer";
import type { Order, SystemSettings } from "@shared/schema";

class PDFGenerator {
  private async generateHTML(order: Order, settings?: SystemSettings, isQuote: boolean = false): Promise<string> {
    const formatDate = (dateStr: string) => {
      return new Date(dateStr).toLocaleDateString('zh-TW', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    };

    const formatCurrency = (amount: string) => {
      return new Intl.NumberFormat('zh-TW', {
        style: 'currency',
        currency: 'TWD',
        minimumFractionDigits: 0
      }).format(parseFloat(amount));
    };

    return `
    <!DOCTYPE html>
    <html lang="zh-TW">
    <head>
        <meta charset="UTF-8">
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>旅遊確認單 - ${order.id}</title>
        <meta name="format-detection" content="telephone=no">

        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            @font-face {
                font-family: 'ChineseFallback';
                src: local('Noto Sans CJK TC'),
                     local('Source Han Sans TC'),
                     local('Source Han Sans CN'),
                     local('DejaVu Sans'),
                     local('Liberation Sans'),
                     local('Arial Unicode MS'),
                     local('Microsoft YaHei'),
                     local('SimHei'),
                     local('SimSun');
                unicode-range: U+4E00-9FFF, U+3400-4DBF, U+20000-2A6DF, U+F900-FAFF, U+2F800-2FA1F;
            }
            
            body {
                font-family: 'ChineseFallback', monospace, serif !important;
                line-height: 1.6;
                color: #333;
                background: white;
                font-weight: normal;
                font-size: 14px;
                text-rendering: optimizeLegibility;
                -webkit-font-smoothing: subpixel-antialiased;
                -moz-osx-font-smoothing: auto;
            }
            
            * {
                font-family: 'ChineseFallback', monospace, serif !important;
                font-weight: normal !important;
                text-rendering: optimizeLegibility !important;
                -webkit-font-smoothing: subpixel-antialiased !important;
                -moz-osx-font-smoothing: auto !important;
            }
            
            .container {
                max-width: 800px;
                margin: 0 auto;
                padding: 40px;
            }
            
            .header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding-bottom: 20px;
                border-bottom: 3px solid #1976D2;
                margin-bottom: 30px;
            }
            
            .company-logo {
                max-height: 60px;
                max-width: 150px;
                object-fit: contain;
            }
            
            .company-info h1 {
                font-size: 28px;
                color: #1976D2;
                font-weight: 700;
                margin-bottom: 5px;
            }
            
            .company-info p {
                color: #666;
                font-size: 14px;
            }
            
            .license-info {
                text-align: right;
                font-size: 12px;
                color: #666;
            }
            
            .title {
                text-align: center;
                margin-bottom: 30px;
            }
            
            .title h2 {
                font-size: 32px;
                color: #333;
                font-weight: 700;
                margin-bottom: 10px;
            }
            
            .title p {
                font-size: 18px;
                color: #666;
                font-family: monospace;
            }
            
            .info-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 30px;
                margin-bottom: 30px;
            }
            
            .info-section h3 {
                font-size: 18px;
                color: #333;
                font-weight: 600;
                margin-bottom: 15px;
                padding-bottom: 5px;
                border-bottom: 1px solid #e0e0e0;
            }
            
            .info-row {
                display: flex;
                margin-bottom: 8px;
                font-size: 14px;
            }
            
            .info-row .label {
                font-weight: 500;
                min-width: 80px;
                color: #555;
            }
            
            .info-row .value {
                color: #333;
            }
            
            .price-section {
                margin-top: 30px;
                padding-top: 20px;
                border-top: 2px solid #e0e0e0;
            }
            
            .price-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 10px;
                font-size: 14px;
            }
            
            .price-row.total {
                font-size: 18px;
                font-weight: 600;
                color: #1976D2;
                padding-top: 10px;
                border-top: 1px solid #e0e0e0;
                margin-top: 10px;
            }
            
            .footer {
                margin-top: 40px;
                padding-top: 20px;
                border-top: 1px solid #e0e0e0;
                text-align: center;
                font-size: 12px;
                color: #666;
            }
            
            @media print {
                .container {
                    padding: 20px;
                }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="company-info">
                    <h1>${settings?.companyName || '極致旅行社'}</h1>
                    <p style="font-size: 12px; margin-top: 4px;">${settings?.companyAddress || '台北市信義區信義路五段7號'}</p>
                    <p style="font-size: 12px;">電話: ${settings?.companyPhone || '(02) 1234-5678'} | 信箱: ${settings?.companyEmail || 'info@excellence-travel.com'}</p>
                </div>
                <div class="license-info">
                    <p>${settings?.licenseNumber || '交觀甲 12345 號'}</p>
                    <p>${settings?.insuranceNumber || '品保北 54321 號'}</p>
                </div>
            </div>
            
            <div class="title">
                <h2>${isQuote ? '旅遊報價單' : '旅遊確認單'}</h2>
                <p>訂單編號：${order.id}</p>
            </div>
            
            <div class="info-grid">
                <div class="info-section">
                    <h3>客戶資訊</h3>
                    <div class="info-row">
                        <span class="label">姓名:</span>
                        <span class="value">${order.customerName}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">電話:</span>
                        <span class="value">${order.customerPhone}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">信箱:</span>
                        <span class="value">${order.customerEmail}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">人數:</span>
                        <span class="value">${order.passengerCount}人</span>
                    </div>
                </div>
                
                <div class="info-section">
                    <h3>行程資訊</h3>
                    <div class="info-row">
                        <span class="label">行程:</span>
                        <span class="value">${order.tripName}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">代碼:</span>
                        <span class="value">${order.tripCode}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">出發:</span>
                        <span class="value">${formatDate(order.startDate)}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">回程:</span>
                        <span class="value">${formatDate(order.endDate)}</span>
                    </div>
                </div>
            </div>
            
            <div class="price-section">
                <h3>費用明細</h3>
                <div class="price-row">
                    <span>行程費用 (每人)</span>
                    <span>${formatCurrency((parseFloat(order.sellingPrice) / order.passengerCount).toString())}</span>
                </div>
                <div class="price-row">
                    <span>人數</span>
                    <span>${order.passengerCount}人</span>
                </div>
                <div class="price-row total">
                    <span>總金額</span>
                    <span>${formatCurrency(order.sellingPrice)}</span>
                </div>
            </div>
            
            ${order.customerNotes ? `
            <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #e0e0e0;">
                <h4 style="font-weight: 600; margin-bottom: 10px; color: #333;">備註事項</h4>
                <p style="font-size: 14px; line-height: 1.6; color: #555; white-space: pre-wrap;">${order.customerNotes}</p>
            </div>
            ` : ''}
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
                <h4 style="font-weight: 600; margin-bottom: 10px; color: #333;">取消條款</h4>
                <p style="font-size: 12px; line-height: 1.5; color: #666;">${order.cancellationPolicy || '出發前7天內取消收取50%手續費，出發前3天內取消收取100%手續費'}</p>
            </div>
            
            <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
                <h4 style="font-weight: 600; margin-bottom: 10px; color: #333;">注意事項</h4>
                <p style="font-size: 12px; line-height: 1.5; color: #666; white-space: pre-wrap;">${order.importantNotes || '請攜帶有效護照及簽證，建議提前2小時抵達機場'}</p>
            </div>
            
            <div class="footer">
                <p>此${isQuote ? '報價單' : '確認單'}由系統自動產生，如有疑問請聯繫客服</p>
                <p>產生時間: ${new Date().toLocaleString('zh-TW')}</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  private async getOptimizedBrowser() {
    try {
      // 檢測運行環境
      const isProduction = process.env.NODE_ENV === 'production' || process.env.REPLIT_DEPLOYMENT === '1';
      const isReplit = process.env.REPLIT_CLUSTER || process.env.REPL_ID;
      
      console.log('Browser launch environment:', { isProduction, isReplit, NODE_ENV: process.env.NODE_ENV });
      
      // 增強的瀏覽器參數 (部署環境優化)
      const commonArgs = [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
        '--disable-gpu',
        '--disable-extensions',
        '--memory-pressure-off',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-ipc-flooding-protection',
        '--max_old_space_size=4096',
        '--font-render-hinting=none',
        '--disable-font-subpixel-positioning',
        '--lang=zh-TW',
        '--enable-font-antialiasing',
        '--force-device-scale-factor=1',
        '--disable-font-display-auto-fallback',
        '--font-cache-shared-handle',
        '--enable-low-end-device-mode',
        '--disable-features=VizDisplayCompositor',
        '--no-default-browser-check',
        // 部署環境專用參數 - 增強中文字體支援
        ...(isProduction ? [
          '--disable-software-rasterizer', 
          '--run-all-compositor-stages-before-draw', 
          '--disable-new-content-rendering-timeout',
          '--enable-precise-memory-info',
          '--disable-default-apps',
          '--disable-sync'
        ] : [])
      ];

      // 嘗試多種瀏覽器路徑 (增強部署環境支援)
      const browserPaths = [
        // Replit 環境中可能的 Chrome 路徑
        '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium-browser',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium-browser', 
        '/usr/bin/chromium',
        '/opt/google/chrome/google-chrome',
        '/usr/local/bin/chromium-browser',
        // Deployment 環境路徑
        process.env.CHROME_BIN,
        process.env.GOOGLE_CHROME_BIN,
        // 系統默認路徑
        'google-chrome-stable',
        'google-chrome', 
        'chromium-browser',
        'chromium'
      ].filter(Boolean); // 移除 undefined 值

      // 嘗試找到可用的瀏覽器
      for (const browserPath of browserPaths) {
        try {
          console.log(`Trying browser path: ${browserPath}`);
          
          const launchOptions: any = {
            headless: true,
            timeout: 30000,
            args: commonArgs
          };
          
          if (browserPath.startsWith('/')) {
            launchOptions.executablePath = browserPath;
          }
          
          launchOptions.protocolTimeout = 120000; // 增加協議超時到 120 秒
          const browser = await puppeteer.launch(launchOptions);
          
          console.log(`Successfully launched browser with path: ${browserPath || 'system default'}`);
          return browser;
        } catch (pathError: any) {
          console.log(`Failed with path ${browserPath}:`, pathError?.message || 'Unknown error');
          continue;
        }
      }
      
      // 最後嘗試：不指定路徑，讓 Puppeteer 自動尋找
      console.log('Trying Puppeteer auto-detection...');
      return await puppeteer.launch({
        headless: true,
        timeout: 30000,
        protocolTimeout: 120000, // 增加協議超時到 120 秒
        args: commonArgs
      });
      
    } catch (error: any) {
      console.error("All browser launch attempts failed:", error);
      throw new Error(`無法啟動瀏覽器：${error?.message || 'Unknown error'}。請確認 Chrome/Chromium 已正確安裝。`);
    }
  }

  async generatePDF(order: Order, settings?: SystemSettings): Promise<Buffer> {
    const browser = await this.getOptimizedBrowser();

    try {
      const page = await browser.newPage();
      
      // 設定中文字體作為默認字體
      await page.evaluateOnNewDocument(() => {
        const style = document.createElement('style');
        style.textContent = `
          * { 
            font-family: "DejaVu Sans", "Noto Sans CJK SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", "WenQuanYi Micro Hei", "Droid Sans Fallback", "SimSun", serif !important; 
            font-weight: normal !important;
          }
        `;
        document.head.appendChild(style);
      });
      
      const html = await this.generateHTML(order, settings, false);
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 10000 
      });
      
      // 跳過字體載入，直接生成 PDF
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm'
        },
        preferCSSPageSize: true
      });

      return Buffer.from(pdfBuffer);
    } finally {
      await browser.close();
    }
  }

  async generateJPG(order: Order, settings?: SystemSettings): Promise<Buffer> {
    console.log('Starting JPG generation for order:', order.id);
    const startTime = Date.now();
    
    const browser = await this.getOptimizedBrowser();
    console.log(`Browser launched in ${Date.now() - startTime}ms`);

    try {
      const page = await browser.newPage();
      console.log('New page created');
      
      // 設定頁面大小和超時
      await page.setViewport({ width: 1200, height: 1600, deviceScaleFactor: 2 });
      
      // 設定中文字體作為默認字體
      await page.evaluateOnNewDocument(() => {
        const style = document.createElement('style');
        style.textContent = `
          * { 
            font-family: "DejaVu Sans", "Noto Sans CJK SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", "WenQuanYi Micro Hei", "Droid Sans Fallback", "SimSun", serif !important; 
            font-weight: normal !important;
          }
        `;
        document.head.appendChild(style);
      });
      
      const html = await this.generateHTML(order, settings, true);
      console.log('HTML generated, setting content...');
      
      // 設定 UTF-8 編碼和繁體中文語言環境
      await page.setExtraHTTPHeaders({
        'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
        'Accept-Charset': 'UTF-8'
      });
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 8000 
      });
      console.log('Content set, applying Chinese fonts...');
      
      // 部署環境徹底修復 - 直接載入字體文件
      await page.evaluateOnNewDocument(() => {
        // 強制設定中文字體
        const fontCSS = `
          @font-face {
            font-family: 'ChineseFallback';
            src: local('Noto Sans CJK TC'),
                 local('Source Han Sans TC'),
                 local('Source Han Sans CN'),
                 local('DejaVu Sans'),
                 local('Liberation Sans'),
                 local('Arial Unicode MS'),
                 local('Microsoft YaHei'),
                 local('SimHei'),
                 local('SimSun');
            unicode-range: U+4E00-9FFF, U+3400-4DBF, U+20000-2A6DF, U+F900-FAFF, U+2F800-2FA1F;
          }
          * {
            font-family: 'ChineseFallback', monospace, serif !important;
            font-weight: normal !important;
            text-rendering: optimizeLegibility !important;
            -webkit-font-smoothing: subpixel-antialiased !important;
            -moz-osx-font-smoothing: auto !important;
          }
          body {
            font-family: 'ChineseFallback', monospace, serif !important;
            font-size: 14px !important;
            line-height: 1.6 !important;
          }
        `;
        
        const style = document.createElement('style');
        style.type = 'text/css';
        style.textContent = fontCSS;
        document.head.insertBefore(style, document.head.firstChild);
      });
      
      await page.addStyleTag({
        content: `
          @charset "UTF-8";
          * {
            font-family: 'ChineseFallback', monospace, serif !important;
            font-weight: normal !important;
            text-rendering: optimizeLegibility !important;
          }
          body {
            font-family: 'ChineseFallback', monospace, serif !important;
            font-size: 14px;
            line-height: 1.6;
          }
        `
      });
      // 額外等待讓字體完全載入
      await new Promise(resolve => setTimeout(resolve, 2000));
      console.log('Taking screenshot...');
      
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 85,
        fullPage: true
      });
      
      console.log(`JPG generation completed in ${Date.now() - startTime}ms, size: ${screenshot.length} bytes`);
      return Buffer.from(screenshot);
    } catch (error: any) {
      console.error('JPG generation error:', error);
      throw new Error(`JPG generation failed: ${error?.message || 'Unknown error'}`);
    } finally {
      await browser.close();
    }
  }

  async generateQuote(order: Order, settings?: SystemSettings): Promise<Buffer> {
    const browser = await this.getOptimizedBrowser();

    try {
      const page = await browser.newPage();
      
      // 設定中文字體作為默認字體
      await page.evaluateOnNewDocument(() => {
        const style = document.createElement('style');
        style.textContent = `
          * { 
            font-family: "DejaVu Sans", "Noto Sans CJK SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", "WenQuanYi Micro Hei", "Droid Sans Fallback", "SimSun", serif !important; 
            font-weight: normal !important;
          }
        `;
        document.head.appendChild(style);
      });
      
      const html = await this.generateHTML(order, settings, true);
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 8000 
      });
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm'
        },
        preferCSSPageSize: true
      });

      return Buffer.from(pdfBuffer);
    } finally {
      await browser.close();
    }
  }

  async generateSheetJPG(tableData: any[][]): Promise<Buffer> {
    const browser = await this.getOptimizedBrowser();

    try {
      const page = await browser.newPage();
      
      // 設定頁面編碼和字符集
      await page.setExtraHTTPHeaders({
        'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
        'Accept-Charset': 'UTF-8'
      });
      
      // 設定用戶代理確保中文支援
      await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36');
      
      // 設定合適的視窗大小和高DPI
      await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 2 });
      
      // 等待字體載入
      await page.evaluateOnNewDocument(() => {
        const link = document.createElement('link');
        link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700&display=block';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      });
      
      // 生成試算表 HTML
      const html = `
      <!DOCTYPE html>
      <html lang="zh-TW">
      <head>
          <meta charset="UTF-8">
          <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>試算表導出</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700&display=block" rel="stylesheet">
          <style>
              * {
                  margin: 0;
                  padding: 0;
                  box-sizing: border-box;
              }
              
              body {
                  font-family: 'Noto Sans TC', -apple-system, BlinkMacSystemFont, 'PingFang TC', 'Microsoft YaHei', sans-serif;
                  line-height: 1.6;
                  color: #333;
                  background: white;
                  padding: 20px;
                  -webkit-font-smoothing: antialiased;
                  -moz-osx-font-smoothing: grayscale;
              }
              
              .container {
                  max-width: 100%;
                  margin: 0 auto;
                  background: white;
                  border-radius: 8px;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                  padding: 24px;
              }
              
              .header {
                  text-align: center;
                  margin-bottom: 20px;
                  padding-bottom: 16px;
                  border-bottom: 2px solid #1976D2;
              }
              
              h1 {
                  font-size: 24px;
                  color: #1976D2;
                  font-weight: 600;
                  margin-bottom: 8px;
              }
              
              .subtitle {
                  color: #666;
                  font-size: 14px;
              }
              
              table {
                  width: 100%;
                  border-collapse: collapse;
                  margin: 20px 0;
                  background: white;
                  font-size: 12px;
              }
              
              th, td {
                  border: 1px solid #ddd;
                  padding: 8px 12px;
                  text-align: left;
                  vertical-align: top;
                  word-break: break-word;
                  hyphens: auto;
              }
              
              th {
                  background: #f8f9fa;
                  font-weight: 600;
                  color: #495057;
              }
              
              tr:nth-child(even) {
                  background: #f8f9fa;
              }
              
              .footer {
                  text-align: center;
                  margin-top: 20px;
                  padding-top: 16px;
                  border-top: 1px solid #eee;
                  font-size: 12px;
                  color: #666;
              }
          </style>
      </head>
      <body>
          <div class="container">
              <div class="header">
                  <h1>泰玩客 - 試算表導出</h1>
                  <div class="subtitle">生成時間：${new Date().toLocaleString('zh-TW')}</div>
              </div>
              
              <table>
                  ${tableData.map((row, rowIndex) => 
                      `<tr>
                          ${row.map((cell, cellIndex) => {
                              const tag = rowIndex === 0 ? 'th' : 'td';
                              const cellContent = String(cell || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                              return `<${tag}>${cellContent}</${tag}>`;
                          }).join('')}
                      </tr>`
                  ).join('')}
              </table>
              
              <div class="footer">
                  共 ${tableData.length} 行資料 · 緣點旅行社股份有限公司
              </div>
          </div>
      </body>
      </html>
      `;
      
      // 確保 HTML 內容以正確編碼載入
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 30000 
      });
      
      // 等待字體完全載入
      await page.evaluate(async () => {
        await document.fonts.ready;
        // 確保 Noto Sans TC 字體載入
        const fontFace = new FontFace('Noto Sans TC', 'url(https://fonts.gstatic.com/s/notosanstc/v26/-nFvOHM81r4j6k0gjAW3mujVU2B2G_Bx0gXeC5BNE.woff2)');
        document.fonts.add(fontFace);
        try {
          await fontFace.load();
          console.log('Sheet: Noto Sans TC font loaded');
        } catch (e) {
          console.log('Sheet: Font loading failed, using fallback');
        }
      });
      
      // 額外等待確保中文字體渲染完成
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 95,
        fullPage: true,
        optimizeForSpeed: false,
        encoding: 'binary'
      });

      return Buffer.from(screenshot);
    } catch (error: any) {
      console.error('Sheet JPG generation error:', error);
      throw new Error(`Sheet JPG generation failed: ${error?.message || 'Unknown error'}`);
    } finally {
      await browser.close();
    }
  }
}

export const pdfGenerator = new PDFGenerator();

