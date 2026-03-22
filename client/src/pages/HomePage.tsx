import { useState } from "react";
import { Scissors, Zap, Youtube, Twitch, Play, Star, Clock, Download, ChevronRight, Sparkles } from "lucide-react";
import type { ProcessJob } from "../App";

interface HomePageProps {
  onStartProcess: (job: ProcessJob) => void;
}

const PLATFORMS = [
  { name: "YouTube", icon: "🎬", color: "#FF0000" },
  { name: "Twitch", icon: "🟣", color: "#9146FF" },
  { name: "TikTok", icon: "🎵", color: "#010101" },
  { name: "Instagram", icon: "📸", color: "#E1306C" },
  { name: "Twitter/X", icon: "🐦", color: "#1DA1F2" },
  { name: "Kick", icon: "🎮", color: "#53FC18" },
];

const FEATURES = [
  {
    icon: <Zap size={20} />,
    title: "Detección IA de momentos virales",
    desc: "GPT-4 analiza la transcripción completa y detecta los momentos de mayor impacto emocional.",
  },
  {
    icon: <Scissors size={20} />,
    title: "Corte automático de 30 segundos",
    desc: "Cada clip se corta con precisión alrededor del momento más viral, listo para subir.",
  },
  {
    icon: <Star size={20} />,
    title: "Subtítulos quemados estilo TikTok",
    desc: "Subtítulos automáticos sincronizados y quemados en el video, con estilo profesional.",
  },
  {
    icon: <Download size={20} />,
    title: "Descarga directa",
    desc: "Descarga todos tus clips en MP4 de alta calidad, listos para publicar en cualquier plataforma.",
  },
];

export default function HomePage({ onStartProcess }: HomePageProps) {
  const [url, setUrl] = useState("");
  const [maxClips, setMaxClips] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!url.trim()) {
      setError("Por favor ingresa una URL de video");
      return;
    }

    try {
      new URL(url.trim());
    } catch {
      setError("La URL ingresada no es válida");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/clips/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), maxClips }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Error al iniciar el procesamiento");
        return;
      }

      onStartProcess({ jobId: data.jobId, url: url.trim() });
    } catch {
      setError("No se pudo conectar con el servidor. Verifica que esté corriendo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hero-gradient min-h-screen">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
            <Scissors size={16} className="text-white" />
          </div>
          <span className="font-bold text-lg text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            Clip<span style={{ color: "#A855F7" }}>AI</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500 border border-white/10 px-3 py-1.5 rounded-full"
          style={{ backgroundColor: "rgba(124,58,237,0.08)" }}>
          <Sparkles size={12} className="text-purple-400" />
          Powered by GPT-4 + Whisper
        </div>
      </nav>

      {/* Hero */}
      <div className="max-w-4xl mx-auto px-6 pt-16 pb-24 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-purple-500/30 text-sm text-purple-300 mb-8"
          style={{ backgroundColor: "rgba(124,58,237,0.1)" }}>
          <Zap size={14} fill="currentColor" />
          Genera clips virales en minutos
        </div>

        <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-tight"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
          Convierte cualquier video en{" "}
          <span style={{ background: "linear-gradient(135deg, #A855F7, #3B82F6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            clips virales
          </span>
        </h1>

        <p className="text-lg text-zinc-400 mb-12 max-w-2xl mx-auto leading-relaxed">
          Pega el link de cualquier video de YouTube, Twitch, TikTok o Instagram.
          La IA detecta los mejores momentos, los corta en 30 segundos y añade subtítulos automáticos.
        </p>

        {/* Main form */}
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
          <div className="p-1.5 rounded-2xl border border-white/10"
            style={{ backgroundColor: "var(--surface)" }}>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 relative">
                <Play size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... o cualquier plataforma"
                  className="w-full pl-10 pr-4 py-3.5 text-sm text-white placeholder-zinc-500 rounded-xl outline-none"
                  style={{ backgroundColor: "transparent" }}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white rounded-xl transition-all duration-200 hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex-shrink-0"
                style={{
                  background: loading ? "rgba(124,58,237,0.5)" : "linear-gradient(135deg, #7C3AED, #3B82F6)",
                  boxShadow: loading ? "none" : "0 0 30px rgba(124,58,237,0.4)",
                }}>
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Iniciando...
                  </>
                ) : (
                  <>
                    <Scissors size={16} />
                    Generar Clips
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Clips count selector */}
          <div className="flex items-center justify-center gap-3 mt-4">
            <span className="text-sm text-zinc-500">Número de clips:</span>
            {[3, 5, 7, 10].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setMaxClips(n)}
                className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${maxClips === n ? "text-white" : "text-zinc-500 hover:text-white"}`}
                style={{
                  backgroundColor: maxClips === n ? "rgba(124,58,237,0.3)" : "rgba(255,255,255,0.04)",
                  border: maxClips === n ? "1px solid rgba(124,58,237,0.5)" : "1px solid rgba(255,255,255,0.06)",
                }}>
                {n}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 px-4 py-3 rounded-xl text-sm text-red-400 border border-red-500/20"
              style={{ backgroundColor: "rgba(239,68,68,0.08)" }}>
              {error}
            </div>
          )}
        </form>

        {/* Supported platforms */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <span className="text-xs text-zinc-600">Compatible con:</span>
          {PLATFORMS.map((p) => (
            <span key={p.name}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-zinc-400 border border-white/[0.06]"
              style={{ backgroundColor: "rgba(255,255,255,0.03)" }}>
              {p.icon} {p.name}
            </span>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            Todo automatizado con IA
          </h2>
          <p className="text-zinc-500">De un link a clips listos para publicar en menos de 5 minutos</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f, i) => (
            <div key={i}
              className="p-5 rounded-2xl border border-white/[0.06] hover:border-purple-500/30 transition-all duration-300"
              style={{ backgroundColor: "var(--surface)" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 text-purple-400"
                style={{ backgroundColor: "rgba(124,58,237,0.12)" }}>
                {f.icon}
              </div>
              <h3 className="text-sm font-semibold text-white mb-2"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                {f.title}
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* How it works */}
        <div className="mt-16 p-8 rounded-3xl border border-white/[0.06]"
          style={{ backgroundColor: "var(--surface)" }}>
          <h2 className="text-2xl font-bold text-white mb-8 text-center"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            ¿Cómo funciona?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: "01", icon: "🔗", title: "Pega el link", desc: "Copia y pega la URL de cualquier video de YouTube, Twitch, TikTok u otras plataformas." },
              { step: "02", icon: "🎙️", title: "Transcripción IA", desc: "Whisper AI transcribe todo el audio con timestamps precisos al milisegundo." },
              { step: "03", icon: "🧠", title: "Análisis viral", desc: "GPT-4 analiza el contenido y detecta los momentos de mayor impacto emocional." },
              { step: "04", icon: "✂️", title: "Clips listos", desc: "FFmpeg corta los clips de 30s y quema los subtítulos. Descarga y publica." },
            ].map((step, i) => (
              <div key={i} className="flex flex-col items-center text-center">
                <div className="text-4xl mb-3">{step.icon}</div>
                <div className="text-xs font-bold text-purple-400 mb-1 tracking-widest">{step.step}</div>
                <h3 className="text-sm font-semibold text-white mb-2"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {step.title}
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{step.desc}</p>
                {i < 3 && (
                  <ChevronRight size={16} className="text-zinc-700 mt-4 hidden md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
