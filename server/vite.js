
import { createServer as createViteServer, createLogger } from "vite";
import viteConfig from "../vite.config.js";
import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";

const viteLogger = createLogger();

export async function setupVite(server, app) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server, path: "/vite-hmr" },
    allowedHosts: true,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);

  app.use((req, res, next) => {
    const url = req.originalUrl;
    
    // Skip Vite rendering for API routes
    if (url.startsWith("/api")) {
      return next();
    }

    const clientTemplate = path.resolve(
      process.cwd(),
      "client",
      "index.html",
    );

    fs.promises.readFile(clientTemplate, "utf-8")
      .then(async (template) => {
        template = template.replace(
          /src="\/src\/main\.(tsx|jsx)"/,
          `src="/src/main.jsx?v=${nanoid()}"`,
        );
        const page = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(page);
      })
      .catch((e) => {
        vite.ssrFixStacktrace(e);
        next(e);
      });
  });
}
