import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Orders table
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`'TW' || extract(year from now()) || lpad(extract(month from now())::text, 2, '0') || lpad(extract(day from now())::text, 2, '0') || lpad(floor(random() * 1000)::text, 3, '0')`),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email").notNull(),
  passengerCount: integer("passenger_count").notNull(),
  tripName: text("trip_name").notNull(),
  tripCode: text("trip_code").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  costPrice: decimal("cost_price", { precision: 10, scale: 2 }).notNull(),
  sellingPrice: decimal("selling_price", { precision: 10, scale: 2 }).notNull(),
  profit: decimal("profit", { precision: 10, scale: 2 }).notNull(),
  profitMargin: decimal("profit_margin", { precision: 5, scale: 2 }).notNull(),
  status: text("status").notNull().default("待確認"),
  terms: text("terms").default(""),
  notes: text("notes").default(""),
  source: text("source").notNull().default("網站"),
  createdBy: text("created_by").notNull().default("系統"),
  region: text("region"),
  customerNotes: text("customer_notes").default(""),
  internalNotes: text("internal_notes").default(""),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Trips table for predefined trip packages
export const trips = pgTable("trips", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
});

// Customers table - using email as unique identifier
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Google Sheets sync log
export const sheetsSync = pgTable("sheets_sync", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lastSync: timestamp("last_sync").defaultNow(),
  status: text("status").notNull(),
  errorMessage: text("error_message"),
});

// System settings
export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: text("company_name").notNull().default("泰玩客旅行社"),
  companyPhone: text("company_phone").notNull().default("(02) 1234-5678"),
  companyEmail: text("company_email").notNull().default("info@thai-player.com"),
  companyAddress: text("company_address").notNull().default("台北市信義區信義路五段7號"),
  licenseNumber: text("license_number").notNull().default("交觀甲 12345 號"),
  insuranceNumber: text("insurance_number").notNull().default("品保北 54321 號"),
  companyLogo: text("company_logo"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Confirmation templates
export const confirmationTemplates = pgTable("confirmation_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  htmlTemplate: text("html_template").notNull(),
  cssStyles: text("css_styles"),
  isDefault: integer("is_default").default(0),
  isActive: integer("is_active").default(1),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  profit: true,
  profitMargin: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTripSchema = createInsertSchema(trips).omit({
  id: true,
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSystemSettingsSchema = createInsertSchema(systemSettings).omit({
  id: true,
  updatedAt: true,
}).extend({
  companyLogo: z.string().optional(),
});

export const insertConfirmationTemplateSchema = createInsertSchema(confirmationTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type InsertTrip = z.infer<typeof insertTripSchema>;
export type TripData = InsertTrip;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type SheetsSync = typeof sheetsSync.$inferSelect;
export type SystemSettings = typeof systemSettings.$inferSelect;
export type InsertSystemSettings = z.infer<typeof insertSystemSettingsSchema>;
export type SystemSettingsData = InsertSystemSettings;
export type ConfirmationTemplate = typeof confirmationTemplates.$inferSelect;
export type InsertConfirmationTemplate = z.infer<typeof insertConfirmationTemplateSchema>;
