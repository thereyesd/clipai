import OpenAI from "openai";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface TranscriptResult {
  fullText: string;
  segments: TranscriptSegment[];
  language: string;
}

function getOpenAI(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY no configurada");
  return new OpenAI({ apiKey });
}

// Extract audio from video for Whisper (max 25MB limit)
async function extractAudio(videoPath: string, jobId: string): Promise<string> {
  const audioPath = path.join(path.dirname(videoPath), `${jobId}_audio.mp3`);

  await execFileAsync("ffmpeg", [
    "-i", videoPath,
    "-vn",
    "-ar", "16000",
    "-ac", "1",
    "-b:a", "64k",
    "-y",
    audioPath,
  ]);

  return audioPath;
}

// Check file size and compress if needed
async function compressAudioIfNeeded(audioPath: string): Promise<string> {
  const stats = fs.statSync(audioPath);
  const sizeMB = stats.size / (1024 * 1024);

  if (sizeMB <= 24) return audioPath;

  // Compress further
  const compressedPath = audioPath.replace(".mp3", "_compressed.mp3");
  await execFileAsync("ffmpeg", [
    "-i", audioPath,
    "-ar", "16000",
    "-ac", "1",
    "-b:a", "32k",
    "-y",
    compressedPath,
  ]);

  fs.unlinkSync(audioPath);
  return compressedPath;
}

export async function transcribeVideo(
  videoPath: string,
  jobId: string,
  onProgress?: (percent: number, message: string) => void
): Promise<TranscriptResult> {
  const openai = getOpenAI();

  onProgress?.(35, "Extrayendo audio del video...");
  let audioPath = await extractAudio(videoPath, jobId);

  onProgress?.(40, "Preparando audio para transcripción...");
  audioPath = await compressAudioIfNeeded(audioPath);

  onProgress?.(45, "Transcribiendo con Whisper AI...");

  const audioStream = fs.createReadStream(audioPath);

  const response = await openai.audio.transcriptions.create({
    file: audioStream,
    model: "whisper-1",
    response_format: "verbose_json",
    timestamp_granularities: ["segment"],
  });

  // Cleanup audio file
  try { fs.unlinkSync(audioPath); } catch { /* ignore */ }

  onProgress?.(60, "Transcripción completada");

  const segments: TranscriptSegment[] = (response.segments || []).map((s: { start: number; end: number; text: string }) => ({
    start: s.start,
    end: s.end,
    text: s.text.trim(),
  }));

  return {
    fullText: response.text || "",
    segments,
    language: response.language || "es",
  };
}
