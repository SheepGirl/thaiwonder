import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertOrderSchema, insertSystemSettingsSchema, insertTripSchema, insertCustomerSchema } from "@shared/schema";
import { z } from "zod";
import puppeteer from "puppeteer";
import { googleSheetsService } from "./services/google-sheets";
import { pdfGenerator } from "./services/pdf-generator";
import { SimplePDFGenerator } from "./services/pdf-generator-simple";
import { FinalPDFGenerator } from "./services/pdf-generator-final";
import { UltimatePDFGenerator } from "./services/pdf-generator-ultimate";
import { emailService } from "./emailService";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Sheet tool export route with GET support
  app.get("/api/export/sheet/jpg", async (req, res) => {
    try {
      const encodedData = req.query.data as string;
      if (!encodedData) {
        return res.status(400).json({ message: "Missing table data" });
      }

      const tableData = JSON.parse(decodeURIComponent(encodedData));
      
      if (!tableData || !Array.isArray(tableData)) {
        return res.status(400).json({ message: "Invalid table data" });
      }

      console.log(`Generating sheet JPG for table with ${tableData.length} rows`);
      const jpgBuffer = await pdfGenerator.generateSheetJPG(tableData);
      const filename = `sheet-export-${Date.now()}.jpg`;

      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', jpgBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache');
      
      console.log(`Generated sheet JPG: ${jpgBuffer.length} bytes`);
      res.end(jpgBuffer, 'binary');
    } catch (error: any) {
      console.error('Sheet JPG export error:', error);
      res.status(500).json({ 
        message: "JPG 導出失敗", 
        error: process.env.NODE_ENV === 'development' ? error?.message : undefined 
      });
    }
  });

  // Keep POST method for backward compatibility
  app.post("/api/export/sheet/jpg", async (req, res) => {
    try {
      const { tableData } = req.body;
      
      if (!tableData || !Array.isArray(tableData)) {
        return res.status(400).json({ message: "Invalid table data" });
      }

      console.log(`Generating sheet JPG for table with ${tableData.length} rows`);
      const jpgBuffer = await pdfGenerator.generateSheetJPG(tableData);
      const filename = `sheet-export-${Date.now()}.jpg`;

      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', jpgBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache');
      
      console.log(`Generated sheet JPG: ${jpgBuffer.length} bytes`);
      res.end(jpgBuffer, 'binary');
    } catch (error: any) {
      console.error('Sheet JPG export error:', error);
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

  // 訂單更新端點 - 完全重寫以解決部署環境問題
  app.put("/api/orders/:id", async (req, res) => {
    console.log('=== PUT /api/orders/:id ===');
    console.log('訂單ID:', req.params.id);
    console.log('請求資料:', req.body);
    console.log('環境:', {
      NODE_ENV: process.env.NODE_ENV,
      REPLIT_ENV: process.env.REPLIT_ENVIRONMENT
    });
    
    try {
      // 驗證訂單是否存在
      const existingOrder = await storage.getOrder(req.params.id);
      if (!existingOrder) {
        console.log('訂單不存在:', req.params.id);
        return res.status(404).json({ message: "Order not found" });
      }
      
      console.log('現有訂單:', existingOrder);
      
      // 直接使用請求資料，不進行複雜驗證
      const updates = req.body;
      console.log('更新資料:', updates);
      
      // 執行更新
      const updatedOrder = await storage.updateOrder(req.params.id, updates);
      if (!updatedOrder) {
        console.log('更新失敗 - storage 回傳 null');
        return res.status(500).json({ 
          message: "Update failed - storage returned null",
          orderId: req.params.id 
        });
      }
      
      console.log('更新成功:', updatedOrder);
      
      // 回傳結果
      res.json(updatedOrder);
      
    } catch (error) {
      console.error("訂單更新錯誤:", error);
      console.error("錯誤類型:", typeof error);
      console.error("錯誤堆疊:", error instanceof Error ? error.stack : 'No stack');
      
      // 詳細錯誤資訊
      const errorResponse = {
        message: "Failed to update order",
        error: error instanceof Error ? error.message : String(error),
        orderId: req.params.id,
        timestamp: new Date().toISOString(),
        environment: process.env.REPLIT_ENVIRONMENT || 'development'
      };
      
      if (process.env.NODE_ENV === 'development') {
        errorResponse.stack = error instanceof Error ? error.stack : undefined;
        errorResponse.body = req.body;
        errorResponse.existingOrder = existingOrder;
      }
      
      res.status(500).json(errorResponse);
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

  // PDF export
  // GET method for PDF export (for direct browser access)
  app.get("/api/export/:orderId/pdf", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }

      console.log(`Starting PDF export for order: ${req.params.orderId} (GET method)`);
      const settings = await storage.getSystemSettings();
      const pdfBuffer = await pdfGenerator.generatePDF(order, settings);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="confirmation-${order.id}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("PDF generation error:", error);
      res.status(500).json({ message: "PDF generation failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // POST method for PDF export (for programmatic access)
  app.post("/api/export/:orderId/pdf", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }

      console.log(`Starting PDF export for order: ${req.params.orderId} (POST method)`);
      const settings = await storage.getSystemSettings();
      const pdfBuffer = await pdfGenerator.generatePDF(order, settings);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="confirmation-${order.id}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("PDF generation error:", error);
      res.status(500).json({ message: "PDF generation failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // GET method for JPG export (for direct browser access)
  app.get("/api/export/:orderId/jpg", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      console.log(`Starting JPG export for order: ${req.params.orderId} (GET method)`);
      const settings = await storage.getSystemSettings();
      const simplePdfGenerator = new SimplePDFGenerator();
      const jpgBuffer = await simplePdfGenerator.generateJPG(order, settings);
      const filename = `confirmation-${order.id}.jpg`;
      
      console.log(`JPG generated successfully: ${jpgBuffer.length} bytes`);
      
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', jpgBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache');
      
      res.end(jpgBuffer, 'binary');
    } catch (error) {
      console.error("JPG generation error:", error);
      res.status(500).json({ 
        message: "JPG generation failed", 
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined
      });
    }
  });

  // POST method for JPG export (for programmatic access)
  app.post("/api/export/:orderId/jpg", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      console.log(`Starting JPG export for order: ${req.params.orderId} (POST method)`);
      const settings = await storage.getSystemSettings();
      const simplePdfGenerator = new SimplePDFGenerator();
      const jpgBuffer = await simplePdfGenerator.generateJPG(order, settings);
      const filename = `confirmation-${order.id}.jpg`;
      
      console.log(`JPG generated successfully: ${jpgBuffer.length} bytes`);
      
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', jpgBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache');
      
      res.end(jpgBuffer, 'binary');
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
