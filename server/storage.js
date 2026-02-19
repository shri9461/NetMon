
import { users, devices, type User, type InsertUser, type Device, type InsertDevice } from "@shared/schema";
import { db } from "./db";
import { eq, ilike, or } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: number)<User | undefined>;
  getUserByUsername(username: string)<User | undefined>;
  createUser(user)<User>;

  // Device operations
  getDevices(search?: string, status?: string)<Device[]>;
  getDevice(id: number)<Device | undefined>;
  createDevice(device)<Device>;
  updateDevice(id: number, device<InsertDevice>)<Device | undefined>;
  deleteDevice(id: number)<void>;
  
  // Stats
  getStats()<{ total: number; online: number; offline: number; warnings: number }>;
}

export class DatabaseStorage  {
  async getUser(id: number)<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string)<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser)<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getDevices(search?: string, status?: string)<Device[]> {
    let query = db.select().from(devices);
    
    if (search) {
      const searchLower = `%${search.toLowerCase()}%`;
      query.where(
        or(
          ilike(devices.name, searchLower),
          ilike(devices.ip, searchLower),
          ilike(devices.type, searchLower)
        )
      );
    }

    // Since 'where' returns a query builder, we need to chain properly.
    // However, drizzle-orm query builder is immutable-ish or chainable.
    // A better way is to build conditions array.
    
    const conditions = [];
    if (search) {
      const searchLower = `%${search.toLowerCase()}%`;
      conditions.push(or(
        ilike(devices.name, searchLower),
        ilike(devices.ip, searchLower),
        ilike(devices.type, searchLower)
      ));
    }
    
    if (status) {
      conditions.push(eq(devices.status, status));
    }

    if (conditions.length > 0) {
      // @ts-ignore - simple condition combining
      return await db.select().from(devices).where(...conditions);
    }
    
    return await db.select().from(devices);
  }

  async getDevice(id: number)<Device | undefined> {
    const [device] = await db.select().from(devices).where(eq(devices.id, id));
    return device;
  }

  async createDevice(insertDevice)<Device> {
    const [device] = await db.insert(devices).values(insertDevice).returning();
    return device;
  }

  async updateDevice(id: number, updateDevice<InsertDevice>)<Device | undefined> {
    const [device] = await db
      .update(devices)
      .set(updateDevice)
      .where(eq(devices.id, id))
      .returning();
    return device;
  }

  async deleteDevice(id: number)<void> {
    await db.delete(devices).where(eq(devices.id, id));
  }

  async getStats()<{ total: number; online: number; offline: number; warnings: number }> {
    const allDevices = await db.select().from(devices);
    const total = allDevices.length;
    const online = allDevices.filter(d => d.status === 'online').length;
    const offline = allDevices.filter(d => d.status === 'offline').length;
    const warnings = allDevices.filter(d => d.status === 'warning').length;
    
    return { total, online, offline, warnings };
  }
}

export const storage = new DatabaseStorage();
