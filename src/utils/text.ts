const BLOCK_TAG_PATTERN = /<\/?(?:address|article|aside|blockquote|br|div|dl|dt|dd|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|table|tbody|td|tfoot|th|thead|tr|ul)[^>]*>/gi;
const HTML_TAG_PATTERN = /<[^>]+>/g;

export interface ExtractedWebpage {
  title?: string;
  text: string;
}

export function sanitizeText(input: string): string {
  return input
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function extractWebpageContent(html: string): ExtractedWebpage {
  const title = extractTitle(html);
  const body = extractBody(html);
  const primaryRegion = extractPrimaryRegion(body) ?? body;
  const withoutNoise = primaryRegion
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<template[\s\S]*?<\/template>/gi, " ");

  const text = htmlToText(withoutNoise);
  const fallback = htmlToText(html);

  return {
    title,
    text: text || fallback
  };
}

function extractTitle(html: string): string | undefined {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i);
  const twitterTitleMatch = html.match(/<meta[^>]+name=["']twitter:title["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i);

  return sanitizeText(decodeHtmlEntities(titleMatch?.[1] ?? ogTitleMatch?.[1] ?? twitterTitleMatch?.[1] ?? ""));
}

function extractBody(html: string): string {
  return html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html;
}

function extractPrimaryRegion(html: string): string | undefined {
  const regionPatterns = [
    /<main[^>]*>([\s\S]*?)<\/main>/i,
    /<article[^>]*>([\s\S]*?)<\/article>/i,
    /<section[^>]+id=["'][^"']*(?:content|main)[^"']*["'][^>]*>([\s\S]*?)<\/section>/i,
    /<div[^>]+id=["'][^"']*(?:content|main)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i
  ];

  for (const pattern of regionPatterns) {
    const match = html.match(pattern);
    const candidate = match?.[1];
    if (candidate && htmlToText(candidate).length >= 40) {
      return candidate;
    }
  }

  return undefined;
}

function htmlToText(html: string): string {
  return sanitizeText(
    decodeHtmlEntities(
      html
        .replace(BLOCK_TAG_PATTERN, "\n")
        .replace(HTML_TAG_PATTERN, " ")
    )
  );
}

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    const normalized = entity.toLowerCase();

    if (normalized.startsWith("#x")) {
      return safeFromCodePoint(Number.parseInt(normalized.slice(2), 16), match);
    }

    if (normalized.startsWith("#")) {
      return safeFromCodePoint(Number.parseInt(normalized.slice(1), 10), match);
    }

    switch (normalized) {
      case "amp":
        return "&";
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "quot":
        return "\"";
      case "apos":
      case "#39":
        return "'";
      case "nbsp":
        return " ";
      case "mdash":
        return "-";
      case "ndash":
        return "-";
      case "hellip":
        return "...";
      case "copy":
        return "(c)";
      case "reg":
        return "(r)";
      case "trade":
        return "(tm)";
      default:
        return match;
    }
  });
}

function safeFromCodePoint(value: number, fallback: string): string {
  if (!Number.isFinite(value) || value <= 0 || value > 0x10ffff) {
    return fallback;
  }

  try {
    return String.fromCodePoint(value);
  } catch {
    return fallback;
  }
}
