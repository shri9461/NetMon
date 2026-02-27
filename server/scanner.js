import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import os from "os";

const execAsync = promisify(exec);

const DEFAULT_IPSCAN_PATH = os.platform() === "win32" 
    ? "C:\\Program Files\\Angry IP Scanner\\ipscan.exe"
    : "/Applications/Angry IP Scanner.app/Contents/MacOS/ipscan-macArm64-3.9.3.jar";
const IPSCAN_PATH = process.env.IPSCAN_PATH || DEFAULT_IPSCAN_PATH;

/**
 * Runs a network scan using Angry IP Scanner CLI.
 * @param {Object} rangeObj - { start, end }
 * @returns {Promise<Array>} List of discovered devices
 */
export async function scanNetwork(rangeObj) {
    const tempFile = path.join(os.tmpdir(), `scan_${Date.now()}.csv`);
    const { start, end } = rangeObj;

    try {
        let command;
        if (IPSCAN_PATH.endsWith(".jar")) {
            command = `java --add-opens java.base/java.net=ALL-UNNAMED -XstartOnFirstThread -jar "${IPSCAN_PATH}" -s -q -f:range ${start} ${end} -o "${tempFile}"`;
        } else {
            // Assume it's an executable (e.g., .exe on Windows)
            command = `"${IPSCAN_PATH}" -s -q -f:range ${start} ${end} -o "${tempFile}"`;
        }

        console.log(`[scanner] Running: ${command}`);
        const { stdout, stderr } = await execAsync(command);

        if (stderr) {
            console.warn(`[scanner] Execution warning/info: ${stderr}`);
        }

        // Check if file exists before parsing
        try {
            await fs.access(tempFile);
        } catch (e) {
            throw new Error(`Output file not created. Scan may have failed or was interrupted. Command output: ${stdout}`);
        }

        const results = await parseOutputFile(tempFile);
        console.log(`[scanner] Discovered ${results.length} active devices.`);
        return results;
    } catch (error) {
        console.error(`[scanner] Scan failed: ${error.message}`);
        throw error;
    } finally {
        try {
            await fs.unlink(tempFile);
        } catch (e) {
            // Ignore cleanup errors
        }
    }
}

/**
 * Parses the CSV output from Angry IP Scanner.
 * @param {string} filePath 
 */
async function parseOutputFile(filePath) {
    const content = await fs.readFile(filePath, "utf-8");
    const lines = content.split("\n");
    const devices = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.startsWith("#")) continue;

        // Default CSV format: IP, Ping, Hostname, Ports
        const parts = line.split(",").map(val => val?.replace(/"/g, "").trim());
        const [ip, ping, hostname] = parts;

        // Angry IP marks dead hosts with "[n/a]" or "Dead"
        if (ip && ping && ping !== "[n/a]" && !ping.toLowerCase().includes("dead")) {
            devices.push({
                ip,
                name: hostname || "Unknown Device",
                status: "online",
                responseTime: parseInt(ping) || 0,
                type: detectDeviceType(hostname, ip),
                mac: "Unknown",
                lastSeen: new Date()
            });
        }
    }

    return devices;
}

function detectDeviceType(hostname, ip) {
    const name = (hostname || "").toLowerCase();
    if (name.includes("router") || ip.endsWith(".1")) return "Router";
    if (name.includes("print")) return "Printer";
    if (name.includes("server")) return "Server";
    if (name.includes("iphone") || name.includes("phone") || name.includes("android")) return "Mobile";
    return "Generic";
}

/**
 * Helper to detect local subnet range.
 */
export function getLocalSubnetRange() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === "IPv4" && !iface.internal) {
                const parts = iface.address.split(".");
                const base = parts.slice(0, 3).join(".");
                return {
                    start: `${base}.1`,
                    end: `${base}.254`
                };
            }
        }
    }
    return { start: "192.168.1.1", end: "192.168.1.254" };
}
