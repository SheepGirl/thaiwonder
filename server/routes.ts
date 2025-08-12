import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertOrderSchema, insertSystemSettingsSchema, insertTripSchema, insertCustomerSchema } from "@shared/schema";
import { z } from "zod";
import puppeteer from "puppeteer";
import { googleSheetsService } from "./services/google-sheets";
import { pdfGenerator } from "./services/pdf-generator";
import { emailService } from "./emailService";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Sheet tool export route (place early to avoid conflicts)
  app.post("/api/export/sheet/jpg", async (req, res) => {
    try {
      const { tableData } = req.body;
      
      if (!tableData || !Array.isArray(tableData)) {
        res.status(400).json({ message: "Invalid table data" });
        return;
      }

      // Generate HTML for the table with company logo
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
            導出時間：${new Date().toLocaleString('zh-TW')} | 極致旅行社 試算表工具
          </div>
        </body>
        </html>
      `;

      // Use optimized browser launch with fallback for deployment environment
      let browser;
      const nixExecutablePath = '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium-browser';
      
      try {
        browser = await puppeteer.launch({
          headless: true,
          timeout: 30000,
          args: [
            '--no-sandbox', 
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-gpu',
            '--disable-extensions',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--disable-features=TranslateUI',
            '--disable-ipc-flooding-protection',
            '--memory-pressure-off',
            '--max_old_space_size=4096'
          ],
          executablePath: nixExecutablePath
        });
      } catch (error) {
        console.error("Failed to launch browser with Nix path, trying default:", error);
        // Fallback to default Puppeteer browser
        browser = await puppeteer.launch({
          headless: true,
          timeout: 30000,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--disable-gpu',
            '--disable-extensions',
            '--memory-pressure-off'
          ]
        });
      }

      try {
        const page = await browser.newPage();
        
        // Optimize page settings for faster rendering
        await page.setViewport({ 
          width: 1200, 
          height: 800,
          deviceScaleFactor: 1
        });
        
        // Set content with optimized wait strategy
        await page.setContent(html, { 
          waitUntil: 'domcontentloaded', // Faster than networkidle0
          timeout: 15000
        });
        
        // Minimal wait for CSS to apply (reduced from 1000ms)
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Quick screenshot with optimized settings
        const screenshot = await page.screenshot({ 
          type: 'jpeg', 
          quality: 85, // Reduced quality for faster processing
          fullPage: true,
          optimizeForSpeed: true // Enable speed optimization
        });

        // 設置適當的響應標頭
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Content-Disposition', 'attachment; filename=sheet-export.jpg');
        res.setHeader('Content-Length', screenshot.length.toString());
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        
        res.send(Buffer.from(screenshot));
      } finally {
        // Ensure browser closes even if screenshot fails
        await browser.close();
      }
    } catch (error: any) {
      console.error('Sheet JPG export error:', error);
      console.error('Error details:', {
        message: error?.message,
        stack: error?.stack,
        environment: process.env.NODE_ENV,
        chromiumPath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium-browser'
      });
      res.status(500).json({ 
        message: "JPG 導出失敗", 
        error: process.env.NODE_ENV === 'development' ? error?.message : undefined 
      });
    }
  });
  
  // Orders endpoints
  app.post("/api/orders", async (req, res) => {
    try {
      const validatedData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validatedData);
      res.json(order);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/orders/:id", async (req, res) => {
    try {
      const orderId = req.params.id;
      const existingOrder = await storage.getOrder(orderId);
      if (!existingOrder) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      
      // 只驗證傳入的欄位，允許部分更新
      const updatedOrder = await storage.updateOrder(orderId, req.body);
      res.json(updatedOrder);
    } catch (error: any) {
      console.error("Update order error:", error);
      res.status(500).json({ message: "Internal server error", error: error.message });
    }
  });

  app.put("/api/orders/:id", async (req, res) => {
    try {
      const updates = req.body;
      const order = await storage.updateOrder(req.params.id, updates);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/orders/:id", async (req, res) => {
    try {
      const updates = req.body;
      const order = await storage.updateOrder(req.params.id, updates);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/orders/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      const order = await storage.updateOrderStatus(req.params.id, status);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/orders/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteOrder(req.params.id);
      if (!deleted) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      res.json({ message: "Order deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Trips endpoints
  app.get("/api/trips", async (req, res) => {
    try {
      const trips = await storage.getAllTrips();
      res.json(trips);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/trips", async (req, res) => {
    try {
      const validatedData = insertTripSchema.parse(req.body);
      const trip = await storage.createTrip(validatedData);
      res.json(trip);
    } catch (error) {
      console.error("Trip creation error:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error", error: error instanceof Error ? error.message : "Unknown error" });
      }
    }
  });

  app.put("/api/trips/:id", async (req, res) => {
    try {
      const validatedData = insertTripSchema.parse(req.body);
      const trip = await storage.updateTrip(req.params.id, validatedData);
      if (!trip) {
        res.status(404).json({ message: "Trip not found" });
        return;
      }
      res.json(trip);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.delete("/api/trips/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteTrip(req.params.id);
      if (!deleted) {
        res.status(404).json({ message: "Trip not found" });
        return;
      }
      res.json({ message: "Trip deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/trips/:code", async (req, res) => {
    try {
      const trip = await storage.getTripByCode(req.params.code);
      if (!trip) {
        res.status(404).json({ message: "Trip not found" });
        return;
      }
      res.json(trip);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Google Sheets sync
  app.post("/api/sync/google-sheets", async (req, res) => {
    try {
      const result = await googleSheetsService.syncOrders();
      await storage.updateSync("success");
      res.json(result);
    } catch (error) {
      await storage.updateSync("error", error instanceof Error ? error.message : "Unknown error");
      res.status(500).json({ message: "Sync failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.get("/api/sync/status", async (req, res) => {
    try {
      const syncStatus = await storage.getLastSync();
      res.json(syncStatus);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // PDF/JPG export
  app.post("/api/export/:orderId/pdf", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }

      const settings = await storage.getSystemSettings();
      const pdfBuffer = await pdfGenerator.generatePDF(order, settings);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="confirmation-${order.id}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      res.status(500).json({ message: "PDF generation failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.post("/api/export/:orderId/jpg", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }

      const settings = await storage.getSystemSettings();
      const jpgBuffer = await pdfGenerator.generateJPG(order, settings);
      
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="confirmation-${order.id}.jpg"`);
      res.send(jpgBuffer);
    } catch (error) {
      console.error("JPG generation error:", error);
      res.status(500).json({ 
        message: "JPG generation failed", 
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined
      });
    }
  });

  // Statistics endpoint
  app.get("/api/stats", async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      
      const monthlyOrders = orders.filter(order => {
        const orderDate = new Date(order.createdAt!);
        return orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear;
      });

      const monthlyRevenue = monthlyOrders.reduce((sum, order) => sum + parseFloat(order.sellingPrice), 0);
      const monthlyProfit = monthlyOrders.reduce((sum, order) => sum + parseFloat(order.profit), 0);
      const avgProfitMargin = monthlyOrders.length > 0 
        ? monthlyOrders.reduce((sum, order) => sum + parseFloat(order.profitMargin), 0) / monthlyOrders.length
        : 0;

      res.json({
        monthlyOrders: monthlyOrders.length,
        monthlyRevenue,
        monthlyProfit,
        avgProfitMargin: avgProfitMargin.toFixed(1)
      });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Calendar and reminder endpoints
  app.get("/api/calendar/:date", async (req, res) => {
    try {
      const orders = await storage.getOrdersForDate(req.params.date);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/reminders/send", async (req, res) => {
    try {
      const ordersForReminder = await storage.getOrdersForReminder();
      const results = [];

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
            results.push({ orderId: order.id, status: 'sent' });
          } else {
            results.push({ orderId: order.id, status: 'failed' });
          }
        } else {
          results.push({ orderId: order.id, status: 'no_email' });
        }
      }

      res.json({
        message: `Processed ${ordersForReminder.length} orders`,
        results,
        emailServiceConfigured: emailService.isConfigured(),
        configuredService: emailService.getConfiguredService()
      });
    } catch (error) {
      console.error("Reminder sending error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/reminders/pending", async (req, res) => {
    try {
      const pendingOrders = await storage.getOrdersForReminder();
      res.json(pendingOrders);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/email/status", async (req, res) => {
    try {
      res.json({
        configured: emailService.isConfigured(),
        service: emailService.getConfiguredService()
      });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/calendar/daily-summary", async (req, res) => {
    try {
      const { date, email } = req.body;
      if (!date || !email) {
        return res.status(400).json({ message: "Date and email are required" });
      }

      const orders = await storage.getOrdersByDate(date);
      const result = await emailService.sendDailySummary(orders, date, email);
      res.json(result);
    } catch (error) {
      console.error("Error sending daily summary:", error);
      res.status(500).json({ message: "Failed to send daily summary", error: (error as Error)?.message });
    }
  });

  app.post("/api/scheduler/send-now", async (req, res) => {
    try {
      const { scheduler } = await import("./scheduler");
      const result = await scheduler.sendNow();
      res.json(result);
    } catch (error) {
      console.error("Error in manual send:", error);
      res.status(500).json({ message: "Failed to send", error: (error as Error)?.message });
    }
  });

  // System settings endpoints
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/settings", async (req, res) => {
    try {
      const validatedData = insertSystemSettingsSchema.parse(req.body);
      const settings = await storage.updateSystemSettings(validatedData);
      res.json(settings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Generate quote from order
  app.post("/api/export/:orderId/quote", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }

      const settings = await storage.getSystemSettings();
      const pdfBuffer = await pdfGenerator.generateQuote(order, settings);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="quote-${order.id}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      res.status(500).json({ message: "Quote generation failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Excel export route
  app.get("/api/export/excel", async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      const xlsx = await import('xlsx');
      
      const worksheetData = orders.map(order => ({
        '訂單編號': order.id,
        '客戶姓名': order.customerName,
        '聯絡電話': order.customerPhone,
        '電子郵件': order.customerEmail,
        '人數': order.passengerCount,
        '行程名稱': order.tripName,
        '行程代碼': order.tripCode,
        '出發日期': order.startDate,
        '回程日期': order.endDate,
        '成本價格': order.costPrice,
        '售價': order.sellingPrice,
        '利潤': order.profit,
        '利潤率': order.profitMargin + '%',
        '狀態': order.status,
        '來源': order.source,
        '建立者': order.createdBy,
        '地區': order.region,
        '客戶備註': order.customerNotes,
        '建立日期': order.createdAt ? new Date(order.createdAt).toLocaleDateString('zh-TW') : '',
      }));

      const worksheet = xlsx.utils.json_to_sheet(worksheetData);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, '客戶訂單資料');

      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="customer-orders-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error('Excel export error:', error);
      res.status(500).json({ message: "導出失敗" });
    }
  });

  // Customers endpoints
  app.get("/api/customers", async (req, res) => {
    try {
      const customers = await storage.getAllCustomers();
      res.json(customers);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/customers", async (req, res) => {
    try {
      const validatedData = insertCustomerSchema.parse(req.body);
      
      // Check if customer already exists by email
      const existingCustomer = await storage.getCustomerByEmail(validatedData.email);
      if (existingCustomer) {
        // Update existing customer
        const updatedCustomer = await storage.updateCustomer(existingCustomer.id, validatedData);
        res.json(updatedCustomer);
      } else {
        // Create new customer
        const customer = await storage.createCustomer(validatedData);
        res.json(customer);
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
