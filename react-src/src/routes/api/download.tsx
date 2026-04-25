import { createFileRoute } from "@tanstack/react-router";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, Accept, Origin",
  "Access-Control-Max-Age": "86400",
};

function isValidTikTokUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      /^https?:$/i.test(u.protocol) &&
      (/^(.+\.)?tiktok\.com$/i.test(u.hostname) || /^(.+\.)?vm\.tiktok\.com$/i.test(u.hostname) || /^(.+\.)?vt\.tiktok\.com$/i.test(u.hostname))
    );
  } catch {
    return false;
  }
}

function normalizeMediaUrl(value?: string | null): string | null {
  if (!value) return null;
  const mediaUrl = String(value).trim();
  if (!mediaUrl) return null;
  if (/^https?:\/\//i.test(mediaUrl)) return mediaUrl;
  if (mediaUrl.startsWith("//")) return `https:${mediaUrl}`;
  if (mediaUrl.startsWith("/")) return `https://www.tikwm.com${mediaUrl}`;
  return `https://www.tikwm.com/${mediaUrl}`;
}

async function fetchFromTikwm(url: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  const res = await fetch("https://www.tikwm.com/api/", {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json, text/plain, */*",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    },
    body: new URLSearchParams({ url, hd: "1" }).toString(),
  }).finally(() => clearTimeout(timeout));
  if (!res.ok) throw new Error(`tikwm responded ${res.status}`);
  const json = (await res.json()) as any;
  if (json?.code !== 0 || !json?.data) {
    throw new Error(json?.msg || "Failed to parse video");
  }
  const d = json.data;
  return {
    success: true as const,
    source: "tikwm",
    id: d.id,
    title: d.title,
    cover: d.cover,
    origin_cover: d.origin_cover,
    duration: d.duration,
    author: {
      unique_id: d.author?.unique_id,
      nickname: d.author?.nickname,
      avatar: d.author?.avatar,
    },
    stats: {
      play_count: d.play_count,
      digg_count: d.digg_count,
      comment_count: d.comment_count,
      share_count: d.share_count,
    },
    music: normalizeMediaUrl(d.music_info?.play || d.music),
    music_title: d.music_info?.title,
    download: {
      no_watermark: normalizeMediaUrl(d.play),
      hd: normalizeMediaUrl(d.hdplay),
      watermark: normalizeMediaUrl(d.wmplay),
    },
  };
}

export const Route = createFileRoute("/api/download")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const target = url.searchParams.get("url");
        if (!target) {
          return new Response(JSON.stringify({ success: false, error: "Parameter 'url' wajib diisi" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...CORS_HEADERS },
          });
        }
        if (!isValidTikTokUrl(target)) {
          return new Response(JSON.stringify({ success: false, error: "URL bukan link TikTok yang valid" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...CORS_HEADERS },
          });
        }

        try {
          const data = await fetchFromTikwm(target);
          return new Response(JSON.stringify(data), {
            status: 200,
            headers: { "Content-Type": "application/json", ...CORS_HEADERS },
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Unknown error";
          return new Response(
            JSON.stringify({ success: false, error: `Gagal mengambil video: ${message}` }),
            { status: 502, headers: { "Content-Type": "application/json", ...CORS_HEADERS } },
          );
        }
      },
    },
  },
});
