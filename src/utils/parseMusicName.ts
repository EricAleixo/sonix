export interface ParsedMusic {
  title: string;
  artist: string;
  artists: string[];       // lista separada de artistas principais
  album?: string;
  feat?: string;           // artistas do feat, unidos por ", "
  featArtists?: string[];  // mesmos artistas em array
  year?: string;
  remix?: string;
}

// ---------------------------------------------------------------------------
// Padrões
// ---------------------------------------------------------------------------

/** Separadores de múltiplos artistas: vírgula, &, +, ×, "e", "and" */
const ARTIST_SEPARATORS = /\s*(?:,|&|×|\+)\s*|\s+e\s+|\s+and\s+/i;

/**
 * feat no FINAL de qualquer segmento de texto.
 * Captura: "ft. A", "feat. A & B", "(feat. A)", "[feat. A]"
 * Não "come" além do fechamento do parêntese/colchete.
 */
const FEAT_SUFFIX =
  /\s*[\[(]?\s*(?:ft\.?|feat\.?|featuring)\s+([^\]([)]+?)[\])]?\s*$/i;

/**
 * feat dentro de parênteses misturado com álbum/ano.
 * Para de capturar antes de "/" ou "⧸".
 * Aceita múltiplos artistas separados por vírgula/& antes da barra.
 */
const FEAT_IN_PAREN =
  /(?:ft\.?|feat\.?|featuring)\s+([^\/⧸,]+(?:(?:,|&|\+)\s*[^\/⧸,]+)*)/i;

/** Remix / edit / mix / versão em parênteses ou colchetes */
const REMIX_PATTERN =
  /[\[(]([^\])]*?(?:remix|edit|mix|version|vip|bootleg|rework)[^\])]*)[\])]/i;

/** Ano isolado no final: (2020), [2020], /2020, ⧸2020 */
const YEAR_PATTERN =
  /(?:[\[(]\s*(\d{4})\s*[\])]|(?:\/|⧸)\s*(\d{4}))\s*$/;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normalizeSeparators(str: string): string {
  return str.replace(/⧸/g, "/").replace(/\s{2,}/g, " ").trim();
}

function splitArtists(raw: string): string[] {
  return raw
    .split(ARTIST_SEPARATORS)
    .map((a) => a.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Parser principal
// ---------------------------------------------------------------------------

export function parseMusicName(filename: string): ParsedMusic {
  let name = normalizeSeparators(filename.replace(/\.[^.]+$/, "").trim());

  let artist = "";
  let artists: string[] = [];
  let title = "";
  let album = "";
  let feat = "";
  let featArtists: string[] = [];
  let year = "";
  let remix = "";

  // 1. Remix/edit antes de qualquer análise
  const remixMatch = name.match(REMIX_PATTERN);
  if (remixMatch) {
    remix = remixMatch[1].trim();
    name = name.replace(remixMatch[0], "").trim();
  }

  // 2. Divide em "Artista(s) - Título ..."
  const parts = name.split(/\s+-\s+/);

  if (parts.length >= 2) {
    let artistRaw = parts[0].trim();
    const rest = parts.slice(1).join(" - ");

    // 2a. feat no segmento do artista: "Kanye West ft. Jay-Z & Frank Ocean"
    const featInArtist = artistRaw.match(FEAT_SUFFIX);
    if (featInArtist) {
      feat = featInArtist[1].trim();
      artistRaw = artistRaw.replace(featInArtist[0], "").trim();
    }

    artist = artistRaw;

    // 3. Processa o resto (título ± parênteses)
    const parenMatch = rest.match(/^(.*?)\s*\(([^)]+)\)\s*$/);

    if (parenMatch) {
      title = parenMatch[1].trim();
      let info = parenMatch[2].trim();

      // 3a. feat dentro dos parênteses (somente se ainda não detectado)
      if (!feat) {
        const featInParen = info.match(FEAT_IN_PAREN);
        if (featInParen) {
          feat = featInParen[1].trim();
          info = info
            .replace(featInParen[0], "")
            .replace(/^[\s,\/⧸]+|[\s,\/⧸]+$/g, "")
            .trim();
        }
      } else {
        info = info
          .replace(FEAT_IN_PAREN, "")
          .replace(/^[\s,\/⧸]+|[\s,\/⧸]+$/g, "")
          .trim();
      }

      // 3b. Ano no que restou do info
      const yearMatch = info.match(YEAR_PATTERN);
      if (yearMatch) year = (yearMatch[1] ?? yearMatch[2]).trim();

      // 3c. Álbum
      album = info
        .replace(YEAR_PATTERN, "")
        .replace(/[\s\/⧸]+$/, "")
        .trim();
    } else {
      // Sem parênteses: feat pode estar no final do título
      const featInTitle = rest.match(FEAT_SUFFIX);
      if (featInTitle && !feat) {
        feat = featInTitle[1].trim();
        title = rest.replace(featInTitle[0], "").trim();
      } else {
        const yearMatch = rest.match(YEAR_PATTERN);
        if (yearMatch) {
          year = (yearMatch[1] ?? yearMatch[2]).trim();
          title = rest.replace(YEAR_PATTERN, "").trim();
        } else {
          title = rest.trim();
        }
      }
    }

    // 4. Divide artista(s) em array
    artists = splitArtists(artist);
    artist = artists.join(", ");
  } else {
    // Sem " - ": arquivo com título apenas (sem artista identificável)
    title = name;
    const featInTitle = title.match(FEAT_SUFFIX);
    if (featInTitle) {
      feat = featInTitle[1].trim();
      title = title.replace(featInTitle[0], "").trim();
    }
  }

  // 5. Divide artistas do feat em array
  if (feat) {
    featArtists = splitArtists(feat);
    feat = featArtists.join(", ");
  }

  return {
    title,
    artist,
    artists,
    album: album || undefined,
    feat: feat || undefined,
    featArtists: featArtists.length > 0 ? featArtists : undefined,
    year: year || undefined,
    remix: remix || undefined,
  };
}