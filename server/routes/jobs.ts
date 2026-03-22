import { Router } from "express";
import { getJob, getAllJobs, deleteJob } from "../services/jobManager.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUTS_DIR = path.join(__dirname, "../../outputs");

export const jobRouter = Router();

// GET /api/jobs/:id — Get job status
jobRouter.get("/:id", (req, res) => {
  const job = getJob(req.params.id);
  if (!job) {
    return res.status(404).json({ error: "Job no encontrado" });
  }
  return res.json(job);
});

// GET /api/jobs — Get all jobs (recent history)
jobRouter.get("/", (_req, res) => {
  const jobs = getAllJobs().slice(0, 20);
  return res.json(jobs);
});

// DELETE /api/jobs/:id — Delete job and its clips
jobRouter.delete("/:id", (req, res) => {
  const jobId = req.params.id;
  const job = getJob(jobId);

  if (!job) {
    return res.status(404).json({ error: "Job no encontrado" });
  }

  // Delete clip files
  for (const clip of job.clips) {
    const clipPath = path.join(OUTPUTS_DIR, clip.filename);
    try {
      if (fs.existsSync(clipPath)) fs.unlinkSync(clipPath);
    } catch { /* ignore */ }
  }

  deleteJob(jobId);
  return res.json({ success: true });
});
