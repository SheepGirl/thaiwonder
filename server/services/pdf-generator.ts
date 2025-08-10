import puppeteer from "puppeteer";
import type { Order } from "@shared/schema";

class PDFGenerator {
  private async generateHTML(order: Order): Promise<string> {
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
                    <h1>極致旅行社</h1>
                    <p>Excellence Travel Agency</p>
                </div>
                <div class="license-info">
                    <p>交觀甲 12345 號</p>
                    <p>品保北 54321 號</p>
                </div>
            </div>
            
            <div class="title">
                <h2>旅遊確認單</h2>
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
            
            <div class="footer">
                <p>此確認單由系統自動產生，如有疑問請聯繫客服專線: (02) 1234-5678</p>
                <p>產生時間: ${new Date().toLocaleString('zh-TW')}</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  async generatePDF(order: Order): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
      const page = await browser.newPage();
      const html = await this.generateHTML(order);
      
      await page.setContent(html, { waitUntil: 'networkidle0' });
      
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

      return pdfBuffer;
    } finally {
      await browser.close();
    }
  }

  async generateJPG(order: Order): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
      const page = await browser.newPage();
      const html = await this.generateHTML(order);
      
      await page.setContent(html, { waitUntil: 'networkidle0' });
      await page.setViewport({ width: 800, height: 1200 });
      
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 90,
        fullPage: true
      });

      return screenshot;
    } finally {
      await browser.close();
    }
  }
}

export const pdfGenerator = new PDFGenerator();
