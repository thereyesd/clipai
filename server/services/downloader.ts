import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, "../../uploads");

export interface VideoInfo {
  title: string;
  duration: number;
  thumbnail: string;
  uploader: string;
  filepath: string;
}

export async function getVideoInfo(url: string): Promise<{ title: string; duration: number; thumbnail: string; uploader: string }> {
  const { stdout } = await execFileAsync("yt-dlp", [
    "--dump-json",
    "--no-playlist",
    url,
  ]);
  const info = JSON.parse(stdout);
  return {
    title: info.title || "Video sin título",
    duration: info.duration || 0,
    thumbnail: info.thumbnail || "",
    uploader: info.uploader || "Desconocido",
  };
}

export async function downloadVideo(
  url: string,
  jobId: string,
  onProgress?: (percent: number, message: string) => void
): Promise<VideoInfo> {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const outputPath = path.join(UPLOADS_DIR, `${jobId}.%(ext)s`);

  // First get video info
  onProgress?.(5, "Obteniendo información del video...");
  const info = await getVideoInfo(url);

  onProgress?.(10, `Descargando: ${info.title}`);

  // Download video (max 1080p, prefer mp4)
  await execFileAsync("yt-dlp", [
    "--no-playlist",
    "-f", "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]/best",
    "--merge-output-format", "mp4",
    "-o", outputPath,
    "--no-warnings",
    url,
  ]);

  // Find the downloaded file
  const files = fs.readdirSync(UPLOADS_DIR).filter(f => f.startsWith(jobId));
  if (files.length === 0) {
    throw new Error("No se pudo descargar el video");
  }

  const filepath = path.join(UPLOADS_DIR, files[0]);
  onProgress?.(30, "Video descargado correctamente");

  return {
    ...info,
    filepath,
  };
}

export function cleanupFile(filepath: string): void {
  try {
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
    }
  } catch {
    // ignore cleanup errors
  }
}
