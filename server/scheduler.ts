import { storage } from "./storage";
import { emailService } from "./emailService";

export class Scheduler {
  private intervalId: NodeJS.Timeout | null = null;

  start() {
    console.log("定時任務啟動：每天 09:00 發送明日用車總覽");
    
    // 每分鐘檢查一次是否到了發送時間
    this.intervalId = setInterval(() => {
      this.checkAndSendDailySummary();
    }, 60000); // 每分鐘檢查一次

    // 立即檢查一次
    this.checkAndSendDailySummary();
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("定時任務已停止");
    }
  }

  private async checkAndSendDailySummary() {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();

    // 每天早上 9:00 執行
    if (hour === 9 && minute === 0) {
      console.log("開始發送每日用車總覽...");
      
      try {
        // 獲取明日日期
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        // 獲取明日的訂單
        const orders = await storage.getOrdersForDate(tomorrowStr);
        const vehicleOrders = orders.filter(order => order.vehicleDate === tomorrowStr);

        if (vehicleOrders.length > 0) {
          // 發送每日總覽
          const result = await emailService.sendDailySummary(
            orders, 
            tomorrowStr, 
            'support@thaiwonder.tw'
          );

          if (result.success) {
            console.log(`✅ 每日用車總覽已發送：${tomorrowStr}，共 ${vehicleOrders.length} 筆用車安排`);
          } else {
            console.error(`❌ 每日用車總覽發送失敗：${result.message}`);
          }
        } else {
          console.log(`📅 ${tomorrowStr} 無用車安排，跳過發送`);
        }

        // 同時發送客戶提醒
        await this.sendCustomerReminders();

      } catch (error) {
        console.error("定時任務執行錯誤:", error);
      }
    }
  }

  private async sendCustomerReminders() {
    try {
      const ordersForReminder = await storage.getOrdersForReminder();
      let sentCount = 0;

      for (const order of ordersForReminder) {
        if (order.customerEmail) {
          const emailHtml = emailService.generateVehicleReminderEmail(
            order.customerName,
            order.tripName,
            order.vehicleDate
          );

          const emailSent = await emailService.sendEmail({
            to: order.customerEmail,
            subject: `🚌 用車提醒 - ${order.tripName} (${order.vehicleDate})`,
            html: emailHtml
          });

          if (emailSent) {
            await storage.markReminderSent(order.id);
            sentCount++;
          }
        }
      }

      if (sentCount > 0) {
        console.log(`✅ 客戶用車提醒已發送：${sentCount} 封郵件`);
      }
    } catch (error) {
      console.error("客戶提醒發送錯誤:", error);
    }
  }

  // 手動觸發發送（用於測試）
  async sendNow() {
    console.log("手動觸發每日用車總覽發送...");
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const orders = await storage.getOrdersForDate(tomorrowStr);
    const result = await emailService.sendDailySummary(
      orders, 
      tomorrowStr, 
      'support@thaiwonder.tw'
    );

    return result;
  }
}

export const scheduler = new Scheduler();