import { getPreview } from "@/lib/site";

export const runtime = "nodejs";

/** Serves a generated site so it can be iframed and shared as a demo link. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const html = getPreview(id);

  if (!html) {
    return new Response(
      "<!doctype html><meta charset=utf-8><title>Preview expired</title>" +
        "<body style=\"font:16px system-ui;padding:3rem\">" +
        "<h1>Preview expired</h1><p>Generated sites live in memory and are cleared when the dev server restarts. Re-run step 04 to rebuild it.</p>",
      { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
