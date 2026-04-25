import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/")({\
  component: Index,
  head: () => ({
    meta: [
      { title: "SnapTok — TikTok Video Downloader HD Tanpa Watermark" },
      {
        name: "description",
        content: "Download video TikTok kualitas HD tanpa watermark. Cepat, gratis, dan tanpa instal aplikasi.",
      },
      { property: "og:title", content: "SnapTok — TikTok Downloader HD" },
      { property: "og:description", content: "Download video TikTok HD tanpa watermark. Gratis & cepat." },
    ],
  }),
});

type ApiResponse = {
  success: boolean;
  error?: string;
  title?: string;
  cover?: string;
  duration?: number;
  author?: { nickname?: string; unique_id?: string; avatar?: string };
  stats?: { play_count?: number; digg_count?: number; comment_count?: number; share_count?: number };
  download?: { no_watermark?: string | null; hd?: string | null; watermark?: string | null };
  music?: string | null;
  music_title?: string;
  id?: string;
};

function formatNumber(n?: number) {
  if (!n && n !== 0) return "—";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

function safeFilePart(value?: string) {
  return (value || "media").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 60);
}

function Index() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setData(null);
    const trimmed = url.trim();
    if (!trimmed) { setError("Masukkan link TikTok terlebih dahulu."); return; }
    if (!/tiktok\.com/i.test(trimmed)) { setError("Link tidak valid. Pastikan ini link TikTok."); return; }

    setLoading(true);
    try {
      const res = await fetch(`/api/download?url=${encodeURIComponent(trimmed)}`);
      const json: ApiResponse = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal mengambil video.");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  function mediaFilename(label: string, ext: string) {
    return `snaptok-${safeFilePart(data?.id)}-${label}.${ext}`;
  }

  function proxyUrl(mediaUrl: string, label: string, ext: string, disposition: "attachment" | "inline" = "attachment") {
    const params = new URLSearchParams({ url: mediaUrl, filename: mediaFilename(label, ext), disposition });
    return `/api/proxy?${params.toString()}`;
  }

  function registerDownload(label: string) {
    setDownloading(label);
    window.setTimeout(() => setDownloading(null), 1200);
  }

  const previewVideo = data?.download?.no_watermark || data?.download?.hd || data?.download?.watermark || null;

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Ambient orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-[500px] w-[500px] rounded-full opacity-20"
          style={{ background: "oklch(0.62 0.25 12)", filter: "blur(80px)", animation: "drift 20s ease-in-out infinite" }} />
        <div className="absolute top-1/4 -right-20 h-[400px] w-[400px] rounded-full opacity-15"
          style={{ background: "oklch(0.82 0.18 185)", filter: "blur(80px)", animation: "drift 20s ease-in-out infinite", animationDelay: "-7s" }} />
        <div className="absolute bottom-0 left-1/3 h-[350px] w-[350px] rounded-full opacity-12"
          style={{ background: "oklch(0.55 0.28 290)", filter: "blur(80px)", animation: "drift 20s ease-in-out infinite", animationDelay: "-14s" }} />
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        @keyframes drift { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(30px,-20px) scale(1.05)} 66%{transform:translate(-20px,30px) scale(0.95)} }
        @keyframes spinRecord { to{transform:rotate(360deg)} }
        @keyframes fadeSlideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl shadow-lg"
            style={{ background: "var(--gradient-brand)", boxShadow: "0 4px 20px oklch(0.62 0.25 12 / 0.4)" }}>
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12l7 7 7-7" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight" style={{ fontFamily: "'Syne', sans-serif" }}>SnapTok</span>
        </div>
        <a href="https://www.tiktok.com" target="_blank" rel="noreferrer"
          className="hidden text-sm text-muted-foreground hover:text-foreground sm:block transition-colors">
          TikTok ↗
        </a>
      </header>

      <main className="mx-auto max-w-2xl px-6 pb-24 pt-6 sm:pt-14">
        {/* Hero */}
        <section className="text-center mb-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 8px #22c55e", animation: "pulse 2s infinite" }} />
            Gratis · Tanpa watermark · HD
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-none tracking-tight mb-4"
            style={{ fontFamily: "'Syne', sans-serif", letterSpacing: "-0.04em" }}>
            Download TikTok<br />
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: "var(--gradient-brand)" }}>
              Tanpa Watermark
            </span>
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-md mx-auto" style={{ fontWeight: 300 }}>
            Paste link video TikTok — unduh dalam kualitas terbaik. Cepat, gratis, tanpa daftar.
          </p>
        </section>

        {/* Search form */}
        <form onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 p-2 transition-all"
          style={{ background: "var(--gradient-surface)", boxShadow: "var(--shadow-card)" }}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url" value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.tiktok.com/@user/video/..."
              className="w-full flex-1 rounded-xl bg-black/30 px-5 py-4 text-base outline-none placeholder:text-muted-foreground focus:bg-black/40 transition-colors"
              disabled={loading}
            />
            <button
              type="submit" disabled={loading}
              className="group inline-flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-sm font-semibold text-white transition-all hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:opacity-50"
              style={{ background: "var(--gradient-brand)", boxShadow: "var(--shadow-glow)", fontFamily: "'DM Sans', sans-serif" }}>
              {loading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
                    <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                  Memproses…
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12l7 7 7-7" />
                  </svg>
                  Download
                </>
              )}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="mt-4 rounded-xl border border-red-500/25 bg-red-500/8 px-4 py-3 text-sm text-red-300"
            style={{ animation: "fadeSlideUp 0.2s ease" }}>
            {error}
          </div>
        )}

        {/* Result */}
        {data?.success && (
          <section className="mt-8 overflow-hidden rounded-2xl border border-white/10"
            style={{ background: "var(--gradient-surface)", boxShadow: "var(--shadow-card)", animation: "fadeSlideUp 0.35s cubic-bezier(0.16,1,0.3,1)" }}>
            <div className="grid gap-0 sm:grid-cols-[190px_1fr]">
              {/* Video preview */}
              <div className="relative overflow-hidden bg-black">
                {previewVideo ? (
                  <video
                    src={proxyUrl(previewVideo, "preview", "mp4", "inline")}
                    poster={data.cover} controls playsInline preload="metadata"
                    className="w-full object-cover bg-black"
                    style={{ aspectRatio: "9/16" }}
                  />
                ) : (
                  <img src={data.cover} alt={data.title} className="w-full object-cover" style={{ aspectRatio: "9/16" }} />
                )}
                {data.duration && (
                  <span className="absolute top-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-xs backdrop-blur border border-white/10">
                    {Math.floor(data.duration / 60)}:{String(data.duration % 60).padStart(2, "0")}
                  </span>
                )}
              </div>

              {/* Info */}
              <div className="flex flex-col gap-4 p-5">
                {/* Author */}
                <div className="flex items-center gap-3">
                  {data.author?.avatar && (
                    <img src={data.author.avatar} alt={data.author.nickname}
                      className="h-10 w-10 rounded-full border-2 border-white/10 object-cover flex-shrink-0" />
                  )}
                  <div>
                    <div className="font-semibold text-sm">{data.author?.nickname}</div>
                    <div className="text-xs text-muted-foreground">@{data.author?.unique_id}</div>
                  </div>
                </div>

                {/* Title */}
                <p className="text-sm leading-relaxed text-muted-foreground line-clamp-3">{data.title}</p>

                {/* Stats */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[["▶", data.stats?.play_count, "Play"], ["♥", data.stats?.digg_count, "Like"],
                    ["💬", data.stats?.comment_count, "Komen"], ["↗", data.stats?.share_count, "Share"]].map(([ic, v, l]) => (
                    <div key={l as string} className="rounded-xl bg-black/25 border border-white/8 p-2 text-center">
                      <div className="text-sm font-bold" style={{ fontFamily: "'Syne', sans-serif" }}>{formatNumber(v as number)}</div>
                      <div className="text-[10px] text-muted-foreground uppercase tracking-wide mt-0.5">{l as string}</div>
                    </div>
                  ))}
                </div>

                {/* Buttons */}
                <div className="flex flex-col gap-2 mt-auto">
                  {data.download?.no_watermark && (
                    <a href={proxyUrl(data.download.no_watermark, "hd", "mp4")}
                      download={mediaFilename("hd", "mp4")}
                      onClick={() => registerDownload("hd")}
                      className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all hover:opacity-90 hover:-translate-y-px"
                      style={{ background: "var(--gradient-brand)", boxShadow: "var(--shadow-glow)" }}>
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 5v14M5 12l7 7 7-7" />
                      </svg>
                      {downloading === "hd" ? "Mengunduh…" : "Download HD (No Watermark)"}
                    </a>
                  )}
                  {data.download?.watermark && (
                    <a href={proxyUrl(data.download.watermark, "watermark", "mp4")}
                      download={mediaFilename("watermark", "mp4")}
                      onClick={() => registerDownload("wm")}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs text-muted-foreground hover:bg-white/10 hover:text-foreground transition-all">
                      {downloading === "wm" ? "Mengunduh…" : "Dengan Watermark"}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Music bar */}
            {data.music && (
              <div className="flex items-center gap-3 border-t border-white/8 px-5 py-3">
                <div className="h-8 w-8 flex-shrink-0 rounded-full flex items-center justify-center"
                  style={{ background: "var(--gradient-brand)", animation: "spinRecord 8s linear infinite" }}>
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-white">
                    <path d="M9 18V5l12-2v13M9 18a3 3 0 01-6 0 3 3 0 016 0zm12-2a3 3 0 01-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <span className="flex-1 truncate text-xs text-muted-foreground">♪ {data.music_title || "Audio Asli"}</span>
                <a href={proxyUrl(data.music, "audio", "mp3")}
                  download={mediaFilename("audio", "mp3")}
                  onClick={() => registerDownload("audio")}
                  className="flex-shrink-0 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10 transition-colors">
                  {downloading === "audio" ? "…" : "MP3"}
                </a>
              </div>
            )}
          </section>
        )}

        {/* Features */}
        <div className="mt-16 grid gap-3 sm:grid-cols-3">
          {[
            { t: "Tanpa Watermark", d: "Video bersih siap re-upload.", c: "oklch(0.62 0.25 12)" },
            { t: "Kualitas HD", d: "Resolusi terbaik dari sumber.", c: "oklch(0.82 0.18 185)" },
            { t: "Aman & Privat", d: "Tidak perlu login atau daftar.", c: "oklch(0.65 0.2 290)" },
          ].map((f) => (
            <div key={f.t}
              className="rounded-2xl border border-white/8 bg-white/4 p-5 hover:bg-white/6 hover:border-white/15 transition-all backdrop-blur">
              <div className="h-8 w-8 rounded-lg mb-3 flex items-center justify-center"
                style={{ background: `${f.c}20` }}>
                <div className="h-2 w-2 rounded-full" style={{ background: f.c }}></div>
              </div>
              <div className="text-sm font-semibold mb-1" style={{ fontFamily: "'Syne', sans-serif" }}>{f.t}</div>
              <div className="text-xs text-muted-foreground leading-relaxed">{f.d}</div>
            </div>
          ))}
        </div>

        <footer className="mt-16 text-center text-xs text-muted-foreground leading-loose">
          SnapTok tidak berafiliasi dengan TikTok / ByteDance.<br />
          Gunakan hanya untuk konten yang Anda miliki haknya.
        </footer>
      </main>
    </div>
  );
}
