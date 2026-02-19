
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
