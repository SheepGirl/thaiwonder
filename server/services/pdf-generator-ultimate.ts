import puppeteer from 'puppeteer';
import { Order, SystemSettings } from '../../shared/schema.ts';

export class UltimatePDFGenerator {
  private browser: puppeteer.Browser | null = null;

  async generateJPG(order: Order, settings?: SystemSettings): Promise<Buffer> {
    console.log('=== Ultimate PDF Generator Starting ===');
    console.log('Environment:', {
      NODE_ENV: process.env.NODE_ENV,
      REPLIT_ENV: process.env.REPLIT_ENVIRONMENT,
      IS_REPLIT: !!process.env.REPLIT_CLUSTER
    });

    const browser = await this.getBrowser();
    let page: puppeteer.Page | null = null;

    try {
      page = await browser.newPage();
      
      // 設定基本參數
      await page.setViewport({ width: 800, height: 1200, deviceScaleFactor: 2 });
      page.setDefaultTimeout(120000);
      page.setDefaultNavigationTimeout(120000);

      // 生成最簡化HTML - 避免任何字體問題
      const html = this.generateUltimateHTML(order);
      console.log('Setting HTML content...');
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 30000 
      });

      // 強制等待確保內容載入
      await new Promise(resolve => setTimeout(resolve, 3000));

      console.log('Taking screenshot...');
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 90,
        fullPage: true,
        omitBackground: false
      });

      console.log(`JPG generated: ${screenshot.length} bytes`);
      return screenshot;

    } catch (error) {
      console.error('JPG generation failed:', error);
      throw new Error(`JPG generation failed: ${error.message}`);
    } finally {
      if (page) {
        await page.close().catch(console.error);
      }
    }
  }

  private async getBrowser(): Promise<puppeteer.Browser> {
    if (this.browser && this.browser.connected) {
      return this.browser;
    }

    console.log('Launching browser...');
    
    // 檢測瀏覽器路徑
    const fs = await import('fs');
    const browserPaths = [
      '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium-browser',
      '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium'
    ];

    let executablePath = '';
    for (const path of browserPaths) {
      if (fs.existsSync(path)) {
        executablePath = path;
        console.log('Using browser:', path);
        break;
      }
    }

    const args = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--no-first-run',
      '--disable-extensions',
      '--disable-plugins',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--single-process'
    ];

    this.browser = await puppeteer.launch({
      headless: true,
      args,
      executablePath: executablePath || undefined,
      timeout: 60000,
      protocolTimeout: 120000
    });

    console.log('Browser launched successfully');
    return this.browser;
  }

  private generateUltimateHTML(order: Order): string {
    const formatCurrency = (amount: string | number) => {
      const num = typeof amount === 'string' ? parseFloat(amount) : amount;
      return `NT$ ${num.toLocaleString()}`;
    };

    // 最簡化HTML，避免任何編碼問題
    return `
    <!DOCTYPE html>
    <html lang="zh-TW">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>行程確認單</title>
        <style>
            @media print, screen {
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                    font-family: "Microsoft YaHei", "微軟正黑體", "Noto Sans TC", sans-serif;
                    font-size: 14px;
                    line-height: 1.6;
                }
                
                body {
                    background: white;
                    color: black;
                    padding: 30px;
                    width: 800px;
                    margin: 0 auto;
                }
                
                .header {
                    text-align: center;
                    border-bottom: 3px solid #2563eb;
                    padding-bottom: 20px;
                    margin-bottom: 30px;
                }
                
                .company-name {
                    font-size: 28px;
                    font-weight: bold;
                    color: #1e40af;
                    margin-bottom: 10px;
                }
                
                .company-info {
                    font-size: 12px;
                    color: #6b7280;
                    margin: 5px 0;
                }
                
                .title {
                    font-size: 24px;
                    font-weight: bold;
                    text-align: center;
                    margin: 30px 0;
                    color: #1e40af;
                }
                
                .order-id {
                    text-align: center;
                    font-size: 16px;
                    margin-bottom: 30px;
                    color: #374151;
                }
                
                .section {
                    margin: 25px 0;
                    border: 1px solid #e5e7eb;
                    border-radius: 8px;
                    padding: 20px;
                }
                
                .section-title {
                    font-size: 18px;
                    font-weight: bold;
                    color: #1e40af;
                    margin-bottom: 15px;
                    border-bottom: 2px solid #e5e7eb;
                    padding-bottom: 8px;
                }
                
                .info-row {
                    display: flex;
                    margin: 8px 0;
                    align-items: center;
                }
                
                .label {
                    font-weight: bold;
                    width: 120px;
                    color: #374151;
                }
                
                .value {
                    color: #111827;
                }
                
                .price-section {
                    background: #f3f4f6;
                    padding: 20px;
                    border-radius: 8px;
                    margin: 20px 0;
                }
                
                .total-price {
                    font-size: 24px;
                    font-weight: bold;
                    color: #dc2626;
                    text-align: right;
                    margin-top: 15px;
                }
                
                .notes {
                    background: #fef3c7;
                    padding: 15px;
                    border-radius: 8px;
                    margin: 20px 0;
                    border-left: 4px solid #f59e0b;
                }
                
                .footer {
                    text-align: center;
                    margin-top: 40px;
                    padding-top: 20px;
                    border-top: 2px solid #e5e7eb;
                    font-size: 12px;
                    color: #6b7280;
                }
            }
        </style>
    </head>
    <body>
        <div class="header">
            <div class="company-name">緣點旅行社股份有限公司</div>
            <div class="company-info">台北市中正區北平東路24號6樓之7</div>
            <div class="company-info">電話: 02-12345678 | 信箱: info@thaiwonder.tw</div>
            <div class="company-info">交觀甲8418 | 品保北2543</div>
        </div>

        <div class="title">行程確認單</div>
        <div class="order-id">訂單編號：${order.id}</div>

        <div class="section">
            <div class="section-title">客戶資訊</div>
            <div class="info-row">
                <div class="label">客戶姓名：</div>
                <div class="value">${order.customerName}</div>
            </div>
            <div class="info-row">
                <div class="label">聯絡電話：</div>
                <div class="value">${order.customerPhone}</div>
            </div>
            <div class="info-row">
                <div class="label">電子信箱：</div>
                <div class="value">${order.customerEmail || '未提供'}</div>
            </div>
            <div class="info-row">
                <div class="label">參團人數：</div>
                <div class="value">${order.passengerCount} 人</div>
            </div>
        </div>

        <div class="section">
            <div class="section-title">行程資訊</div>
            <div class="info-row">
                <div class="label">行程名稱：</div>
                <div class="value">${order.tripName}</div>
            </div>
            <div class="info-row">
                <div class="label">行程代碼：</div>
                <div class="value">${order.tripCode}</div>
            </div>
            <div class="info-row">
                <div class="label">出發日期：</div>
                <div class="value">${order.startDate}</div>
            </div>
            <div class="info-row">
                <div class="label">結束日期：</div>
                <div class="value">${order.endDate}</div>
            </div>
        </div>

        <div class="price-section">
            <div class="section-title">費用資訊</div>
            <div class="info-row">
                <div class="label">參團人數：</div>
                <div class="value">${order.passengerCount} 人</div>
            </div>
            <div class="total-price">總金額 ${formatCurrency(order.sellingPrice)}</div>
        </div>

        <div class="notes">
            <div class="section-title">重要提醒</div>
            <p>• 請攜帶有效護照及簽證文件</p>
            <p>• 建議提前2小時抵達機場辦理登機手續</p>
            <p>• 如有特殊需求請提前告知客服人員</p>
        </div>

        <div class="footer">
            <p>此確認單由系統自動產生，如有疑問請聯繫客服</p>
            <p>產生時間：${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}</p>
        </div>
    </body>
    </html>`;
  }

  async generatePDF(order: Order, settings?: SystemSettings): Promise<Buffer> {
    const browser = await this.getBrowser();
    let page: puppeteer.Page | null = null;

    try {
      page = await browser.newPage();
      const html = this.generateUltimateHTML(order);
      
      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      await new Promise(resolve => setTimeout(resolve, 2000));

      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' }
      });

      return pdf;
    } finally {
      if (page) {
        await page.close().catch(console.error);
      }
    }
  }

  async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close().catch(console.error);
      this.browser = null;
    }
  }
}