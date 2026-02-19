
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertUserSchema, insertDeviceSchema } from "@shared/schema";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePassword(stored: string, supplied: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Session setup
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
      },
    })
  );

  // Authentication Middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // Auth Routes
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const { username, password } = insertUserSchema.parse(req.body);
      const existingUser = await storage.getUserByUsername(username);
      
      if (existingUser) {
        return res.status(409).json({ message: "Username already exists" });
      }

      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({ username, password: hashedPassword });
      
      req.session.userId = user.id;
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const { username, password } = insertUserSchema.parse(req.body);
      const user = await storage.getUserByUsername(username);

      if (!user || !(await comparePassword(user.password, password))) {
        return res.status(401).json({ message: "Invalid username or password" });
      }

      req.session.userId = user.id;
      res.json(user);
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json({ message: "User not found" });
    res.json(user);
  });

  // Device Routes
  app.get(api.devices.list.path, requireAuth, async (req, res) => {
    const search = req.query.search as string | undefined;
    const status = req.query.status as string | undefined;
    const devices = await storage.getDevices(search, status);
    res.json(devices);
  });

  app.get(api.devices.get.path, requireAuth, async (req, res) => {
    const device = await storage.getDevice(Number(req.params.id));
    if (!device) return res.status(404).json({ message: "Device not found" });
    res.json(device);
  });

  app.post(api.devices.create.path, requireAuth, async (req, res) => {
    try {
      const input = insertDeviceSchema.parse(req.body);
      const device = await storage.createDevice(input);
      res.status(201).json(device);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.put(api.devices.update.path, requireAuth, async (req, res) => {
    try {
      const input = insertDeviceSchema.partial().parse(req.body);
      const device = await storage.updateDevice(Number(req.params.id), input);
      if (!device) return res.status(404).json({ message: "Device not found" });
      res.json(device);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.delete(api.devices.delete.path, requireAuth, async (req, res) => {
    await storage.deleteDevice(Number(req.params.id));
    res.status(204).send();
  });

  // Mock Network Scan
  app.post(api.devices.scan.path, requireAuth, async (req, res) => {
    // Simulate finding devices
    const mockDevices = [
      { name: "Router Gateway", ip: "192.168.1.1", mac: "00:11:22:33:44:55", type: "Router", status: "online", responseTime: 2, uptime: "30d" },
      { name: "Office Printer", ip: "192.168.1.105", mac: "AA:BB:CC:DD:EE:FF", type: "Printer", status: "online", responseTime: 15, uptime: "2d" },
      { name: "Unknown Device", ip: "192.168.1.112", mac: "12:34:56:78:90:AB", type: "Generic", status: "offline", responseTime: 0, uptime: "0d" },
      { name: "Backup Server", ip: "192.168.1.200", mac: "DE:AD:BE:EF:CA:FE", type: "Server", status: "warning", responseTime: 500, uptime: "150d" },
    ];

    // Add mock devices to DB if they don't exist (by IP)
    // For simplicity, we just add them. In real app, check existence.
    let count = 0;
    for (const d of mockDevices) {
      // Check if IP exists
      const existing = await storage.getDevices(d.ip);
      if (existing.length === 0) {
        await storage.createDevice(d);
        count++;
      }
    }

    res.json({ message: "Scan completed", devicesFound: count });
  });

  app.get(api.stats.get.path, requireAuth, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  // Seed initial data if empty
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const devices = await storage.getDevices();
  if (devices.length === 0) {
    console.log("Seeding database with initial devices...");
    await storage.createDevice({
      name: "Main Firewall",
      ip: "192.168.1.1",
      mac: "00:00:5E:00:53:AF",
      type: "Firewall",
      status: "online",
      responseTime: 4,
      uptime: "45d 12h"
    });
    await storage.createDevice({
      name: "Switch - 2nd Floor",
      ip: "192.168.1.2",
      mac: "00:00:5E:00:53:B1",
      type: "Switch",
      status: "online",
      responseTime: 2,
      uptime: "45d 12h"
    });
    await storage.createDevice({
      name: "Dev Server",
      ip: "192.168.1.10",
      mac: "00:00:5E:00:53:C2",
      type: "Server",
      status: "warning",
      responseTime: 250,
      uptime: "12h"
    });
    await storage.createDevice({
      name: "Guest WiFi AP",
      ip: "192.168.1.20",
      mac: "00:00:5E:00:53:D3",
      type: "Access Point",
      status: "offline",
      responseTime: 0,
      uptime: "0h"
    });
  }
}
