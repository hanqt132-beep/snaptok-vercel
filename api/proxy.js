const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range",
  "Access-Control-Expose-Headers": "Content-Disposition, Content-Length, Content-Range, Accept-Ranges",
};

const ALLOWED_HOSTS = [
  "tikwm.com",
  "www.tikwm.com",
  "tiktok.com",
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "byteoversea.com",
  "muscdn.com",
  "musical.ly",
  "bytecdn.cn",
  "ttwstatic.com",
];

function isAllowedHost(hostname) {
  return ALLOWED_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
}

export const config = {
  api: {
    responseLimit: false,
  },
};

export default async function handler(req, res) {
  Object.entries(CORS_HEADERS).forEach(([k, v]) => res.setHeader(k, v));

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const target = req.query.url;
  const filename = req.query.filename || "tiktok-video.mp4";
  const disposition = req.query.disposition === "inline" ? "inline" : "attachment";

  if (!target) return res.status(400).send("Missing url");

  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    return res.status(400).send("Invalid url");
  }

  if (!isAllowedHost(parsed.hostname)) {
    return res.status(400).send("Host not allowed");
  }

  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "tiktok-media.mp4";

  try {
    const upstreamHeaders = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
      Referer: "https://www.tikwm.com/",
      Accept: /\.mp3$/i.test(safeName) ? "audio/mpeg,audio/*,*/*;q=0.8" : "video/mp4,video/*,*/*;q=0.8",
    };

    const range = req.headers["range"];
    if (range) upstreamHeaders["Range"] = range;

    const upstream = await fetch(parsed.toString(), {
      method: req.method === "HEAD" ? "HEAD" : "GET",
      redirect: "follow",
      headers: upstreamHeaders,
    });

    if (!upstream.ok) {
      return res.status(502).send(`Upstream ${upstream.status}`);
    }

    const contentType = upstream.headers.get("content-type") || 
      (/\.mp3$/i.test(safeName) ? "audio/mpeg" : "video/mp4");
    
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", 
      `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`);
    res.setHeader("Cache-Control", disposition === "inline" ? "public, max-age=300" : "no-store");

    const contentLength = upstream.headers.get("content-length");
    const contentRange = upstream.headers.get("content-range");
    const acceptRanges = upstream.headers.get("accept-ranges");
    if (contentLength) res.setHeader("Content-Length", contentLength);
    if (contentRange) res.setHeader("Content-Range", contentRange);
    if (acceptRanges) res.setHeader("Accept-Ranges", acceptRanges);

    res.status(upstream.status === 206 ? 206 : 200);

    if (req.method === "HEAD" || !upstream.body) {
      return res.end();
    }

    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown proxy error";
    return res.status(502).send(`Proxy failed: ${message}`);
  }
}
