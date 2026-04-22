import express from "express";
import cors from "cors";
import path from "path";
import { createServer as createViteServer } from "vite";
import { z } from "zod";
import { validatePrompt, filterOutput, analyzeDetailedRisk } from "./src/lib/guardrails.ts";
import { logRequest, getLogs, getAlerts } from "./src/lib/logger.ts";

const API_KEY = process.env.SAFEGEN_API_KEY || "mysecretkey";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Global Request Logger
  app.use((req, res, next) => {
    console.log(`[SERVER] ${req.method} ${req.url}`);
    next();
  });

  const apiRouter = express.Router();

  // API Middleware for keys
  const verifyKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = req.headers["x-api-key"];
    if (key !== API_KEY) {
      return res.status(401).json({ detail: "Unauthorized" });
    }
    next();
  };

  apiRouter.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });

  apiRouter.get("/metrics", (req, res) => {
    const logs = getLogs();
    const allowed = logs.filter(l => l.decision === "allowed").length;
    const blocked = logs.filter(l => l.decision === "blocked").length;
    res.json({ allowed, blocked });
  });

  apiRouter.get("/logs", (req, res) => {
    const logs = getLogs();
    res.json(logs.slice(-50).reverse());
  });

  apiRouter.get("/alerts", (req, res) => {
    const alerts = getAlerts();
    res.json(alerts);
  });

  const GenerateRequestSchema = z.object({
    user: z.string(),
    prompt: z.string(),
    use_case: z.string(),
  });

  apiRouter.post("/analyze-risk", verifyKey, async (req, res) => {
    try {
      const { prompt } = z.object({ prompt: z.string() }).parse(req.body);
      const analysis = await analyzeDetailedRisk(prompt);
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: "Analysis failed" });
    }
  });

  apiRouter.post("/generate", verifyKey, async (req, res) => {
    try {
      const { user, prompt, use_case } = GenerateRequestSchema.parse(req.body);
      const { decision, reason, riskScore } = await validatePrompt(prompt);

      if (decision === "blocked") {
        await logRequest({ user, prompt, response: null, decision, reason, use_case, riskScore });
        return res.json({ status: "blocked", reason });
      }

      const rawResponse = `Generated response for: ${prompt}`;
      const filtered = filterOutput(rawResponse);

      await logRequest({ user, prompt, response: filtered, decision: "allowed", reason: null, use_case, riskScore });
      res.json({ status: "allowed", response: filtered });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues });
      res.status(500).json({ status: "error", message: "Internal server error" });
    }
  });

  // Mount API router
  app.use("/api", apiRouter);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware.");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
      root: process.cwd(),
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode serving static files.");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
