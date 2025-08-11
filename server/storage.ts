import { type Order, type Trip, type Customer, type InsertOrder, type InsertTrip, type InsertCustomer, type SheetsSync, type SystemSettings, type InsertSystemSettings, type ConfirmationTemplate, type InsertConfirmationTemplate } from "@shared/schema";
import { randomUUID } from "crypto";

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

  // Templates
  createTemplate(data: InsertConfirmationTemplate): Promise<ConfirmationTemplate>;
  getTemplate(id: string): Promise<ConfirmationTemplate | undefined>;
  getAllTemplates(): Promise<ConfirmationTemplate[]>;
  updateTemplate(id: string, data: Partial<ConfirmationTemplate>): Promise<ConfirmationTemplate | undefined>;
  deleteTemplate(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private orders: Map<string, Order>;
  private trips: Map<string, Trip>;
  private customers: Map<string, Customer>;
  private templates: Map<string, ConfirmationTemplate>;
  private lastSync: SheetsSync | undefined;
  private systemSettings: SystemSettings;

  constructor() {
    this.orders = new Map();
    this.trips = new Map();
    this.customers = new Map();
    this.templates = new Map();
    
    // Initialize with default system settings
    this.systemSettings = {
      id: "default",
      companyName: "泰玩客旅行社",
      companyPhone: "(02) 1234-5678",
      companyEmail: "info@thai-player.com",
      companyAddress: "台北市信義區信義路五段7號",
      licenseNumber: "交觀甲 12345 號",
      insuranceNumber: "品保北 54321 號",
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
        name: "韓國首爾四日遊",
        code: "KR-SEL-4D",
        basePrice: "42000.00",
        description: "精彩的韓國首爾四日遊，包含明洞、東大門、梨花女子大學等知名景點"
      },
      {
        id: "2", 
        name: "日本關西五日遊",
        code: "JP-KAN-5D",
        basePrice: "55000.00",
        description: "探索日本關西地區，大阪、京都、奈良的經典行程"
      },
      {
        id: "3",
        name: "泰國曼谷六日遊", 
        code: "TH-BKK-6D",
        basePrice: "38000.00",
        description: "泰國曼谷精華遊，包含大皇宮、水上市場、夜市等熱門景點"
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
      status: insertOrder.status || "pending",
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
    const trip: Trip = { ...insertTrip, id };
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

  // Template methods
  async createTemplate(data: InsertConfirmationTemplate): Promise<ConfirmationTemplate> {
    const id = randomUUID();
    const template: ConfirmationTemplate = { 
      ...data, 
      id,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.templates.set(id, template);
    return template;
  }

  async getTemplate(id: string): Promise<ConfirmationTemplate | undefined> {
    return this.templates.get(id);
  }

  async getAllTemplates(): Promise<ConfirmationTemplate[]> {
    return Array.from(this.templates.values());
  }

  async updateTemplate(id: string, data: Partial<ConfirmationTemplate>): Promise<ConfirmationTemplate | undefined> {
    const existing = this.templates.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...data, updatedAt: new Date() };
    this.templates.set(id, updated);
    return updated;
  }

  async deleteTemplate(id: string): Promise<boolean> {
    return this.templates.delete(id);
  }
}

export const storage = new MemStorage();
