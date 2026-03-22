import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { createJob } from "../services/jobManager.js";
import { runPipeline } from "../services/pipeline.js";

export const clipRouter = Router();

// POST /api/clips/process
// Body: { url: string, maxClips?: number }
clipRouter.post("/process", async (req, res) => {
  const { url, maxClips = 5 } = req.body;

  if (!url || typeof url !== "string") {
    return res.status(400).json({ error: "URL del video requerida" });
  }

  // Validate URL format
  try {
    new URL(url);
  } catch {
    return res.status(400).json({ error: "URL inválida" });
  }

  // Check supported platforms
  const supportedDomains = [
    "youtube.com", "youtu.be", "twitch.tv",
    "tiktok.com", "instagram.com", "twitter.com",
    "x.com", "kick.com", "facebook.com",
    "dailymotion.com", "vimeo.com",
  ];
  const urlObj = new URL(url);
  const isSupported = supportedDomains.some(d => urlObj.hostname.includes(d));

  if (!isSupported) {
    return res.status(400).json({
      error: "Plataforma no soportada. Usa YouTube, Twitch, TikTok, Instagram, Twitter/X, Kick, Vimeo o Dailymotion."
    });
  }

  // Check OpenAI API key
  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error: "OPENAI_API_KEY no configurada. Configura tu API key de OpenAI para usar esta herramienta."
    });
  }

  const jobId = uuidv4();
  const clipsCount = Math.min(Math.max(1, Number(maxClips) || 5), 10);

  createJob(jobId, url);

  // Run pipeline in background (don't await)
  runPipeline(jobId, url, clipsCount).catch(console.error);

  return res.json({ jobId, message: "Procesamiento iniciado" });
});
