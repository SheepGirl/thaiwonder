import { type Order, type Trip, type Customer, type InsertOrder, type InsertTrip, type InsertCustomer, type SheetsSync, type SystemSettings, type InsertSystemSettings } from "@shared/schema";
import { orders, trips, customers, sheetsSync, systemSettings } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // Orders
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  getAllOrders(): Promise<Order[]>;
  updateOrder(id: string, updates: Partial<Order>): Promise<Order | undefined>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  deleteOrder(id: string): Promise<boolean>;

  // Trips
  createTrip(trip: InsertTrip): Promise<Trip>;
  getAllTrips(): Promise<Trip[]>;
  getTripByCode(code: string): Promise<Trip | undefined>;
  updateTrip(id: string, data: Partial<Trip>): Promise<Trip | undefined>;
  deleteTrip(id: string): Promise<boolean>;

  // Customers  
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  getAllCustomers(): Promise<Customer[]>;
  getCustomerByEmail(email: string): Promise<Customer | undefined>;
  updateCustomer(id: string, data: Partial<Customer>): Promise<Customer | undefined>;

  // Sheets sync
  getLastSync(): Promise<SheetsSync | undefined>;
  updateSync(status: string, errorMessage?: string): Promise<SheetsSync>;

  // System settings
  getSystemSettings(): Promise<SystemSettings>;
  updateSystemSettings(settings: Partial<InsertSystemSettings>): Promise<SystemSettings>;

  // Vehicle reminders
  getOrdersForDate(date: string): Promise<Order[]>;
  getOrdersByDate(date: string): Promise<Order[]>; // 別名，與 getOrdersForDate 相同
  getOrdersForReminder(): Promise<Order[]>; // 獲取需要發送提醒的訂單
  markReminderSent(orderId: string): Promise<Order | undefined>;
}

export class MemStorage implements IStorage {
  private orders: Map<string, Order>;
  private trips: Map<string, Trip>;
  private customers: Map<string, Customer>;
  private lastSync: SheetsSync | undefined;
  private systemSettings: SystemSettings;

  constructor() {
    this.orders = new Map();
    this.trips = new Map();
    this.customers = new Map();
    
    // Initialize with default system settings
    this.systemSettings = {
      id: "default",
      companyName: "緣點旅行社股份有限公司",
      companyPhone: "",
      companyEmail: "info@thaiwonder.tw",
      companyAddress: "台北市中正區北平東路24號6樓之7",
      licenseNumber: "交觀甲841800",
      insuranceNumber: "品保北2543",
      companyLogo: null,
      updatedAt: new Date(),
    };
    
    // Initialize with some sample trips
    this.initializeTrips();
  }

  private initializeTrips() {
    const sampleTrips: Trip[] = [
      {
        id: "1",
        name: "包車客製化",
        code: "TH-CUSTOM",
        basePrice: "3000.00",
        description: "專業司機包車服務，可依客戶需求客製化行程路線"
      },
      {
        id: "2",
        name: "傳統水上市集美食一日遊",
        code: "TH-FM-1D",
        basePrice: "1800.00",
        description: "探訪泰國傳統水上市集，品嚐道地美食與體驗在地文化"
      },
      {
        id: "3",
        name: "水上市場經典一日遊",
        code: "TH-WM-1D",
        basePrice: "1600.00",
        description: "參觀著名水上市場，體驗泰式水上交易文化"
      },
      {
        id: "4",
        name: "三頭象神博物館與暹羅古城一日遊",
        code: "TH-ES-1D",
        basePrice: "2200.00",
        description: "參觀壯觀的三頭象神博物館及暹羅古城歷史文化景點"
      },
      {
        id: "5",
        name: "賽佛瑞動物園+巧克力村一日遊",
        code: "TH-SZ-1D",
        basePrice: "2000.00",
        description: "動物園野生動物體驗加上巧克力村甜蜜之旅"
      },
      {
        id: "6",
        name: "大城全景探索一日遊",
        code: "TH-AY-1D",
        basePrice: "1900.00",
        description: "探索大城古都全景，感受泰國古王朝的歷史魅力"
      },
      {
        id: "7",
        name: "大城古老遺跡探索一日遊（含導遊）",
        code: "TH-AYG-1D",
        basePrice: "2500.00",
        description: "專業導遊帶領深度探索大城古老遺跡與歷史文化"
      },
      {
        id: "8",
        name: "大城夢幻打卡一日遊",
        code: "TH-AYP-1D",
        basePrice: "1700.00",
        description: "大城古都網美打卡景點巡禮，拍攝夢幻照片"
      },
      {
        id: "9",
        name: "野生動物園網美打卡一日遊",
        code: "TH-WZ-1D",
        basePrice: "2100.00",
        description: "野生動物園拍攝體驗，與動物親密互動打卡"
      },
      {
        id: "10",
        name: "繽紛芭達雅網美打卡一日遊",
        code: "TH-PT-1D",
        basePrice: "2300.00",
        description: "芭達雅熱門打卡景點巡禮，繽紛海濱風光攝影"
      },
      {
        id: "11",
        name: "綠山動物園追星小河馬一日遊",
        code: "TH-GZ-1D",
        basePrice: "1800.00",
        description: "綠山動物園明星小河馬互動體驗一日遊"
      },
      {
        id: "12",
        name: "清邁探索一日遊",
        code: "TH-CM-1D",
        basePrice: "2400.00",
        description: "清邁古城文化探索，寺廟與傳統市集巡禮"
      },
      {
        id: "13",
        name: "清萊經典一日遊",
        code: "TH-CR-1D",
        basePrice: "2600.00",
        description: "清萊經典景點巡禮，包含白廟、藍廟等著名景點"
      }
    ];

    sampleTrips.forEach(trip => this.trips.set(trip.id, trip));
  }

  private generateOrderId(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `TW${year}${month}${day}${random}`;
  }

  // Orders
  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = this.generateOrderId();
    const profit = parseFloat(insertOrder.sellingPrice) - parseFloat(insertOrder.costPrice);
    const profitMargin = (profit / parseFloat(insertOrder.sellingPrice)) * 100;
    
    const order: Order = {
      ...insertOrder,
      id,
      profit: profit.toFixed(2),
      profitMargin: profitMargin.toFixed(2),
      status: insertOrder.status || "待確認",
      source: insertOrder.source || "網路訂單",
      createdBy: insertOrder.createdBy || "系統",
      region: insertOrder.region || null,
      terms: insertOrder.terms || null,
      notes: insertOrder.notes || null,
      customerNotes: insertOrder.customerNotes || null,
      internalNotes: insertOrder.internalNotes || null,
      cancellationPolicy: insertOrder.cancellationPolicy || null,
      importantNotes: insertOrder.importantNotes || null,
      vehicleDate: insertOrder.vehicleDate || "",
      vehicleDates: (insertOrder.vehicleDates as string[]) || [],
      reminderSent: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.orders.set(id, order);
    return order;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getAllOrders(): Promise<Order[]> {
    return Array.from(this.orders.values()).sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order | undefined> {
    const existingOrder = this.orders.get(id);
    if (!existingOrder) return undefined;

    const updatedOrder = { 
      ...existingOrder, 
      ...updates, 
      updatedAt: new Date() 
    };

    // Recalculate profit if cost or selling price changed
    if (updates.costPrice || updates.sellingPrice) {
      const cost = parseFloat(updates.costPrice || existingOrder.costPrice);
      const selling = parseFloat(updates.sellingPrice || existingOrder.sellingPrice);
      const profit = selling - cost;
      const profitMargin = (profit / selling) * 100;
      
      updatedOrder.profit = profit.toFixed(2);
      updatedOrder.profitMargin = profitMargin.toFixed(2);
    }

    this.orders.set(id, updatedOrder);
    return updatedOrder;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    return this.updateOrder(id, { status });
  }

  async deleteOrder(id: string): Promise<boolean> {
    return this.orders.delete(id);
  }

  // Trips
  async createTrip(insertTrip: InsertTrip): Promise<Trip> {
    const id = randomUUID();
    const trip: Trip = { 
      ...insertTrip, 
      id,
      description: insertTrip.description || null
    };
    this.trips.set(id, trip);
    return trip;
  }

  async getAllTrips(): Promise<Trip[]> {
    return Array.from(this.trips.values());
  }

  async getTripByCode(code: string): Promise<Trip | undefined> {
    return Array.from(this.trips.values()).find(trip => trip.code === code);
  }

  async updateTrip(id: string, data: Partial<Trip>): Promise<Trip | undefined> {
    const existing = this.trips.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...data };
    this.trips.set(id, updated);
    return updated;
  }

  async deleteTrip(id: string): Promise<boolean> {
    return this.trips.delete(id);
  }

  // Customer methods
  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const id = Math.random().toString(36).substr(2, 9);
    const newCustomer: Customer = { 
      ...customer, 
      id, 
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.customers.set(id, newCustomer);
    return newCustomer;
  }

  async getAllCustomers(): Promise<Customer[]> {
    return Array.from(this.customers.values());
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    return Array.from(this.customers.values()).find(customer => customer.email === email);
  }

  async updateCustomer(id: string, data: Partial<Customer>): Promise<Customer | undefined> {
    const existing = this.customers.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...data, updatedAt: new Date() };
    this.customers.set(id, updated);
    return updated;
  }

  // Sheets sync
  async getLastSync(): Promise<SheetsSync | undefined> {
    return this.lastSync;
  }

  async updateSync(status: string, errorMessage?: string): Promise<SheetsSync> {
    this.lastSync = {
      id: randomUUID(),
      lastSync: new Date(),
      status,
      errorMessage: errorMessage || null,
    };
    return this.lastSync;
  }

  // System settings
  async getSystemSettings(): Promise<SystemSettings> {
    return this.systemSettings;
  }

  async updateSystemSettings(settings: Partial<InsertSystemSettings>): Promise<SystemSettings> {
    this.systemSettings = {
      ...this.systemSettings,
      ...settings,
      updatedAt: new Date(),
    };
    return this.systemSettings;
  }

  // Vehicle reminders
  async getOrdersForDate(date: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(order => order.vehicleDate === date);
  }

  async getOrdersByDate(date: string): Promise<Order[]> {
    return this.getOrdersForDate(date);
  }

  async getOrdersForReminder(): Promise<Order[]> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    return Array.from(this.orders.values()).filter(order => 
      order.vehicleDate === tomorrowStr && !order.reminderSent
    );
  }

  async markReminderSent(orderId: string): Promise<Order | undefined> {
    const order = this.orders.get(orderId);
    if (order) {
      order.reminderSent = new Date();
      this.orders.set(orderId, order);
    }
    return order;
  }
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDatabase();
  }

  private async initializeDatabase() {
    try {
      // Initialize default system settings if not exists
      const existingSettings = await db.select().from(systemSettings).limit(1);
      if (existingSettings.length === 0) {
        await db.insert(systemSettings).values({
          id: "default",
          companyName: "緣點旅行社股份有限公司",
          companyPhone: "",
          companyEmail: "info@thaiwonder.tw",
          companyAddress: "台北市中正區北平東路24號6樓之7",
          licenseNumber: "交觀甲841800",
          insuranceNumber: "品保北2543",
          companyLogo: null,
        });
      }

      // Initialize default trips if not exists
      const existingTrips = await db.select().from(trips).limit(1);
      if (existingTrips.length === 0) {
        await this.initializeTrips();
      }
    } catch (error) {
      console.error("Database initialization error:", error);
    }
  }

  private async initializeTrips() {
    const sampleTrips = [
      {
        id: "1",
        name: "包車客製化",
        code: "TH-CUSTOM",
        basePrice: "3000.00",
        description: "專業司機包車服務，可依客戶需求客製化行程路線"
      },
      {
        id: "2",
        name: "傳統水上市集美食一日遊",
        code: "TH-FM-1D",
        basePrice: "1800.00",
        description: "探訪泰國傳統水上市集，品嚐道地美食與體驗在地文化"
      },
      {
        id: "3",
        name: "水上市場經典一日遊",
        code: "TH-WM-1D",
        basePrice: "1600.00",
        description: "參觀著名水上市場，體驗泰式水上交易文化"
      },
      {
        id: "4",
        name: "三頭象神博物館與暹羅古城一日遊",
        code: "TH-ES-1D",
        basePrice: "2200.00",
        description: "參觀壯觀的三頭象神博物館及暹羅古城歷史文化景點"
      },
      {
        id: "5",
        name: "賽佛瑞動物園+巧克力村一日遊",
        code: "TH-SZ-1D",
        basePrice: "2000.00",
        description: "動物園野生動物體驗加上巧克力村甜蜜之旅"
      },
      {
        id: "6",
        name: "大城全景探索一日遊",
        code: "TH-AY-1D",
        basePrice: "1900.00",
        description: "探索大城古都全景，感受泰國古王朝的歷史魅力"
      },
      {
        id: "7",
        name: "大城古老遺跡探索一日遊（含導遊）",
        code: "TH-AYG-1D",
        basePrice: "2500.00",
        description: "專業導遊帶領深度探索大城古老遺跡與歷史文化"
      },
      {
        id: "8",
        name: "大城夢幻打卡一日遊",
        code: "TH-AYP-1D",
        basePrice: "1700.00",
        description: "大城古都網美打卡景點巡禮，拍攝夢幻照片"
      },
      {
        id: "9",
        name: "野生動物園網美打卡一日遊",
        code: "TH-WZ-1D",
        basePrice: "2100.00",
        description: "野生動物園拍攝體驗，與動物親密互動打卡"
      },
      {
        id: "10",
        name: "繽紛芭達雅網美打卡一日遊",
        code: "TH-PT-1D",
        basePrice: "2300.00",
        description: "芭達雅熱門打卡景點巡禮，繽紛海濱風光攝影"
      },
      {
        id: "11",
        name: "綠山動物園追星小河馬一日遊",
        code: "TH-GZ-1D",
        basePrice: "1800.00",
        description: "綠山動物園明星小河馬互動體驗一日遊"
      },
      {
        id: "12",
        name: "清邁探索一日遊",
        code: "TH-CM-1D",
        basePrice: "2400.00",
        description: "清邁古城文化探索，寺廟與傳統市集巡禮"
      },
      {
        id: "13",
        name: "清萊經典一日遊",
        code: "TH-CR-1D",
        basePrice: "2600.00",
        description: "清萊經典景點巡禮，包含白廟、藍廟等著名景點"
      }
    ];

    await db.insert(trips).values(sampleTrips);
  }

  // Orders
  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const profit = parseFloat(insertOrder.sellingPrice) - parseFloat(insertOrder.costPrice);
    const profitMargin = (profit / parseFloat(insertOrder.sellingPrice)) * 100;
    
    const orderData = {
      ...insertOrder,
      profit: profit.toFixed(2),
      profitMargin: profitMargin.toFixed(2),
      status: insertOrder.status || "待確認",
      terms: insertOrder.terms || "",
      notes: insertOrder.notes || "",
      source: insertOrder.source || "網站",
      vehicleDates: (insertOrder.vehicleDates as string[]) || [],
      // 確保 vehicleDate 有值，用第一個日期作為主要日期
      vehicleDate: insertOrder.vehicleDate || ((insertOrder.vehicleDates as string[]) && (insertOrder.vehicleDates as string[]).length > 0 ? (insertOrder.vehicleDates as string[])[0] : ""),
    };

    const [order] = await db.insert(orders).values(orderData).returning();
    return order;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async getAllOrders(): Promise<Order[]> {
    return db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order | undefined> {
    // Recalculate profit if cost or selling price changed
    if (updates.costPrice || updates.sellingPrice) {
      const existingOrder = await this.getOrder(id);
      if (existingOrder) {
        const cost = parseFloat(updates.costPrice || existingOrder.costPrice);
        const selling = parseFloat(updates.sellingPrice || existingOrder.sellingPrice);
        const profit = selling - cost;
        const profitMargin = (profit / selling) * 100;
        
        updates.profit = profit.toFixed(2);
        updates.profitMargin = profitMargin.toFixed(2);
      }
    }

    updates.updatedAt = new Date();
    const [order] = await db.update(orders).set(updates).where(eq(orders.id, id)).returning();
    return order;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    return this.updateOrder(id, { status });
  }

  async deleteOrder(id: string): Promise<boolean> {
    const result = await db.delete(orders).where(eq(orders.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Trips
  async createTrip(insertTrip: InsertTrip): Promise<Trip> {
    const id = randomUUID();
    const trip = { 
      ...insertTrip, 
      id,
      description: insertTrip.description || null
    };
    const [newTrip] = await db.insert(trips).values(trip).returning();
    return newTrip;
  }

  async getAllTrips(): Promise<Trip[]> {
    return db.select().from(trips);
  }

  async getTripByCode(code: string): Promise<Trip | undefined> {
    const [trip] = await db.select().from(trips).where(eq(trips.code, code));
    return trip;
  }

  async updateTrip(id: string, data: Partial<Trip>): Promise<Trip | undefined> {
    const [trip] = await db.update(trips).set(data).where(eq(trips.id, id)).returning();
    return trip;
  }

  async deleteTrip(id: string): Promise<boolean> {
    const result = await db.delete(trips).where(eq(trips.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Customer methods
  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async getAllCustomers(): Promise<Customer[]> {
    return db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.email, email));
    return customer;
  }

  async updateCustomer(id: string, data: Partial<Customer>): Promise<Customer | undefined> {
    data.updatedAt = new Date();
    const [customer] = await db.update(customers).set(data).where(eq(customers.id, id)).returning();
    return customer;
  }

  // Sheets sync
  async getLastSync(): Promise<SheetsSync | undefined> {
    const [sync] = await db.select().from(sheetsSync).orderBy(desc(sheetsSync.lastSync)).limit(1);
    return sync;
  }

  async updateSync(status: string, errorMessage?: string): Promise<SheetsSync> {
    const syncData = {
      status,
      errorMessage: errorMessage || null,
    };
    const [sync] = await db.insert(sheetsSync).values(syncData).returning();
    return sync;
  }

  // System settings
  async getSystemSettings(): Promise<SystemSettings> {
    const [settings] = await db.select().from(systemSettings).limit(1);
    if (!settings) {
      // Create default settings if none exist
      const [newSettings] = await db.insert(systemSettings).values({
        id: "default",
        companyName: "緣點旅行社股份有限公司",
        companyPhone: "",
        companyEmail: "info@thaiwonder.tw",
        companyAddress: "台北市中正區北平東路24號6樓之7",
        licenseNumber: "交觀甲841800",
        insuranceNumber: "品保北2543",
        companyLogo: null,
      }).returning();
      return newSettings;
    }
    return settings;
  }

  async updateSystemSettings(settings: Partial<InsertSystemSettings>): Promise<SystemSettings> {
    const updateData = {
      ...settings,
      updatedAt: new Date(),
    };
    const [updatedSettings] = await db.update(systemSettings).set(updateData).where(eq(systemSettings.id, "default")).returning();
    return updatedSettings;
  }

  // Vehicle reminders
  async getOrdersForDate(date: string): Promise<Order[]> {
    // 查找主要用車日期匹配的訂單，或者多日期中包含該日期的訂單
    const allOrders = await db.select().from(orders);
    return allOrders.filter(order => {
      // 優先檢查多日期陣列（如果存在且非空）
      if (order.vehicleDates && Array.isArray(order.vehicleDates) && order.vehicleDates.length > 0) {
        return order.vehicleDates.includes(date);
      }
      
      // 回退到主要用車日期（如果存在且非空）
      if (order.vehicleDate && order.vehicleDate.trim() !== '') {
        return order.vehicleDate === date;
      }
      
      // 最後回退：如果沒有用車日期，檢查是否在行程日期範圍內
      if (order.startDate && order.endDate) {
        const orderStart = new Date(order.startDate);
        const orderEnd = new Date(order.endDate);
        const checkDate = new Date(date);
        return checkDate >= orderStart && checkDate <= orderEnd;
      }
      
      return false;
    });
  }

  async getOrdersByDate(date: string): Promise<Order[]> {
    return this.getOrdersForDate(date); // 別名方法，保持兼容性
  }

  async getOrdersForReminder(): Promise<Order[]> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    // 獲取所有未發送提醒的訂單
    const allOrders = await db.select().from(orders);
    
    // 篩選出明天有用車且未發送提醒的訂單
    return allOrders.filter(order => {
      // 檢查是否已發送提醒
      if (order.reminderSent) return false;
      
      // 優先檢查多日期陣列（如果存在且非空）
      if (order.vehicleDates && Array.isArray(order.vehicleDates) && order.vehicleDates.length > 0) {
        return order.vehicleDates.includes(tomorrowStr);
      }
      
      // 回退到主要用車日期（如果存在且非空）
      if (order.vehicleDate && order.vehicleDate.trim() !== '') {
        return order.vehicleDate === tomorrowStr;
      }
      
      // 最後回退：如果沒有用車日期，檢查是否在行程日期範圍內
      if (order.startDate && order.endDate) {
        const orderStart = new Date(order.startDate);
        const orderEnd = new Date(order.endDate);
        const checkDate = new Date(tomorrowStr);
        return checkDate >= orderStart && checkDate <= orderEnd;
      }
      
      return false;
    });
  }

  async markReminderSent(orderId: string): Promise<Order | undefined> {
    const [updatedOrder] = await db
      .update(orders)
      .set({ reminderSent: new Date() })
      .where(eq(orders.id, orderId))
      .returning();
    return updatedOrder;
  }
}

export const storage = new DatabaseStorage();
