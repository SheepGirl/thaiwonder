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
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700&display=swap" rel="stylesheet">
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                font-family: 'Noto Sans TC', sans-serif;
                line-height: 1.6;
                color: #333;
                background: white;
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
                <p>訂單編號: ${order.id}</p>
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
      
      // 常用瀏覽器參數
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
        '--font-render-hinting=none',
        '--disable-font-subpixel-positioning'
      ];

      // 嘗試多種瀏覽器路徑
      const browserPaths = [
        // Replit 環境中可能的 Chrome 路徑
        '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium-browser',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium-browser',
        '/usr/bin/chromium',
        // 系統默認路徑
        'google-chrome-stable',
        'google-chrome',
        'chromium-browser',
        'chromium'
      ];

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
          
          const browser = await puppeteer.launch(launchOptions);
          
          console.log(`Successfully launched browser with path: ${browserPath}`);
          return browser;
        } catch (pathError) {
          console.log(`Failed with path ${browserPath}:`, pathError.message);
          continue;
        }
      }
      
      // 最後嘗試：不指定路徑，讓 Puppeteer 自動尋找
      console.log('Trying Puppeteer auto-detection...');
      return await puppeteer.launch({
        headless: true,
        timeout: 30000,
        args: commonArgs
      });
      
    } catch (error) {
      console.error("All browser launch attempts failed:", error);
      throw new Error(`無法啟動瀏覽器：${error.message}。請確認 Chrome/Chromium 已正確安裝。`);
    }
  }

  async generatePDF(order: Order, settings?: SystemSettings): Promise<Buffer> {
    const browser = await this.getOptimizedBrowser();

    try {
      const page = await browser.newPage();
      const html = await this.generateHTML(order, settings, false);
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 15000 
      });
      
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm'
        }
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
      
      // 等待字體完全載入
      await page.evaluateOnNewDocument(() => {
        // 強制載入 Noto Sans TC 字體
        const link = document.createElement('link');
        link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700&display=block';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      });
      
      const html = await this.generateHTML(order, settings, true);
      console.log('HTML generated, setting content...');
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 10000 
      });
      console.log('Content set, waiting for fonts...');
      
      // 等待字體完全載入和 DOM 完成
      await page.evaluate(async () => {
        await document.fonts.ready;
        // 確保 Noto Sans TC 字體載入
        const fontFace = new FontFace('Noto Sans TC', 'url(https://fonts.gstatic.com/s/notosanstc/v26/-nFvOHM81r4j6k0gjAW3mujVU2B2G_Bx0gXeC5BNE.woff2)');
        document.fonts.add(fontFace);
        try {
          await fontFace.load();
        } catch (e) {
          console.log('Font loading failed, continuing with system font');
        }
      });
      
      // 額外等待確保中文字體完全渲染
      await new Promise(resolve => setTimeout(resolve, 1500));
      console.log('Taking screenshot...');
      
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 85,
        fullPage: true,
        timeout: 15000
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
      const html = await this.generateHTML(order, settings, true);
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 15000 
      });
      
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm'
        }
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

  // Generate JPG for sheet tool
  async generateSheetJPG(tableData: string[][]): Promise<Buffer> {
    console.log(`Generating sheet JPG for table with ${tableData.length} rows`);
    
    const html = `
      <!DOCTYPE html>
      <html lang="zh-TW">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&display=swap');
          
          body { 
            font-family: 'Noto Sans TC', 'Microsoft JhengHei UI', 'Microsoft JhengHei', 'PingFang TC', 'Helvetica Neue', Arial, sans-serif; 
            margin: 20px; 
            background: white;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
          .header {
            display: flex;
            align-items: center;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 2px solid #3b82f6;
          }
          .logo {
            width: 48px;
            height: 48px;
            background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 24px;
            font-weight: bold;
            margin-right: 16px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            flex-shrink: 0;
          }
          .company-info h1 {
            margin: 0;
            font-size: 24px;
            color: #1f2937;
          }
          .company-info p {
            margin: 4px 0 0 0;
            color: #6b7280;
            font-size: 14px;
          }
          table { 
            border-collapse: collapse; 
            width: 100%; 
            margin-top: 20px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          }
          td, th { 
            border: 1px solid #d1d5db; 
            padding: 12px 8px; 
            text-align: left; 
            vertical-align: top;
          }
          th { 
            background-color: #f3f4f6; 
            font-weight: bold; 
            color: #374151;
          }
          tr:nth-child(even) { 
            background-color: #f9fafb; 
          }
          .footer {
            margin-top: 20px;
            text-align: center;
            color: #9ca3af;
            font-size: 12px;
            border-top: 1px solid #e5e7eb;
            padding-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">✈</div>
          <div class="company-info">
            <h1>泰玩客</h1>
            <p>專業旅遊服務 | 客製化行程規劃</p>
          </div>
        </div>
        
        <table>
          ${tableData.map((row: string[], index: number) => `
            <tr>
              ${row.map((cell: string) => `<${index === 0 ? 'th' : 'td'}>${cell || ''}</${index === 0 ? 'th' : 'td'}>`).join('')}
            </tr>
          `).join('')}
        </table>
        
        <div class="footer">
          導出時間：${new Date().toLocaleString('zh-TW')} | 泰玩客 試算表工具
        </div>
      </body>
      </html>
    `;

    const browser = await this.getOptimizedBrowser();

    try {
      const page = await browser.newPage();
      
      // Set viewport and encoding
      await page.setViewport({ 
        width: 1200, 
        height: 800,
        deviceScaleFactor: 2 
      });
      
      // Set user agent for better font rendering
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
      
      // Set content with UTF-8 encoding
      await page.setContent(html, { 
        waitUntil: 'networkidle0',
        timeout: 30000
      });
      
      // Wait for fonts to load
      await page.evaluate(() => document.fonts.ready);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Take screenshot
      const screenshot = await page.screenshot({ 
        type: 'jpeg', 
        quality: 95,
        fullPage: true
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