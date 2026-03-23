# ClipAI — Generador Automático de Clips Virales con IA

Herramienta web que convierte cualquier video de YouTube, Twitch, TikTok o Instagram en clips virales de 30 segundos con subtítulos automáticos.

## Características

- **Descarga automática de videos** con yt-dlp
- **Transcripción con Whisper AI** — timestamps precisos
- **Análisis de momentos virales** con GPT-4.1-mini
- **Corte automático de 30 segundos** con FFmpeg
- **Subtítulos quemados** estilo TikTok
- **Interfaz web moderna** con progreso en tiempo real
- **Descarga directa** de clips en MP4

## Stack Tecnológico

- **Frontend:** React 19 + TypeScript + Tailwind CSS + Vite
- **Backend:** Express.js + Node.js
- **IA:** OpenAI Whisper (transcripción) + GPT-4.1-mini (análisis)
- **Video:** FFmpeg (procesamiento) + yt-dlp (descarga)

## Instalación

```bash
cd /home/ubuntu/clipai
pnpm install
```

## Desarrollo

```bash
# Terminal 1: Backend
OPENAI_API_KEY=your_key pnpm run server

# Terminal 2: Frontend
pnpm run client
```

Accede a http://localhost:5173

## Producción

```bash
pnpm run build
pnpm run start
```

## Cómo funciona

1. Usuario pega URL del video
2. Backend descarga el video
3. Whisper transcribe el audio
4. GPT-4 analiza y detecta momentos virales
5. FFmpeg corta clips de 30s y quema subtítulos
6. Usuario descarga los clips MP4

## Próximas mejoras

- [ ] Autenticación de usuarios
- [ ] Historial de proyectos guardado
- [ ] Sistema de créditos con Stripe
- [ ] Formato vertical automático (9:16)
- [ ] Editor de subtítulos personalizado
- [ ] Publicación directa a TikTok/Reels/Shorts
- [ ] Soporte multiidioma
- [ ] API pública

---

Hecho con ❤️ por Manus
