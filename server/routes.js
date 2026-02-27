
import { storage } from "./storage.js";
import { scanNetwork, getLocalSubnetRange } from "./scanner.js";
import { api } from "../shared/routes.js";
import { z } from "zod";
import { insertUserSchema, insertDeviceSchema } from "../shared/schema.js";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePassword(stored, supplied) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = await scryptAsync(supplied, salt, 64);
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export async function registerRoutes(httpServer, app) {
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

  const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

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

  app.get(api.devices.list.path, requireAuth, async (req, res) => {
    const { search, status } = req.query;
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

  app.post(api.devices.scan.path, requireAuth, async (req, res) => {
    try {
      console.log("[express] Starting network scan...");
      const range = getLocalSubnetRange();
      const discoveredDevices = await scanNetwork(range);

      let count = 0;
      for (const d of discoveredDevices) {
        const existing = await storage.getDevices(d.ip);
        if (existing.length === 0) {
          await storage.createDevice(d);
          count++;
        }
      }

      res.json({ message: "Scan completed", devicesFound: count });
    } catch (error) {
      console.error(`[express] Scan failed: ${error.message}`);
      res.status(500).json({ message: "Internal server error during scan", error: error.message });
    }
  });

  app.get(api.stats.get.path, requireAuth, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const devicesList = await storage.getDevices();
  if (devicesList.length === 0) {
    console.log("Seeding database with initial devices and admin user...");

    // Seed admin user
    const existingAdmin = await storage.getUserByUsername("admin");
    if (!existingAdmin) {
      const hashedPassword = await hashPassword("password123");
      await storage.createUser({
        username: "admin",
        password: hashedPassword
      });
      console.log("[seed] Created default admin user: admin / password123");
    }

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
