import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertOrderSchema, insertSystemSettingsSchema } from "@shared/schema";
import { z } from "zod";
import { googleSheetsService } from "./services/google-sheets";
import { pdfGenerator } from "./services/pdf-generator";

export async function registerRoutes(app: Express): Promise<Server> {
  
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
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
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
      res.status(500).json({ message: "JPG generation failed", error: error instanceof Error ? error.message : "Unknown error" });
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
        '建立日期': new Date(order.createdAt).toLocaleDateString('zh-TW'),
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

  const httpServer = createServer(app);
  return httpServer;
}
