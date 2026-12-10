/**
 * Turns a YouTube or Vimeo link into an embeddable player URL.
 * Returns null for anything else, so only these two providers can be embedded.
 */
export function toEmbedUrl(input: string | null | undefined): string | null {
  if (!input) return null;
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\.|^m\./, "");

  const ytId = /^[\w-]{11}$/;
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0] ?? "";
    return ytId.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const fromQuery = url.searchParams.get("v");
    const fromPath = /^\/(?:embed|shorts|live)\/([\w-]{11})/.exec(url.pathname)?.[1];
    const id = fromQuery ?? fromPath ?? "";
    return ytId.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = /(?:^|\/)(\d{6,12})(?:\/|$)/.exec(url.pathname)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  return null;
}
