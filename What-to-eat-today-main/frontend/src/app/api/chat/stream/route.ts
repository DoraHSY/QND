const BACKEND_BASE = process.env.BACKEND_BASE_URL || "http://127.0.0.1:8000";

export async function POST(req: Request) {
  const upstream = await fetch(`${BACKEND_BASE}/api/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": req.headers.get("content-type") || "application/json",
    },
    body: await req.text(),
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("content-type") || "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
