/**
 * Emoji favicon helpers.
 *
 * Renders a given emoji glyph as a small SVG data-URI so each section
 * (route) gets its own instantly-recognizable, dynamic favicon without
 * shipping any binary asset files.
 */

const EMOJI_FONTS = "apple color emoji,segoe ui emoji,segoe ui symbol,color emoji,noto color emoji";

/** Build an SVG data: URI favicon showing a single emoji glyph. */
function emojiFaviconDataUri(emoji: string, bg: string = "transparent"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" ry="22" fill="${bg}"/>
  <text x="50" y="55" font-size="62" text-anchor="middle" dominant-baseline="central" font-family="${EMOJI_FONTS}">${emoji}</text>
</svg>`;
  if (typeof window !== "undefined" && window.btoa) {
    return `data:image/svg+xml;base64,${window.btoa(unescape(encodeURIComponent(svg)))}`;
  }
  // SSR / Node fallback — use percent-encoding instead of base64.
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** The meta entries TanStack head() uses to render a <link rel="icon">. */
export function emojiFavicon(emoji: string, bg: string = "transparent") {
  const href = emojiFaviconDataUri(emoji, bg);
  return [
    { rel: "icon", href },
    { rel: "apple-touch-icon", href },
  ];
}
