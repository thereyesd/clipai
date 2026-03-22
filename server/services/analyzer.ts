import OpenAI from "openai";
import { TranscriptResult, TranscriptSegment } from "./transcriber.js";

export interface ViralMoment {
  startTime: number;
  endTime: number;
  score: number; // 0-100
  reason: string;
  title: string;
  segments: TranscriptSegment[];
}

function getOpenAI(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY no configurada");
  return new OpenAI({ apiKey });
}

// Group segments into windows of ~30 seconds
function buildWindows(
  segments: TranscriptSegment[],
  windowSize = 30,
  stepSize = 15
): { start: number; end: number; segments: TranscriptSegment[]; text: string }[] {
  if (segments.length === 0) return [];

  const totalDuration = segments[segments.length - 1].end;
  const windows: { start: number; end: number; segments: TranscriptSegment[]; text: string }[] = [];

  for (let start = 0; start < totalDuration - windowSize / 2; start += stepSize) {
    const end = start + windowSize;
    const windowSegs = segments.filter(
      (s) => s.start >= start - 2 && s.end <= end + 2
    );
    if (windowSegs.length === 0) continue;

    const text = windowSegs.map((s) => s.text).join(" ");
    windows.push({ start, end: Math.min(end, totalDuration), segments: windowSegs, text });
  }

  return windows;
}

export async function analyzeViralMoments(
  transcript: TranscriptResult,
  videoDuration: number,
  videoTitle: string,
  maxClips = 5,
  onProgress?: (percent: number, message: string) => void
): Promise<ViralMoment[]> {
  const openai = getOpenAI();

  onProgress?.(62, "Analizando momentos virales con IA...");

  // Build a condensed transcript with timestamps for GPT
  const windows = buildWindows(transcript.segments, 30, 15);

  if (windows.length === 0) {
    // Fallback: divide video into equal parts
    const clipCount = Math.min(maxClips, Math.floor(videoDuration / 30));
    const fallback: ViralMoment[] = [];
    for (let i = 0; i < clipCount; i++) {
      const start = i * (videoDuration / clipCount);
      const end = Math.min(start + 30, videoDuration);
      fallback.push({
        startTime: Math.round(start),
        endTime: Math.round(end),
        score: 70 - i * 5,
        reason: "Segmento seleccionado automáticamente",
        title: `Clip ${i + 1}`,
        segments: [],
      });
    }
    return fallback;
  }

  // Prepare compact transcript for GPT (max ~3000 tokens)
  const transcriptForGPT = windows
    .slice(0, 60)
    .map((w, i) => `[${i}] ${Math.round(w.start)}s-${Math.round(w.end)}s: ${w.text.slice(0, 200)}`)
    .join("\n");

  const prompt = `Eres un experto en contenido viral para TikTok, Instagram Reels y YouTube Shorts.

Analiza esta transcripción del video "${videoTitle}" y selecciona los ${maxClips} mejores momentos para crear clips virales de ~30 segundos.

TRANSCRIPCIÓN (formato [índice] inicio-fin: texto):
${transcriptForGPT}

Criterios para seleccionar momentos virales:
- Momentos de alta emoción (risas, sorpresa, enojo, euforia)
- Revelaciones o información impactante
- Frases memorables o citas poderosas
- Momentos de tensión o conflicto
- Historias con inicio, desarrollo y conclusión clara
- Contenido educativo o de valor inmediato
- Momentos graciosos o entretenidos

Responde ÚNICAMENTE con un JSON válido (sin markdown) con este formato exacto:
{
  "moments": [
    {
      "windowIndex": 0,
      "score": 95,
      "title": "Título corto y atractivo para el clip",
      "reason": "Por qué este momento es viral (1-2 oraciones)"
    }
  ]
}

Selecciona exactamente ${maxClips} momentos, ordenados de mayor a menor score. No repitas ventanas de tiempo que se solapen.`;

  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_tokens: 1000,
  });

  onProgress?.(75, "Momentos virales identificados");

  const content = response.choices[0]?.message?.content || "{}";

  let parsed: { moments: { windowIndex: number; score: number; title: string; reason: string }[] };
  try {
    parsed = JSON.parse(content);
  } catch {
    // Try to extract JSON from response
    const match = content.match(/\{[\s\S]*\}/);
    if (match) {
      parsed = JSON.parse(match[0]);
    } else {
      parsed = { moments: [] };
    }
  }

  const viralMoments: ViralMoment[] = [];
  const usedWindows = new Set<number>();

  for (const moment of (parsed.moments || []).slice(0, maxClips)) {
    const idx = moment.windowIndex;
    if (idx < 0 || idx >= windows.length) continue;

    // Avoid overlapping windows
    let overlaps = false;
    for (const usedIdx of usedWindows) {
      const used = windows[usedIdx];
      const current = windows[idx];
      if (Math.abs(used.start - current.start) < 20) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    usedWindows.add(idx);
    const window = windows[idx];

    // Adjust to exactly 30 seconds, centered on the window
    const duration = window.end - window.start;
    let startTime = window.start;
    let endTime = window.end;

    if (duration < 28) {
      // Extend to 30s
      const extra = 30 - duration;
      startTime = Math.max(0, startTime - extra / 2);
      endTime = Math.min(videoDuration, startTime + 30);
    } else if (duration > 32) {
      endTime = startTime + 30;
    }

    viralMoments.push({
      startTime: Math.round(startTime),
      endTime: Math.round(endTime),
      score: moment.score || 80,
      reason: moment.reason || "Momento de alto impacto",
      title: moment.title || `Clip ${viralMoments.length + 1}`,
      segments: window.segments,
    });
  }

  // If we got fewer than requested, add fallback clips
  if (viralMoments.length < maxClips && windows.length > viralMoments.length) {
    for (const window of windows) {
      if (viralMoments.length >= maxClips) break;
      const alreadyUsed = viralMoments.some(
        (m) => Math.abs(m.startTime - window.start) < 20
      );
      if (!alreadyUsed) {
        viralMoments.push({
          startTime: Math.round(window.start),
          endTime: Math.round(Math.min(window.start + 30, videoDuration)),
          score: 60,
          reason: "Segmento seleccionado automáticamente",
          title: `Clip ${viralMoments.length + 1}`,
          segments: window.segments,
        });
      }
    }
  }

  return viralMoments.sort((a, b) => b.score - a.score);
}
