import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { clipRouter } from "./routes/clips.js";
import { jobRouter } from "./routes/jobs.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve generated clips as static files
app.use("/clips", express.static(path.join(__dirname, "../outputs")));

// API routes
app.use("/api/clips", clipRouter);
app.use("/api/jobs", jobRouter);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 ClipAI server running on http://localhost:${PORT}`);
});

export default app;
