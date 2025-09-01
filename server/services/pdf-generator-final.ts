import puppeteer from 'puppeteer';
import { Order, SystemSettings } from '../../shared/schema.ts';

export class FinalPDFGenerator {
  private browser: puppeteer.Browser | null = null;

  async generateJPG(order: Order, settings?: SystemSettings): Promise<Buffer> {
    console.log('=== FINAL PDF Generator Starting ===');
    console.log('Order ID:', order.id);
    console.log('Environment:', {
      NODE_ENV: process.env.NODE_ENV,
      REPLIT_ENV: process.env.REPLIT_ENVIRONMENT,
      IS_REPLIT: !!process.env.REPLIT_CLUSTER
    });

    const browser = await this.getBrowser();
    let page: puppeteer.Page | null = null;

    try {
      page = await browser.newPage();
      
      // 設定超長時間限制以避免超時
      page.setDefaultTimeout(300000); // 5分鐘
      page.setDefaultNavigationTimeout(300000);

      // 設定視窗大小
      await page.setViewport({ 
        width: 800, 
        height: 1200,
        deviceScaleFactor: 1
      });

      // 生成最簡化的HTML
      const html = this.generateSimpleHTML(order);
      console.log('Setting HTML content...');
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 60000 
      });

      // 等待頁面完全載入
      console.log('Waiting for page load...');
      await page.waitForTimeout(5000);

      // 強制字體設定 - 使用最基本的字體
      await page.evaluate(() => {
        const style = document.createElement('style');
        style.textContent = `
          * {
            font-family: monospace !important;
            font-size: 14px !important;
            line-height: 1.5 !important;
          }
        `;
        document.head.appendChild(style);
      });

      console.log('Taking screenshot...');
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 90,
        fullPage: true,
        omitBackground: false
      });

      console.log('Screenshot successful, size:', screenshot.length);
      return screenshot;

    } catch (error) {
      console.error('JPG generation error:', error);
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

    console.log('Launching new browser...');
    
    // 檢測 Chrome 路徑 (復用現有邏輯)
    const browserPaths = [
      '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium-browser',
      '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
    ];

    let browserPath = '';
    for (const path of browserPaths) {
      try {
        const fs = await import('fs');
        if (fs.existsSync(path)) {
          browserPath = path;
          console.log('Found browser at:', path);
          break;
        }
      } catch (error) {
        console.log('Browser path check failed:', path);
      }
    }
    
    // 極簡化的瀏覽器配置
    const args = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--no-first-run',
      '--disable-extensions',
      '--disable-plugins',
      '--single-process'
    ];

    this.browser = await puppeteer.launch({
      headless: true,
      args,
      timeout: 60000,
      protocolTimeout: 300000, // 5分鐘協議超時
      defaultViewport: null,
      executablePath: browserPath || undefined
    });

    console.log('Browser launched successfully');
    return this.browser;
  }

  private generateSimpleHTML(order: Order): string {
    const formatCurrency = (amount: string | number) => {
      const num = typeof amount === 'string' ? parseFloat(amount) : amount;
      return `NT$ ${num.toLocaleString()}`;
    };

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>行程確認單</title>
        <style>
            body { 
                font-family: monospace; 
                font-size: 14px; 
                line-height: 1.5; 
                margin: 20px;
                color: #000;
                background: #fff;
            }
            .header { text-align: center; margin-bottom: 30px; }
            .title { font-size: 24px; font-weight: bold; margin: 20px 0; }
            .section { margin: 20px 0; }
            .row { margin: 10px 0; }
            .label { font-weight: bold; display: inline-block; width: 100px; }
            .total { font-size: 18px; font-weight: bold; text-align: right; margin-top: 20px; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>緣點旅行社股份有限公司</h1>
            <p>台北市中正區北平東路24號6樓之7</p>
            <p>電話: 02-12345678 | 信箱: info@thaiwonder.tw</p>
        </div>

        <div class="title">行程確認單</div>
        <div class="row">訂單編號: ${order.id}</div>

        <div class="section">
            <h3>客戶資訊</h3>
            <div class="row"><span class="label">姓名:</span> ${order.customerName}</div>
            <div class="row"><span class="label">電話:</span> ${order.customerPhone}</div>
            <div class="row"><span class="label">信箱:</span> ${order.customerEmail || '-'}</div>
            <div class="row"><span class="label">人數:</span> ${order.passengerCount}人</div>
        </div>

        <div class="section">
            <h3>行程資訊</h3>
            <div class="row"><span class="label">行程:</span> ${order.tripName}</div>
            <div class="row"><span class="label">代碼:</span> ${order.tripCode}</div>
            <div class="row"><span class="label">出發:</span> ${order.startDate}</div>
            <div class="row"><span class="label">回程:</span> ${order.endDate}</div>
        </div>

        <div class="section">
            <h3>費用明細</h3>
            <div class="row">人數: ${order.passengerCount}人</div>
            <div class="total">總金額 ${formatCurrency(order.sellingPrice)}</div>
        </div>

        <div class="section">
            <h3>注意事項</h3>
            <p>請攜帶有效護照及簽證，建議提前2小時抵達機場</p>
        </div>

        <div style="text-align: center; margin-top: 50px; font-size: 12px;">
            此確認單由系統自動產生，如有疑問請聯繫客服<br>
            產生時間: ${new Date().toLocaleString('zh-TW')}
        </div>
    </body>
    </html>`;
  }

  async generatePDF(order: Order, settings?: SystemSettings): Promise<Buffer> {
    const browser = await this.getBrowser();
    let page: puppeteer.Page | null = null;

    try {
      page = await browser.newPage();
      const html = this.generateSimpleHTML(order);
      
      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2000);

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