const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, Accept, Origin",
};

function isValidTikTokUrl(url) {
  try {
    const u = new URL(url);
    return (
      /^https?:$/.test(u.protocol) &&
      (/^(.+\.)?tiktok\.com$/.test(u.hostname) ||
        /^(.+\.)?vm\.tiktok\.com$/.test(u.hostname) ||
        /^(.+\.)?vt\.tiktok\.com$/.test(u.hostname))
    );
  } catch {
    return false;
  }
}

function normalizeMediaUrl(value) {
  if (!value) return null;
  const mediaUrl = String(value).trim();
  if (!mediaUrl) return null;
  if (/^https?:\/\//.test(mediaUrl)) return mediaUrl;
  if (mediaUrl.startsWith("//")) return `https:${mediaUrl}`;
  if (mediaUrl.startsWith("/")) return `https://www.tikwm.com${mediaUrl}`;
  return `https://www.tikwm.com/${mediaUrl}`;
}

async function fetchFromTikwm(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  const res = await fetch("https://www.tikwm.com/api/", {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    },
    body: new URLSearchParams({ url, hd: "1" }).toString(),
  }).finally(() => clearTimeout(timeout));

  if (!res.ok) throw new Error(`tikwm responded ${res.status}`);
  const json = await res.json();
  if (json?.code !== 0 || !json?.data) {
    throw new Error(json?.msg || "Failed to parse video");
  }
  const d = json.data;
  return {
    success: true,
    id: d.id,
    title: d.title,
    cover: d.cover,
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

export default async function handler(req, res) {
  // Set CORS headers
  Object.entries(CORS_HEADERS).forEach(([k, v]) => res.setHeader(k, v));

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const target = req.query.url;
  if (!target) {
    return res.status(400).json({ success: false, error: "Parameter 'url' wajib diisi" });
  }
  if (!isValidTikTokUrl(target)) {
    return res.status(400).json({ success: false, error: "URL bukan link TikTok yang valid" });
  }

  try {
    const data = await fetchFromTikwm(target);
    return res.status(200).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return res.status(502).json({ success: false, error: `Gagal mengambil video: ${message}` });
  }
}
