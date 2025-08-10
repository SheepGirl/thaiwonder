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
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Trips table for predefined trip packages
export const trips = pgTable("trips", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  baseCost: decimal("base_cost", { precision: 10, scale: 2 }).notNull(),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull(),
  duration: integer("duration").notNull(),
  destination: text("destination").notNull(),
});

// Google Sheets sync log
export const sheetsSync = pgTable("sheets_sync", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lastSync: timestamp("last_sync").defaultNow(),
  status: text("status").notNull(),
  errorMessage: text("error_message"),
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

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type InsertTrip = z.infer<typeof insertTripSchema>;
export type SheetsSync = typeof sheetsSync.$inferSelect;
