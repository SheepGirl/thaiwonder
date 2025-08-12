import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private transporter: any;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    // 檢查是否有 SendGrid API Key
    if (process.env.SENDGRID_API_KEY) {
      this.transporter = nodemailer.createTransport({
        service: 'SendGrid',
        auth: {
          user: 'apikey',
          pass: process.env.SENDGRID_API_KEY
        }
      });
      return;
    }

    // Gmail 免費服務 (需要應用程式密碼)
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_APP_PASSWORD
        }
      });
      return;
    }

    // Outlook/Hotmail 免費服務
    if (process.env.OUTLOOK_USER && process.env.OUTLOOK_PASSWORD) {
      this.transporter = nodemailer.createTransport({
        service: 'hotmail',
        auth: {
          user: process.env.OUTLOOK_USER,
          pass: process.env.OUTLOOK_PASSWORD
        }
      });
      return;
    }

    // 自定義 SMTP (適用於任何免費 SMTP 服務)
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        }
      });
      return;
    }

    console.warn('No email service configured. Please set up one of the following:');
    console.warn('1. SendGrid: SENDGRID_API_KEY');
    console.warn('2. Gmail: GMAIL_USER, GMAIL_APP_PASSWORD');
    console.warn('3. Outlook: OUTLOOK_USER, OUTLOOK_PASSWORD');
    console.warn('4. Custom SMTP: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_SECURE');
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.transporter) {
      console.error('Email service not configured');
      return false;
    }

    try {
      const mailOptions = {
        from: this.getFromAddress(),
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || options.html.replace(/<[^>]*>/g, '')
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`Email sent successfully to ${options.to}`);
      return true;
    } catch (error) {
      console.error('Email sending failed:', error);
      return false;
    }
  }

  private getFromAddress(): string {
    // 根據配置的服務返回適當的發送地址
    if (process.env.SENDGRID_FROM_EMAIL) {
      return process.env.SENDGRID_FROM_EMAIL;
    }
    if (process.env.GMAIL_USER) {
      return process.env.GMAIL_USER;
    }
    if (process.env.OUTLOOK_USER) {
      return process.env.OUTLOOK_USER;
    }
    if (process.env.SMTP_USER) {
      return process.env.SMTP_USER;
    }
    return 'noreply@thaiwonder.tw'; // 默認地址
  }

  generateVehicleReminderEmail(customerName: string, tripName: string, vehicleDate: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>用車提醒通知</title>
      </head>
      <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
          <h2 style="color: #2563eb; margin-bottom: 20px;">🚌 用車提醒通知</h2>
          
          <p>親愛的 ${customerName} 您好：</p>
          
          <div style="background: white; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <h3 style="color: #1f2937; margin-top: 0;">明日用車安排</h3>
            <p><strong>行程名稱：</strong>${tripName}</p>
            <p><strong>用車日期：</strong>${vehicleDate}</p>
          </div>
          
          <div style="background: #fef3c7; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b;">
            <h4 style="color: #92400e; margin-top: 0;">重要提醒</h4>
            <ul style="color: #92400e; margin: 0;">
              <li>請準時於集合地點等候</li>
              <li>請攜帶有效身份證件</li>
              <li>如有任何問題請即時聯繫我們</li>
            </ul>
          </div>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
          
          <div style="text-align: center; color: #6b7280; font-size: 14px;">
            <p><strong>緣點旅行社股份有限公司</strong></p>
            <p>📧 info@thaiwonder.tw | 📞 聯絡電話請見訂單</p>
            <p>📍 台北市中正區北平東路24號6樓之7</p>
            <p style="font-size: 12px;">交觀甲841800 | 品保北2543</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  isConfigured(): boolean {
    return !!this.transporter;
  }

  getConfiguredService(): string {
    if (process.env.SENDGRID_API_KEY) return 'SendGrid';
    if (process.env.GMAIL_USER) return 'Gmail';
    if (process.env.OUTLOOK_USER) return 'Outlook';
    if (process.env.SMTP_HOST) return 'Custom SMTP';
    return 'None';
  }

  async sendDailySummary(orders: any[], date: string, email: string): Promise<{success: boolean, message: string}> {
    if (!this.isConfigured()) {
      return { success: false, message: "Email service not configured" };
    }

    const emailHtml = this.generateDailySummaryEmail(orders, date);
    const success = await this.sendEmail({
      to: email,
      subject: `📅 每日用車總覽 - ${date}`,
      html: emailHtml
    });

    return {
      success,
      message: success ? `Daily summary sent to ${email}` : "Failed to send daily summary"
    };
  }

  generateDailySummaryEmail(orders: any[], date: string): string {
    const formatDate = (dateStr: string) => {
      try {
        return new Date(dateStr).toLocaleDateString('zh-TW', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          weekday: 'long'
        });
      } catch {
        return dateStr;
      }
    };

    const vehicleOrders = orders.filter(order => order.vehicleDate === date);
    
    const orderRows = vehicleOrders.map(order => `
      <tr style="border-bottom: 1px solid #e5e7eb;">
        <td style="padding: 12px; color: #374151;">${order.customerName}</td>
        <td style="padding: 12px; color: #374151;">${order.customerPhone}</td>
        <td style="padding: 12px; color: #374151;">${order.tripName}</td>
        <td style="padding: 12px; color: #374151;">${order.passengerCount}人</td>
        <td style="padding: 12px; color: #374151;">${order.customerEmail || '無'}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html lang="zh-TW">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>每日用車總覽</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f8f9fa; font-family: 'Noto Sans TC', Arial, sans-serif;">
        <div style="max-width: 800px; margin: 0 auto; padding: 20px;">
          <div style="background-color: white; border-radius: 8px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #1e40af; margin: 0; font-size: 28px;">📅 每日用車總覽</h1>
              <p style="color: #666; margin: 10px 0 0 0; font-size: 18px;">${formatDate(date)}</p>
              <p style="color: #666; margin: 5px 0 0 0;">緣點旅行社股份有限公司</p>
            </div>
            
            <div style="background-color: #eff6ff; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
              <h2 style="color: #1e40af; margin: 0 0 10px 0; font-size: 20px;">用車安排概況</h2>
              <p style="margin: 0; color: #374151; font-size: 16px;">
                今日共有 <strong style="color: #1e40af;">${vehicleOrders.length}</strong> 筆用車安排
              </p>
              <p style="margin: 5px 0 0 0; color: #374151; font-size: 16px;">
                總乘客人數：<strong style="color: #1e40af;">${vehicleOrders.reduce((sum, order) => sum + order.passengerCount, 0)}</strong> 人
              </p>
            </div>
            
            ${vehicleOrders.length > 0 ? `
            <div style="margin-bottom: 30px;">
              <h3 style="color: #374151; margin: 0 0 15px 0; font-size: 18px;">詳細用車清單</h3>
              <table style="width: 100%; border-collapse: collapse; background-color: white; border: 1px solid #e5e7eb; border-radius: 6px;">
                <thead>
                  <tr style="background-color: #f3f4f6;">
                    <th style="padding: 12px; text-align: left; color: #374151; font-weight: 600;">客戶姓名</th>
                    <th style="padding: 12px; text-align: left; color: #374151; font-weight: 600;">聯絡電話</th>
                    <th style="padding: 12px; text-align: left; color: #374151; font-weight: 600;">行程名稱</th>
                    <th style="padding: 12px; text-align: left; color: #374151; font-weight: 600;">人數</th>
                    <th style="padding: 12px; text-align: left; color: #374151; font-weight: 600;">電子郵件</th>
                  </tr>
                </thead>
                <tbody>
                  ${orderRows}
                </tbody>
              </table>
            </div>
            ` : `
            <div style="background-color: #f9fafb; padding: 20px; border-radius: 6px; text-align: center; margin-bottom: 20px;">
              <p style="margin: 0; color: #6b7280; font-size: 16px;">今日無用車安排</p>
            </div>
            `}
            
            <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center;">
              <p style="margin: 0; color: #6b7280; font-size: 14px;">
                緣點旅行社股份有限公司<br>
                電話：(02) 2321-5750 | 信箱：info@thaiwonder.tw<br>
                地址：台北市中正區北平東路24號6樓之7<br>
                交觀甲841800 | 品保北2543
              </p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

export const emailService = new EmailService();