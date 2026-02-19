
import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

// Users table for authentication
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(), // Hashed password
  createdAt: timestamp("created_at").defaultNow(),
});

// Devices table for network monitoring
export const devices = pgTable("devices", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ip: text("ip").notNull(),
  mac: text("mac"),
  type: text("type").default("Generic"), // e.g., Server, Router, PC, IoT
  status: text("status").default("offline"), // online, offline, warning
  responseTime: integer("response_time"), // in ms
  uptime: text("uptime"), // e.g., "12d 4h"
  lastSeen: timestamp("last_seen").defaultNow(),
  ownerId: integer("owner_id").references(() => users.id), // Optional: link device to user
});

// Scan results (optional history)
export const scanResults = pgTable("scan_results", {
  id: serial("id").primaryKey(),
  scanTime: timestamp("scan_time").defaultNow(),
  devicesFound: integer("devices_found"),
  details: jsonb("details"), // Store raw scan data if needed
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertDeviceSchema = createInsertSchema(devices).omit({ 
  id: true, 
  lastSeen: true,
  ownerId: true 
});

// === EXPLICIT API CONTRACT TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Device = typeof devices.$inferSelect;
export type InsertDevice = z.infer<typeof insertDeviceSchema>;

// Request types
export type CreateDeviceRequest = InsertDevice;
export type UpdateDeviceRequest = Partial<InsertDevice>;

// Response types
export type DeviceResponse = Device;
export type DevicesListResponse = Device[];

// Auth types
export type LoginRequest = InsertUser;
export type RegisterRequest = InsertUser;
export type AuthResponse = { user: User; message?: string };

// Scan types
export type ScanNetworkRequest = {
  range?: string; // e.g., "192.168.1.1/24"
};

export type ScanStatusResponse = {
  scanning: boolean;
  progress: number;
  currentIp?: string;
};
