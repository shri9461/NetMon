
import { users, devices } from "../shared/schema.js";
import { db } from "./db.js";
import { eq, ilike, or } from "drizzle-orm";

export class DatabaseStorage {
  async getUser(id) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username) {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser) {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getDevices(search, status) {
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

    let query = db.select().from(devices);
    if (conditions.length > 0) {
      query = query.where(...conditions);
    }
    
    return await query;
  }

  async getDevice(id) {
    const [device] = await db.select().from(devices).where(eq(devices.id, id));
    return device;
  }

  async createDevice(insertDevice) {
    const [device] = await db.insert(devices).values(insertDevice).returning();
    return device;
  }

  async updateDevice(id, updateDevice) {
    const [device] = await db
      .update(devices)
      .set(updateDevice)
      .where(eq(devices.id, id))
      .returning();
    return device;
  }

  async deleteDevice(id) {
    await db.delete(devices).where(eq(devices.id, id));
  }

  async getStats() {
    const allDevices = await db.select().from(devices);
    const total = allDevices.length;
    const online = allDevices.filter(d => d.status === 'online').length;
    const offline = allDevices.filter(d => d.status === 'offline').length;
    const warnings = allDevices.filter(d => d.status === 'warning').length;
    
    return { total, online, offline, warnings };
  }
}

export const storage = new DatabaseStorage();
