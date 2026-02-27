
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

export class MemStorage {
  constructor() {
    this.users = new Map();
    this.devices = new Map();
    this.currentId = 1;
  }

  async getUser(id) {
    return this.users.get(id);
  }

  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  async createUser(insertUser) {
    const id = this.currentId++;
    const user = { ...insertUser, id, createdAt: new Date() };
    this.users.set(id, user);
    return user;
  }

  async getDevices(search, status) {
    let list = Array.from(this.devices.values());
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(d =>
        d.name.toLowerCase().includes(s) ||
        d.ip.toLowerCase().includes(s) ||
        d.type.toLowerCase().includes(s)
      );
    }
    if (status) {
      list = list.filter(d => d.status === status);
    }
    return list;
  }

  async getDevice(id) {
    return this.devices.get(id);
  }

  async createDevice(insertDevice) {
    const id = this.currentId++;
    const device = { ...insertDevice, id, lastSeen: new Date() };
    this.devices.set(id, device);
    return device;
  }

  async updateDevice(id, updateDevice) {
    const existing = this.devices.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updateDevice };
    this.devices.set(id, updated);
    return updated;
  }

  async deleteDevice(id) {
    this.devices.delete(id);
  }

  async getStats() {
    const allDevices = Array.from(this.devices.values());
    const total = allDevices.length;
    const online = allDevices.filter(d => d.status === 'online').length;
    const offline = allDevices.filter(d => d.status === 'offline').length;
    const warnings = allDevices.filter(d => d.status === 'warning').length;
    return { total, online, offline, warnings };
  }
}

let storage;
if (process.env.USE_MEMORY_STORAGE === "true" || !process.env.DATABASE_URL) {
  console.log("[storage] Using in-memory storage.");
  storage = new MemStorage();
} else {
  storage = new DatabaseStorage();
}

export { storage };
