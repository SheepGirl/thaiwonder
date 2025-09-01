import puppeteer from 'puppeteer';
import { Order, SystemSettings } from '@shared/schema.ts';

export class SimplePDFGenerator {
  private async launchBrowser() {
    const isProduction = process.env.REPLIT_ENVIRONMENT === 'production';
    const isReplit = process.env.REPLIT || process.env.REPL_ID;
    
    console.log('Browser launch environment:', { 
      isProduction, 
      isReplit, 
      NODE_ENV: process.env.NODE_ENV,
      REPLIT_ENVIRONMENT: process.env.REPLIT_ENVIRONMENT 
    });

    const browserArgs = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-web-security',
      '--disable-gpu',
      '--no-first-run',
      '--disable-extensions',
      '--single-process',
      '--disable-features=VizDisplayCompositor',
      '--font-render-hinting=none',
      '--disable-font-subpixel-positioning'
    ];

    const browserPaths = [
      '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium-browser',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium-browser'
    ].filter(Boolean);

    for (const browserPath of browserPaths) {
      try {
        console.log(`Trying browser path: ${browserPath}`);
        const browser = await puppeteer.launch({
          headless: true,
          timeout: 30000,
          protocolTimeout: 120000,
          args: browserArgs,
          executablePath: browserPath
        });
        console.log(`Successfully launched browser with path: ${browserPath}`);
        return browser;
      } catch (error: any) {
        console.log(`Failed with path ${browserPath}:`, error?.message);
        continue;
      }
    }

    return await puppeteer.launch({
      headless: true,
      timeout: 30000,
      protocolTimeout: 120000,
      args: browserArgs
    });
  }

  private generateHTML(order: Order, settings?: SystemSettings): string {
    const formatCurrency = (amount: string | number) => {
      if (!amount) return 'NT$ 0';
      return new Intl.NumberFormat('zh-TW', {
        style: 'currency',
        currency: 'TWD',
        minimumFractionDigits: 0
      }).format(parseFloat(amount.toString()));
    };

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            @font-face {
                font-family: 'ChineseFont';
                src: local('Noto Sans CJK TC'),
                     local('Source Han Sans TC'),
                     local('Microsoft JhengHei'),
                     local('Microsoft YaHei'),
                     local('PingFang TC'),
                     local('SimHei'),
                     local('SimSun'),
                     local('DejaVu Sans'),
                     local('Arial Unicode MS');
                unicode-range: U+4E00-9FFF, U+3400-4DBF;
            }
            body { 
                font-family: 'DejaVu Sans', 'Liberation Sans', Arial, monospace; 
                font-size: 14px; 
                line-height: 1.6; 
                color: #333;
                -webkit-font-smoothing: none;
                -moz-osx-font-smoothing: auto;
                text-rendering: optimizeSpeed;
            }
            .header { text-align: center; margin-bottom: 30px; }
            .company-info { display: flex; justify-content: space-between; margin-bottom: 20px; }
            .order-title { text-align: center; font-size: 20px; font-weight: bold; margin: 20px 0; }
            .content { display: flex; justify-content: space-between; margin: 20px 0; }
            .section { flex: 1; margin-right: 20px; }
            .field { margin: 8px 0; }
            .label { display: inline-block; width: 80px; }
            .total { text-align: right; font-size: 18px; font-weight: bold; color: #2563eb; }
        </style>
    </head>
    <body>
        <div class="header">
            <div class="company-info">
                <div>緣點旅行社股份有限公司<br>台北市中正區北平東路24號6樓之7<br>電話: 02-12345678 | 信箱: info@thaiwonder.tw</div>
                <div>交觀甲841800<br>品保北2543</div>
            </div>
        </div>

        <div class="order-title">行程確認單<br>訂單編號：${order.id}</div>

        <div class="content">
            <div class="section">
                <h3>客戶資訊</h3>
                <div class="field"><span class="label">姓名:</span> ${order.customerName}</div>
                <div class="field"><span class="label">電話:</span> ${order.customerPhone}</div>
                <div class="field"><span class="label">信箱:</span> ${order.customerEmail}</div>
                <div class="field"><span class="label">人數:</span> ${order.passengerCount}人</div>
            </div>
            
            <div class="section">
                <h3>行程資訊</h3>
                <div class="field"><span class="label">行程:</span> ${order.tripName}</div>
                <div class="field"><span class="label">代碼:</span> ${order.tripCode}</div>
                <div class="field"><span class="label">出發:</span> ${order.startDate}</div>
                <div class="field"><span class="label">回程:</span> ${order.endDate}</div>
            </div>
        </div>

        <div style="margin: 30px 0;">
            <h3>費用明細</h3>
            <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span>行程費用 (每人)</span>
                <span>${formatCurrency(order.sellingPrice && order.passengerCount ? parseFloat(order.sellingPrice) / order.passengerCount : 0)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span>人數</span>
                <span>${order.passengerCount}人</span>
            </div>
            <hr>
            <div class="total">總金額 ${formatCurrency(order.sellingPrice)}</div>
        </div>

        <div style="margin: 30px 0;">
            <h3>取消條款</h3>
            <p>出發前7天內取消收取50%手續費，出發前3天內取消收取100%手續費</p>
        </div>

        <div style="margin: 30px 0;">
            <h3>注意事項</h3>
            <p>請攜帶有效護照及簽證，建議提前2小時抵達機場</p>
        </div>

        <div style="text-align: center; margin-top: 50px; font-size: 12px; color: #666;">
            此確認單由系統自動產生，如有疑問請聯繫客服<br>
            產生時間: ${new Date().toLocaleString('zh-TW')}
        </div>
    </body>
    </html>`;
  }

  async generateJPG(order: Order, settings?: SystemSettings): Promise<Buffer> {
    const browser = await this.launchBrowser();
    
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1200, height: 1600 });
      
      const html = this.generateHTML(order, settings);
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 10000 
      });
      
      // 部署環境需要更長的字體載入時間
      const isProduction = process.env.REPLIT_ENVIRONMENT === 'production';
      const waitTime = isProduction ? 3000 : 1000;
      await new Promise(resolve => setTimeout(resolve, waitTime));
      
      // 部署環境字體強化 - 移除自定義字體，使用純文字
      await page.evaluate(() => {
        // 完全移除字體設定，讓瀏覽器使用最基本的渲染
        document.body.style.fontFamily = 'monospace';
        document.body.style.fontSize = '14px';
        document.body.style.lineHeight = '1.6';
        
        // 強制所有文字使用相同字體
        const allElements = document.querySelectorAll('*');
        allElements.forEach(el => {
          if (el instanceof HTMLElement) {
            el.style.fontFamily = 'monospace';
            el.style.fontWeight = 'normal';
          }
        });
      });
      
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 90,
        fullPage: true
      });
      
      return Buffer.from(screenshot);
    } finally {
      await browser.close();
    }
  }

  async generatePDF(order: Order, settings?: SystemSettings): Promise<Buffer> {
    const browser = await this.launchBrowser();
    
    try {
      const page = await browser.newPage();
      
      const html = this.generateHTML(order, settings);
      
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 10000 
      });
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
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
}