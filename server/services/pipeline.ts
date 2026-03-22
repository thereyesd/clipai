import { downloadVideo, cleanupFile } from "./downloader.js";
import { transcribeVideo } from "./transcriber.js";
import { analyzeViralMoments } from "./analyzer.js";
import { processAllClips } from "./clipper.js";
import { updateJob, getJob } from "./jobManager.js";

export async function runPipeline(jobId: string, url: string, maxClips = 5): Promise<void> {
  let videoPath: string | null = null;

  try {
    // ─── Phase 1: Download ───────────────────────────────────────────
    updateJob(jobId, {
      status: "downloading",
      progress: 5,
      message: "Descargando video...",
    });

    const videoInfo = await downloadVideo(url, jobId, (progress, message) => {
      updateJob(jobId, { progress, message });
    });

    videoPath = videoInfo.filepath;

    updateJob(jobId, {
      videoTitle: videoInfo.title,
      videoDuration: videoInfo.duration,
      progress: 30,
      message: "Video descargado. Iniciando transcripción...",
    });

    // ─── Phase 2: Transcribe ─────────────────────────────────────────
    updateJob(jobId, {
      status: "transcribing",
      progress: 35,
      message: "Transcribiendo audio con Whisper AI...",
    });

    const transcript = await transcribeVideo(videoPath, jobId, (progress, message) => {
      updateJob(jobId, { progress, message });
    });

    updateJob(jobId, {
      progress: 60,
      message: "Transcripción completa. Analizando momentos virales...",
    });

    // ─── Phase 3: Analyze ────────────────────────────────────────────
    updateJob(jobId, {
      status: "analyzing",
      progress: 62,
      message: "Detectando los mejores momentos con IA...",
    });

    const moments = await analyzeViralMoments(
      transcript,
      videoInfo.duration,
      videoInfo.title,
      maxClips,
      (progress, message) => {
        updateJob(jobId, { progress, message });
      }
    );

    updateJob(jobId, {
      totalClips: moments.length,
      progress: 76,
      message: `${moments.length} momentos virales detectados. Generando clips...`,
    });

    // ─── Phase 4: Clip ───────────────────────────────────────────────
    updateJob(jobId, {
      status: "clipping",
      progress: 78,
      message: "Cortando clips y añadiendo subtítulos...",
    });

    const clips = await processAllClips(
      videoPath,
      moments,
      jobId,
      transcript.segments,
      (progress, message) => {
        const currentJob = getJob(jobId);
        if (currentJob) {
          updateJob(jobId, {
            progress: progress || currentJob.progress,
            message,
          });
        }
      }
    );

    // ─── Done ────────────────────────────────────────────────────────
    updateJob(jobId, {
      status: "done",
      progress: 100,
      message: `¡Listo! Se generaron ${clips.length} clips virales.`,
      clips,
    });

  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Error desconocido";
    console.error(`[Pipeline] Job ${jobId} failed:`, errMsg);
    updateJob(jobId, {
      status: "error",
      progress: 0,
      message: "Error en el procesamiento",
      error: errMsg,
    });
  } finally {
    // Cleanup source video to save disk space
    if (videoPath) {
      cleanupFile(videoPath);
    }
  }
}
