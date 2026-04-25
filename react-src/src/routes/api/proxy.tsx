import { createFileRoute } from "@tanstack/react-router";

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

function isAllowedHost(hostname: string) {
  return ALLOWED_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
}

function makeResponse(body: BodyInit | null, init: ResponseInit = {}) {
  return new Response(body, {
    ...init,
    headers: { ...CORS_HEADERS, ...(init.headers || {}) },
  });
}

export const Route = createFileRoute("/api/proxy")({
  server: {
    handlers: {
      OPTIONS: async () => makeResponse(null, { status: 204 }),
      HEAD: async ({ request }) => streamMedia(request, true),
      GET: async ({ request }) => streamMedia(request, false),
    },
  },
});

async function streamMedia(request: Request, headOnly: boolean) {
  try {
        const url = new URL(request.url);
        const target = url.searchParams.get("url");
        const filename = url.searchParams.get("filename") || "tiktok-video.mp4";
    const disposition = url.searchParams.get("disposition") === "inline" ? "inline" : "attachment";

        if (!target) {
      return makeResponse("Missing url", { status: 400 });
        }

        let parsed: URL;
        try {
          parsed = new URL(target);
        } catch {
      return makeResponse("Invalid url", { status: 400 });
        }

    if (!isAllowedHost(parsed.hostname)) {
      return makeResponse("Host not allowed", { status: 400 });
        }

    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "tiktok-media.mp4";
    const upstreamHeaders: HeadersInit = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
      Referer: "https://www.tikwm.com/",
      Accept: /\.mp3$/i.test(safeName) ? "audio/mpeg,audio/*,*/*;q=0.8" : "video/mp4,video/*,*/*;q=0.8",
    };
    const range = request.headers.get("range");
    if (range) upstreamHeaders.Range = range;

        const upstream = await fetch(parsed.toString(), {
          redirect: "follow",
      headers: upstreamHeaders,
        });

    if (upstream.url) {
      const finalUrl = new URL(upstream.url);
      if (!isAllowedHost(finalUrl.hostname)) {
        return makeResponse("Redirect host not allowed", { status: 400 });
      }
    }

        if (!upstream.ok || !upstream.body) {
      return makeResponse(`Upstream ${upstream.status}`, { status: 502 });
        }

    const headers = new Headers(CORS_HEADERS);
    headers.set("Content-Type", upstream.headers.get("content-type") || (/\.mp3$/i.test(safeName) ? "audio/mpeg" : "video/mp4"));
    headers.set("Content-Disposition", `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`);
    headers.set("Cache-Control", disposition === "inline" ? "public, max-age=300" : "no-store");
    for (const header of ["content-length", "content-range", "accept-ranges"] as const) {
      const value = upstream.headers.get(header);
      if (value) headers.set(header, value);
    }

    return new Response(headOnly ? null : upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown proxy error";
    return makeResponse(`Proxy failed: ${message}`, { status: 502 });
  }
}
