import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft, Download, Scissors, CheckCircle2, AlertCircle,
  Clock, Zap, Star, Play, RefreshCw, Copy, Check, X,
  TrendingUp, FileVideo, ChevronDown, ChevronUp
} from "lucide-react";
import type { ProcessJob } from "../App";

interface ClipResult {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
  score: number;
  reason: string;
  filename: string;
  url: string;
}

interface Job {
  id: string;
  url: string;
  status: "queued" | "downloading" | "transcribing" | "analyzing" | "clipping" | "done" | "error";
  progress: number;
  message: string;
  clips: ClipResult[];
  error?: string;
  videoTitle?: string;
  videoDuration?: number;
}

interface ProcessPageProps {
  job: ProcessJob;
  onBack: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  queued: "En cola",
  downloading: "Descargando video",
  transcribing: "Transcribiendo audio con Whisper",
  analyzing: "Analizando momentos virales con GPT-4",
  clipping: "Generando clips con FFmpeg",
  done: "¡Completado!",
  error: "Error",
};

const STATUS_STEPS = ["downloading", "transcribing", "analyzing", "clipping", "done"];
const STATUS_ICONS: Record<string, string> = {
  downloading: "⬇️",
  transcribing: "🎙️",
  analyzing: "🧠",
  clipping: "✂️",
  done: "✅",
};

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function VideoModal({ clip, onClose }: { clip: ClipResult; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)" }}
      onClick={onClose}>
      <div
        className="relative w-full max-w-2xl rounded-2xl overflow-hidden border border-white/10"
        style={{ backgroundColor: "var(--surface)" }}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <div className="flex-1 min-w-0 mr-4">
            <div className="text-sm font-semibold text-white truncate">{clip.title}</div>
            <div className="text-xs text-zinc-500 mt-0.5">
              {formatTime(clip.startTime)} → {formatTime(clip.endTime)} · {clip.endTime - clip.startTime}s
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors flex-shrink-0">
            <X size={18} />
          </button>
        </div>
        <video
          src={clip.url}
          controls
          autoPlay
          className="w-full"
          style={{ maxHeight: "60vh" }}
        />
        <div className="px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <TrendingUp size={14} className="text-green-400" />
            Score viral: <span className="font-bold text-green-400">{clip.score}/100</span>
          </div>
          <a
            href={clip.url}
            download={clip.filename}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-xl transition-all hover:scale-105"
            style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
            <Download size={14} />
            Descargar MP4
          </a>
        </div>
      </div>
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const cls = score >= 85 ? "score-high" : score >= 70 ? "score-mid" : "score-low";
  const label = score >= 85 ? "🔥 Viral" : score >= 70 ? "⚡ Bueno" : "👍 OK";
  return (
    <span className={`${cls} text-xs font-bold px-2.5 py-1 rounded-full border`}>
      {score} — {label}
    </span>
  );
}

function ClipCard({ clip, index, onPreview }: { clip: ClipResult; index: number; onPreview: () => void }) {
  const [copied, setCopied] = useState(false);
  const duration = clip.endTime - clip.startTime;

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.origin + clip.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="clip-card rounded-2xl border border-white/[0.07] overflow-hidden"
      style={{ backgroundColor: "var(--surface)" }}>
      {/* Thumbnail / Preview trigger */}
      <div
        className="relative aspect-video bg-black/60 group cursor-pointer"
        onClick={onPreview}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center transition-all group-hover:scale-110 group-hover:shadow-2xl"
            style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)", boxShadow: "0 0 30px rgba(124,58,237,0.5)" }}>
            <Play size={22} className="text-white ml-1" fill="white" />
          </div>
        </div>
        {/* Clip number badge */}
        <div className="absolute top-3 left-3 px-2 py-1 rounded-lg text-xs font-bold text-white/70"
          style={{ backgroundColor: "rgba(0,0,0,0.6)" }}>
          #{index + 1}
        </div>
        {/* Duration badge */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-white/80"
          style={{ backgroundColor: "rgba(0,0,0,0.6)" }}>
          <Clock size={10} />
          {formatTime(duration)}
        </div>
        {/* Hover overlay */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background: "linear-gradient(to top, rgba(124,58,237,0.2), transparent)" }} />
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-sm font-semibold text-white leading-snug flex-1 line-clamp-2">
            {clip.title}
          </h3>
          <ScoreBadge score={clip.score} />
        </div>

        <p className="text-xs text-zinc-500 mb-3 leading-relaxed line-clamp-2">{clip.reason}</p>

        <div className="flex items-center gap-2 text-xs text-zinc-600 mb-4">
          <FileVideo size={11} />
          <span>{formatTime(clip.startTime)} → {formatTime(clip.endTime)}</span>
          <span className="text-zinc-700">·</span>
          <span>{duration}s</span>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={onPreview}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-white rounded-xl transition-all hover:scale-105"
            style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)", boxShadow: "0 0 15px rgba(124,58,237,0.3)" }}>
            <Play size={12} fill="white" />
            Ver clip
          </button>
          <a
            href={clip.url}
            download={clip.filename}
            className="px-3 py-2.5 rounded-xl border border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/20 transition-all text-xs flex items-center"
            title="Descargar">
            <Download size={13} />
          </a>
          <button
            onClick={handleCopy}
            className="px-3 py-2.5 rounded-xl border border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/20 transition-all text-xs"
            title="Copiar URL">
            {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProcessPage({ job, onBack }: ProcessPageProps) {
  const [jobData, setJobData] = useState<Job | null>(null);
  const [polling, setPolling] = useState(true);
  const [previewClip, setPreviewClip] = useState<ClipResult | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const fetchJob = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${job.jobId}`);
      if (!res.ok) return;
      const data: Job = await res.json();
      setJobData(data);
      if (data.status === "done" || data.status === "error") {
        setPolling(false);
      }
    } catch {
      // retry on next poll
    }
  }, [job.jobId]);

  useEffect(() => {
    fetchJob();
    if (!polling) return;
    const interval = setInterval(fetchJob, 2000);
    return () => clearInterval(interval);
  }, [fetchJob, polling]);

  const currentStepIndex = jobData ? STATUS_STEPS.indexOf(jobData.status) : -1;
  const isDone = jobData?.status === "done";
  const isError = jobData?.status === "error";
  const isProcessing = !isDone && !isError;

  const handleDownloadAll = () => {
    if (!jobData?.clips) return;
    jobData.clips.forEach((clip, i) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = clip.url;
        a.download = clip.filename;
        a.click();
      }, i * 500);
    });
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)" }}>
      {/* Modal de preview */}
      {previewClip && (
        <VideoModal clip={previewClip} onClose={() => setPreviewClip(null)} />
      )}

      {/* Header */}
      <div className="sticky top-0 z-40 border-b border-white/[0.06]"
        style={{ backgroundColor: "rgba(10,10,15,0.9)", backdropFilter: "blur(12px)" }}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors">
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Nuevo video</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
              <Scissors size={13} className="text-white" />
            </div>
            <span className="font-bold text-sm text-white">
              Clip<span style={{ color: "#A855F7" }}>AI</span>
            </span>
          </div>

          {isDone && jobData?.clips && jobData.clips.length > 0 && (
            <button
              onClick={handleDownloadAll}
              className="flex items-center gap-2 text-xs font-semibold text-white px-4 py-2 rounded-xl transition-all hover:scale-105"
              style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
              <Download size={13} />
              Descargar todos
            </button>
          )}
          {isProcessing && <div className="w-24" />}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">

        {/* Video info card */}
        {(jobData?.videoTitle || job.url) && (
          <div className="mb-6 p-4 rounded-2xl border border-white/[0.06]"
            style={{ backgroundColor: "var(--surface)" }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(124,58,237,0.15)", border: "1px solid rgba(124,58,237,0.2)" }}>
                <Play size={16} className="text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {jobData?.videoTitle || "Procesando video..."}
                </div>
                <div className="text-xs text-zinc-600 truncate mt-0.5">{job.url}</div>
              </div>
              {jobData?.videoDuration && (
                <div className="flex items-center gap-1 text-xs text-zinc-500 flex-shrink-0">
                  <Clock size={11} />
                  {formatTime(jobData.videoDuration)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Processing progress */}
        {isProcessing && (
          <div className="mb-8 p-6 rounded-2xl border border-purple-500/20"
            style={{ backgroundColor: "var(--surface)" }}>
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center pulse-glow flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
                <Zap size={20} className="text-white" fill="white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-base font-bold text-white">
                  {STATUS_LABELS[jobData?.status || "queued"]}
                </div>
                <div className="text-sm text-zinc-400 mt-0.5 truncate">
                  {jobData?.message || "Iniciando..."}
                </div>
              </div>
              <div className="text-3xl font-black text-white flex-shrink-0"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                {jobData?.progress || 0}%
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-2.5 rounded-full mb-6 overflow-hidden"
              style={{ backgroundColor: "rgba(255,255,255,0.06)" }}>
              <div
                className="h-full rounded-full progress-bar transition-all duration-700"
                style={{ width: `${jobData?.progress || 0}%` }}
              />
            </div>

            {/* Steps */}
            <div className="grid grid-cols-5 gap-2">
              {STATUS_STEPS.map((step, i) => {
                const stepIdx = i;
                const isCompleted = currentStepIndex > stepIdx;
                const isCurrent = currentStepIndex === stepIdx;
                return (
                  <div key={step} className="flex flex-col items-center gap-2">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-base transition-all duration-300"
                      style={{
                        backgroundColor: isCompleted ? "rgba(16,185,129,0.2)" : isCurrent ? "rgba(124,58,237,0.3)" : "rgba(255,255,255,0.04)",
                        border: isCompleted ? "1px solid rgba(16,185,129,0.4)" : isCurrent ? "1px solid rgba(124,58,237,0.5)" : "1px solid rgba(255,255,255,0.06)",
                        boxShadow: isCurrent ? "0 0 16px rgba(124,58,237,0.4)" : "none",
                      }}>
                      {STATUS_ICONS[step]}
                    </div>
                    <span className={`text-xs text-center leading-tight hidden sm:block ${isCurrent ? "text-purple-400 font-semibold" : isCompleted ? "text-green-400" : "text-zinc-600"}`}>
                      {STATUS_LABELS[step]?.split(" ")[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Error state */}
        {isError && (
          <div className="mb-8 p-6 rounded-2xl border border-red-500/20"
            style={{ backgroundColor: "rgba(239,68,68,0.06)" }}>
            <div className="flex items-start gap-4">
              <AlertCircle size={24} className="text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="text-base font-bold text-red-400 mb-2">Error en el procesamiento</div>
                <div className="text-sm text-zinc-400 mb-4">{jobData?.error}</div>
                <button onClick={onBack}
                  className="flex items-center gap-2 text-sm font-semibold text-white px-5 py-2.5 rounded-xl transition-all hover:scale-105"
                  style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
                  <RefreshCw size={14} />
                  Intentar con otro video
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Done banner */}
        {isDone && (
          <div className="mb-8 p-5 rounded-2xl border border-green-500/20"
            style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.04))" }}>
            <div className="flex items-center gap-4">
              <CheckCircle2 size={28} className="text-green-400 flex-shrink-0" />
              <div className="flex-1">
                <div className="text-lg font-bold text-white">
                  ¡{jobData?.clips.length} clips virales generados!
                </div>
                <div className="text-sm text-zinc-400 mt-0.5">
                  Con subtítulos quemados · Listos para publicar en TikTok, Reels y Shorts
                </div>
              </div>
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-1 text-xs text-zinc-500 hover:text-white transition-colors flex-shrink-0">
                Detalles
                {showDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            </div>

            {showDetails && (
              <div className="mt-4 pt-4 border-t border-green-500/10 grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-black text-white">{jobData?.clips.length}</div>
                  <div className="text-xs text-zinc-500">Clips generados</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-white">30s</div>
                  <div className="text-xs text-zinc-500">Duración cada clip</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-white">
                    {jobData?.clips.length ? Math.round(jobData.clips.reduce((a, c) => a + c.score, 0) / jobData.clips.length) : 0}
                  </div>
                  <div className="text-xs text-zinc-500">Score viral promedio</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Clips grid */}
        {(jobData?.clips || []).length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Star size={16} className="text-yellow-400" fill="currentColor" />
                <h2 className="text-lg font-bold text-white">
                  Clips ordenados por potencial viral
                </h2>
              </div>
              {isDone && (
                <span className="text-xs text-zinc-500">
                  {jobData?.clips.length} clips · Haz clic para previsualizar
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {(jobData?.clips || []).map((clip, i) => (
                <ClipCard
                  key={clip.id}
                  clip={clip}
                  index={i}
                  onPreview={() => setPreviewClip(clip)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Skeleton while processing */}
        {isProcessing && (jobData?.clips || []).length === 0 && (
          <div>
            <div className="flex items-center gap-2 mb-6">
              <Star size={16} className="text-zinc-700" />
              <h2 className="text-lg font-bold text-zinc-600">Generando clips...</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-2xl border border-white/[0.04] overflow-hidden animate-pulse"
                  style={{ backgroundColor: "var(--surface)" }}>
                  <div className="aspect-video" style={{ backgroundColor: "rgba(255,255,255,0.03)" }} />
                  <div className="p-4 space-y-3">
                    <div className="h-4 rounded-md w-3/4" style={{ backgroundColor: "rgba(255,255,255,0.05)" }} />
                    <div className="h-3 rounded-md w-full" style={{ backgroundColor: "rgba(255,255,255,0.03)" }} />
                    <div className="h-3 rounded-md w-2/3" style={{ backgroundColor: "rgba(255,255,255,0.03)" }} />
                    <div className="h-9 rounded-xl mt-4" style={{ backgroundColor: "rgba(255,255,255,0.04)" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer CTA */}
        {isDone && (
          <div className="mt-12 text-center">
            <button onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-semibold text-white px-6 py-3 rounded-xl border border-white/[0.08] hover:border-purple-500/40 transition-all hover:bg-purple-500/10">
              <Scissors size={15} />
              Procesar otro video
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
