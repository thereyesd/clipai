import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { ViralMoment } from "./analyzer.js";
import { TranscriptSegment } from "./transcriber.js";
import { ClipResult } from "./jobManager.js";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUTS_DIR = path.join(__dirname, "../../outputs");

// Generate SRT subtitle content for a clip
function generateSRT(
  segments: TranscriptSegment[],
  clipStart: number,
  clipEnd: number
): string {
  const clipSegments = segments.filter(
    (s) => s.end > clipStart && s.start < clipEnd
  );

  if (clipSegments.length === 0) return "";

  let srt = "";
  let index = 1;

  for (const seg of clipSegments) {
    const relStart = Math.max(0, seg.start - clipStart);
    const relEnd = Math.min(clipEnd - clipStart, seg.end - clipStart);

    if (relEnd <= relStart) continue;

    const formatTime = (seconds: number): string => {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = Math.floor(seconds % 60);
      const ms = Math.round((seconds % 1) * 1000);
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
    };

    srt += `${index}\n`;
    srt += `${formatTime(relStart)} --> ${formatTime(relEnd)}\n`;
    srt += `${seg.text.trim()}\n\n`;
    index++;
  }

  return srt;
}

// Generate ASS subtitle file with styled subtitles (TikTok style)
function generateASS(
  segments: TranscriptSegment[],
  clipStart: number,
  clipEnd: number,
  videoWidth = 1080,
  videoHeight = 1920
): string {
  const clipSegments = segments.filter(
    (s) => s.end > clipStart && s.start < clipEnd
  );

  const fontSize = Math.round(videoHeight * 0.045);
  const marginV = Math.round(videoHeight * 0.12);

  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: ${videoWidth}
PlayResY: ${videoHeight}
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,${fontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,20,20,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const cs = Math.round((seconds % 1) * 100);
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  };

  let events = "";
  for (const seg of clipSegments) {
    const relStart = Math.max(0, seg.start - clipStart);
    const relEnd = Math.min(clipEnd - clipStart, seg.end - clipStart);
    if (relEnd <= relStart) continue;

    // Break long lines
    const text = seg.text.trim();
    const words = text.split(" ");
    const lines: string[] = [];
    let currentLine = "";
    for (const word of words) {
      if ((currentLine + " " + word).trim().length > 35) {
        if (currentLine) lines.push(currentLine.trim());
        currentLine = word;
      } else {
        currentLine = (currentLine + " " + word).trim();
      }
    }
    if (currentLine) lines.push(currentLine.trim());
    const assText = lines.join("\\N");

    events += `Dialogue: 0,${formatTime(relStart)},${formatTime(relEnd)},Default,,0,0,0,,${assText}\n`;
  }

  return header + events;
}

export async function createClip(
  videoPath: string,
  moment: ViralMoment,
  jobId: string,
  clipIndex: number,
  allSegments: TranscriptSegment[],
  onProgress?: (percent: number, message: string) => void
): Promise<ClipResult> {
  if (!fs.existsSync(OUTPUTS_DIR)) {
    fs.mkdirSync(OUTPUTS_DIR, { recursive: true });
  }

  const clipId = `${jobId}_clip${clipIndex + 1}`;
  const clipPath = path.join(OUTPUTS_DIR, `${clipId}.mp4`);
  const assPath = path.join(OUTPUTS_DIR, `${clipId}.ass`);
  const tempPath = path.join(OUTPUTS_DIR, `${clipId}_temp.mp4`);

  const duration = moment.endTime - moment.startTime;

  onProgress?.(undefined as unknown as number, `Cortando clip ${clipIndex + 1}: "${moment.title}"...`);

  // Step 1: Cut the clip
  await execFileAsync("ffmpeg", [
    "-ss", String(moment.startTime),
    "-i", videoPath,
    "-t", String(duration),
    "-c:v", "libx264",
    "-c:a", "aac",
    "-preset", "fast",
    "-crf", "23",
    "-movflags", "+faststart",
    "-y",
    tempPath,
  ]);

  // Step 2: Generate subtitles
  const assContent = generateASS(allSegments, moment.startTime, moment.endTime);
  fs.writeFileSync(assPath, assContent, "utf8");

  // Step 3: Burn subtitles into video
  if (assContent.includes("Dialogue:")) {
    await execFileAsync("ffmpeg", [
      "-i", tempPath,
      "-vf", `ass=${assPath}`,
      "-c:v", "libx264",
      "-c:a", "aac",
      "-preset", "fast",
      "-crf", "23",
      "-movflags", "+faststart",
      "-y",
      clipPath,
    ]);
    // Cleanup temp
    try { fs.unlinkSync(tempPath); } catch { /* ignore */ }
    try { fs.unlinkSync(assPath); } catch { /* ignore */ }
  } else {
    // No subtitles available, just rename temp
    fs.renameSync(tempPath, clipPath);
    try { fs.unlinkSync(assPath); } catch { /* ignore */ }
  }

  const filename = `${clipId}.mp4`;
  const url = `/clips/${filename}`;

  return {
    id: clipId,
    title: moment.title,
    startTime: moment.startTime,
    endTime: moment.endTime,
    score: moment.score,
    reason: moment.reason,
    filename,
    url,
  };
}

export async function processAllClips(
  videoPath: string,
  moments: ViralMoment[],
  jobId: string,
  allSegments: TranscriptSegment[],
  onProgress?: (percent: number, message: string) => void
): Promise<ClipResult[]> {
  const results: ClipResult[] = [];
  const progressPerClip = 20 / moments.length;

  for (let i = 0; i < moments.length; i++) {
    const baseProgress = 78 + i * progressPerClip;
    onProgress?.(Math.round(baseProgress), `Generando clip ${i + 1} de ${moments.length}...`);
    const clip = await createClip(videoPath, moments[i], jobId, i, allSegments, onProgress);
    results.push(clip);
  }

  return results;
}
