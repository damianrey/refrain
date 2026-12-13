// Dados fictícios do modo demonstração: artistas, álbuns e faixas inventados,
// com capas geradas em SVG, para mostrar o site sem login no Spotify.
export const DEMO_TOKEN = "demo";

const CATALOG = [
  { artist: "Lumen Park", genres: ["indie pop", "dream pop"], album: "Horas Douradas", year: 2023, tracks: ["Luz de Janeiro", "Maré Baixa", "Cartas Sem Endereço", "Verão Eterno"] },
  { artist: "Rio Vermelho", genres: ["mpb", "bossa nova"], album: "Fim de Tarde", year: 2021, tracks: ["Janela Aberta", "Café com Saudade", "Pelas Ruas do Sul", "Vento Manso"] },
  { artist: "The Paper Tides", genres: ["indie rock", "alternative rock"], album: "Low Water Mark", year: 2022, tracks: ["Static Summer", "Lanterns", "Paper Boats", "Stay Awake"] },
  { artist: "Noturna", genres: ["synthwave", "electronic"], album: "Cidade 3AM", year: 2024, tracks: ["Neon na Chuva", "Última Linha", "Rodovia", "Pulso Azul"] },
  { artist: "Cinza Azul", genres: ["lo-fi", "chillhop"], album: "Chuva na Janela", year: 2020, tracks: ["Estudo no. 4", "Pão Quente", "Domingo Cinza", "Fita Velha"] },
  { artist: "Marlow Hayes", genres: ["folk", "singer-songwriter"], album: "Salt & Pine", year: 2019, tracks: ["Old Hands", "Harbor Light", "Where the Creek Bends", "Slow Wind"] },
  { artist: "Velvet Static", genres: ["indie rock", "dream pop"], album: "Afterimage", year: 2023, tracks: ["Glass Hours", "Overexposed", "Violet Room", "Faint Signal"] },
  { artist: "Aurora Seca", genres: ["mpb", "indie pop"], album: "Terra Firme", year: 2022, tracks: ["Raiz", "Chão de Estrelas", "Sertão Azul", "Casa Cheia"] },
  { artist: "Neon Harbor", genres: ["synthwave", "electronic"], album: "Night Drive Club", year: 2021, tracks: ["Chrome Heart", "Afterglow", "Midnight Run", "Digital Rain"] },
  { artist: "Coral Atlas", genres: ["bossa nova", "chillhop"], album: "Mapas de Sal", year: 2024, tracks: ["Praia Vazia", "Sol de Inverno", "Brisa Lenta", "Rota Azul"] },
];

const cover = (seed, label) => {
  const hue = (seed * 47) % 360;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${hue},70%,52%)"/>` +
    `<stop offset="1" stop-color="hsl(${(hue + 55) % 360},65%,28%)"/></linearGradient></defs>` +
    `<rect width="640" height="640" fill="url(#g)"/>` +
    `<circle cx="${180 + (seed % 5) * 70}" cy="${220 + (seed % 3) * 80}" r="${120 + (seed % 4) * 25}" fill="hsla(${(hue + 160) % 360},80%,70%,0.28)"/>` +
    `<text x="40" y="590" font-family="sans-serif" font-size="64" font-weight="700" fill="rgba(255,255,255,0.85)">${label[0]}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const artists = CATALOG.map((entry, index) => ({
  id: `demo-artist-${index}`,
  uri: `demo:artist:${index}`,
  name: entry.artist,
  genres: entry.genres,
  popularity: 88 - index * 4,
  images: [{ url: cover(index + 3, entry.artist) }],
}));

const albums = CATALOG.map((entry, index) => ({
  id: `demo-album-${index}`,
  uri: `demo:album:${index}`,
  name: entry.album,
  release_date: `${entry.year}-05-01`,
  images: [{ url: cover(index, entry.album) }],
  artists: [{ name: entry.artist }],
}));

const tracks = CATALOG.flatMap((entry, artistIndex) =>
  entry.tracks.map((name, trackIndex) => ({
    id: `demo-track-${artistIndex}-${trackIndex}`,
    uri: `demo:track:${artistIndex}:${trackIndex}`,
    name,
    duration_ms: 168000 + ((artistIndex * 31 + trackIndex * 47) % 90) * 1000,
    artists: [{ name: entry.artist }],
    album: albums[artistIndex],
    // Posição no ranking: a faixa 1 de cada álbum vem primeiro
    order: trackIndex * CATALOG.length + artistIndex,
  }))
)
  .sort((a, b) => a.order - b.order)
  .map(({ order, ...track }) => track);

// Cada período reordena o ranking, para a troca de abas parecer real
const rotate = (list, timeRange) => {
  const shift = { short_term: 0, medium_term: 5, long_term: 11 }[timeRange] ?? 0;
  const offset = shift % list.length;
  return [...list.slice(offset), ...list.slice(0, offset)];
};

const page = (list, params) => {
  const limit = Number(params.get("limit")) || 20;
  const offset = Number(params.get("offset")) || 0;
  return { items: list.slice(offset, offset + limit) };
};

// Responde no lugar da API do Spotify, para as URLs que o site consulta
export const getDemoResponse = (url) => {
  const { pathname, searchParams } = new URL(url);
  const timeRange = searchParams.get("time_range");

  if (pathname.endsWith("/me/top/tracks")) return page(rotate(tracks, timeRange), searchParams);
  if (pathname.endsWith("/me/top/artists")) return page(rotate(artists, timeRange), searchParams);
  if (pathname.endsWith("/me/player/recently-played")) {
    const now = Date.now();
    const items = rotate(tracks, "medium_term")
      .slice(0, Number(searchParams.get("limit")) || 20)
      .map((track, index) => ({
        track,
        // Intervalos crescentes: de minutos a alguns dias atrás
        played_at: new Date(now - (index + 1) * (index + 1) * 4.5 * 60000).toISOString(),
      }));
    return { items };
  }
  throw new Error(`Rota sem dados de demonstração: ${pathname}`);
};
