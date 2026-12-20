export interface FeaturedCountrySeo {
  slug: string;
  isoCode: string;
  name: string;
  regionLabel: string;
  intro: string;
  highlights: string[];
  relatedSlugs: string[];
}

export const FEATURED_COUNTRIES: FeaturedCountrySeo[] = [
  {
    slug: 'tunisia',
    isoCode: 'TN',
    name: 'Tunisia',
    regionLabel: 'North Africa',
    intro:
      'Tune into live radio stations broadcasting from Tunisia — spanning Tunis, Sfax, Sousse, and regional FM networks with Arabic, French, and international programming.',
    highlights: [
      'Explore news, talk, malouf, and contemporary Arabic & pop stations from across Tunisia.',
      'Filter broadcasts directly or switch to the 3D Earth to explore neighboring North African signals.',
    ],
    relatedSlugs: ['france', 'morocco', 'algeria', 'egypt'],
  },
  {
    slug: 'france',
    isoCode: 'FR',
    name: 'France',
    regionLabel: 'Western Europe',
    intro:
      'Stream live French radio stations from Paris, Lyon, Marseille, and beyond — covering public news networks, chanson, jazz, electronic culture, and regional voices.',
    highlights: [
      'Discover national and independent stations streaming live in French and English.',
      'Use WorldWave’s Similar drawer to move seamlessly between jazz, talk, and electro stations.',
    ],
    relatedSlugs: ['germany', 'united-kingdom', 'italy', 'tunisia'],
  },
  {
    slug: 'germany',
    isoCode: 'DE',
    name: 'Germany',
    regionLabel: 'Western Europe',
    intro:
      'Listen to live German radio stations broadcasting rock, techno, classical concerts, and public news from Berlin, Munich, Hamburg, and Cologne.',
    highlights: [
      'Rich catalog of independent web streams, electronic clubs, and regional public broadcasters.',
      'Compare bitrate and codec metadata directly on each station card before pressing play.',
    ],
    relatedSlugs: ['france', 'united-kingdom', 'italy', 'japan'],
  },
  {
    slug: 'japan',
    isoCode: 'JP',
    name: 'Japan',
    regionLabel: 'East Asia',
    intro:
      'Explore live radio stations from Japan — featuring Tokyo city vibes, J-pop, anime soundtracks, jazz cafés, ambient soundscapes, and regional community FM.',
    highlights: [
      'Jump straight into live Japanese broadcasts from any device with HLS-ready streaming.',
      'Save favorite late-night streams locally for instant access when returning to WorldWave.',
    ],
    relatedSlugs: ['united-states', 'united-kingdom', 'germany', 'france'],
  },
  {
    slug: 'united-states',
    isoCode: 'US',
    name: 'United States',
    regionLabel: 'North America',
    intro:
      'Listen to live American radio stations from coast to coast — spanning college indie stations, classic rock, hip-hop, jazz, country, sports, and public news.',
    highlights: [
      'Filter thousands of public internet streams by station name or browse pinned stations on the 3D globe.',
      'Pair live playback with Similar suggestions to discover sister stations across North America.',
    ],
    relatedSlugs: ['united-kingdom', 'france', 'japan', 'germany'],
  },
  {
    slug: 'united-kingdom',
    isoCode: 'GB',
    name: 'United Kingdom',
    regionLabel: 'Northern Europe',
    intro:
      'Stream live UK radio stations broadcasting from London, Manchester, Glasgow, and Bristol — featuring indie music, drum & bass, talk radio, and global news.',
    highlights: [
      'Discover independent community stations alongside widely followed national broadcasts.',
      'Enjoy uninterrupted streaming across pages using WorldWave’s persistent audio bar.',
    ],
    relatedSlugs: ['france', 'germany', 'united-states', 'italy'],
  },
  {
    slug: 'morocco',
    isoCode: 'MA',
    name: 'Morocco',
    regionLabel: 'North Africa',
    intro:
      'Discover live Moroccan radio stations from Casablanca, Rabat, and Marrakech featuring Amazigh, Arabic, French, news, and contemporary North African music.',
    highlights: [
      'Browse regional Maghreb stations and compare live streams alongside Tunisia and Algeria.',
    ],
    relatedSlugs: ['tunisia', 'algeria', 'france', 'spain'],
  },
  {
    slug: 'algeria',
    isoCode: 'DZ',
    name: 'Algeria',
    regionLabel: 'North Africa',
    intro:
      'Listen to live Algerian radio stations broadcasting across Algiers, Oran, and Constantine with cultural programs, rai, news, and international music.',
    highlights: [
      'Explore North African broadcasts geographically on WorldWave’s interactive globe.',
    ],
    relatedSlugs: ['tunisia', 'morocco', 'france', 'egypt'],
  },
  {
    slug: 'egypt',
    isoCode: 'EG',
    name: 'Egypt',
    regionLabel: 'North Africa',
    intro:
      'Tune into live radio stations broadcasting from Egypt, featuring Arabic music, classic repertoire, cultural talk, and regional news from Cairo and Alexandria.',
    highlights: [
      'Explore East-West Mediterranean radio heritage through live streams.',
    ],
    relatedSlugs: ['tunisia', 'algeria', 'morocco', 'italy'],
  },
  {
    slug: 'italy',
    isoCode: 'IT',
    name: 'Italy',
    regionLabel: 'Southern Europe',
    intro:
      'Stream live Italian radio stations from Rome, Milan, and Naples covering pop, opera, classical music, sports commentary, and regional talk.',
    highlights: [
      'Listen to vibrant Mediterranean broadcasts directly in your browser or on Android.',
    ],
    relatedSlugs: ['france', 'spain', 'germany', 'tunisia'],
  },
  {
    slug: 'spain',
    isoCode: 'ES',
    name: 'Spain',
    regionLabel: 'Southern Europe',
    intro:
      'Discover live Spanish radio stations broadcasting from Madrid, Barcelona, and Seville — spanning Latin rhythms, indie rock, flamenco, news, and football talk.',
    highlights: [
      'Connect Spanish-language broadcasts across Europe and Latin America on the 3D globe.',
    ],
    relatedSlugs: ['france', 'italy', 'morocco', 'united-kingdom'],
  },
];

export interface GenreSeoConfig {
  slug: string;
  tag: string;
  name: string;
  headline: string;
  description: string;
  intro: string;
  relatedSlugs: string[];
}

export const GENRE_PAGES: GenreSeoConfig[] = [
  {
    slug: 'jazz',
    tag: 'jazz',
    name: 'Jazz',
    headline: 'Live Jazz Radio Stations Worldwide',
    description:
      'Listen to live jazz radio stations from around the world — smooth jazz, bebop, nu-jazz, and late-night studio streams on WorldWave.',
    intro:
      'From Paris jazz clubs to Tokyo listening bars and New York public stations, explore live jazz radio streams broadcasting around the clock from independent broadcasters.',
    relatedSlugs: ['classical', 'world-music', 'electronic'],
  },
  {
    slug: 'classical',
    tag: 'classical',
    name: 'Classical',
    headline: 'Live Classical Radio Stations Worldwide',
    description:
      'Stream live classical music radio worldwide — symphonies, chamber works, piano, and opera broadcasts from public and independent stations.',
    intro:
      'Discover calm, uninterrupted classical broadcasts spanning baroque, romantic, orchestral, and contemporary chamber repertoire from Europe, North America, and Asia.',
    relatedSlugs: ['jazz', 'world-music', 'news'],
  },
  {
    slug: 'electronic',
    tag: 'electronic',
    name: 'Electronic',
    headline: 'Live Electronic Radio Stations Worldwide',
    description:
      'Tune into live electronic radio stations — house, techno, ambient, downtempo, and underground club broadcasts streamed worldwide on WorldWave.',
    intro:
      'Explore global electronic radio culture from Berlin techno collectives to London pirate-heritage stations and ambient late-night streams across every time zone.',
    relatedSlugs: ['rock', 'jazz', 'world-music'],
  },
  {
    slug: 'news',
    tag: 'news',
    name: 'News',
    headline: 'Live International News Radio Worldwide',
    description:
      'Follow live international news and talk radio from public and independent stations worldwide in English, French, Arabic, German, and more.',
    intro:
      'Hear world events directly from local perspectives — tune into public broadcasters, global journalism networks, and regional talk radio from over 200 countries.',
    relatedSlugs: ['classical', 'world-music', 'rock'],
  },
  {
    slug: 'rock',
    tag: 'rock',
    name: 'Rock',
    headline: 'Live Rock Radio Stations Worldwide',
    description:
      'Stream live rock radio stations globally — classic rock, alternative, indie, metal, and college radio broadcasts curated through Radio-Browser.',
    intro:
      'Jump from classic guitars to indie college stations across the UK, US, Germany, and beyond. Press play once and browse WorldWave without interrupting the music.',
    relatedSlugs: ['electronic', 'jazz', 'news'],
  },
  {
    slug: 'world-music',
    tag: 'world music',
    name: 'World Music',
    headline: 'Live World Music Radio Stations Worldwide',
    description:
      'Discover live world music radio — global rhythms, North African grooves, Latin sounds, folk traditions, and cultural broadcasts on WorldWave.',
    intro:
      'Travel through sound across Africa, the Mediterranean, Asia, and Latin America. World music stations connect local acoustic traditions with modern global scenes.',
    relatedSlugs: ['jazz', 'classical', 'electronic'],
  },
];

export interface GuideArticle {
  slug: string;
  title: string;
  summary: string;
  readingTime: string;
  category: string;
  sections: { heading: string; paragraphs: string[] }[];
  relatedLinks: { label: string; to: string }[];
}

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    slug: 'how-to-listen-to-radio-stations-around-the-world',
    title: 'How to Listen to Radio Stations Around the World',
    summary:
      'A practical guide to tuning into live international FM and web radio from any browser or Android phone without juggling dozens of apps.',
    readingTime: '4 min read',
    category: 'Listening Guide',
    sections: [
      {
        heading: 'Start with geography instead of endless lists',
        paragraphs: [
          'Most traditional internet radio directories present thousands of stations in flat alphabetical tables. That makes discovery feel like work. On WorldWave, you can spin an interactive 3D Earth or dotted globe, hover over any country to preview its broadcast count, and jump straight into live local stations.',
          'When you want quick filtering, the Countries directory groups broadcasters by continent — Africa, Europe, Asia, North America, South America, and Oceania — so finding regional voices takes seconds.',
        ],
      },
      {
        heading: 'Pick streams that match your connection',
        paragraphs: [
          'Each station card displays the broadcast codec and bitrate when provided by the Radio-Browser directory. Higher bitrates (such as 128–320 kbps AAC or MP3) deliver richer music fidelity on Wi-Fi, while lower-bitrate streams stay smooth over mobile connections.',
          'For HTTP-only broadcasters that would normally be blocked on modern HTTPS websites, WorldWave automatically attempts a secure relay fallback so more stations stay playable.',
        ],
      },
      {
        heading: 'Keep your discoveries organized',
        paragraphs: [
          'Tap the heart icon on any station card or in the bottom player to save it locally to Favorites. Your recently played stations also appear inside History, and the Similar button suggests matching broadcasts by genre and country.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Explore the 3D Radio Globe', to: '/explore' },
      { label: 'Browse Radio by Country', to: '/countries' },
      { label: 'Listen to Jazz Radio', to: '/genres/jazz' },
    ],
  },
  {
    slug: 'how-a-3d-radio-globe-works',
    title: 'How a 3D Radio Globe Works',
    summary:
      'An inside look at how WorldWave combines Three.js, D3 geographic projections, real station coordinates, and adaptive audio streaming.',
    readingTime: '5 min read',
    category: 'Engineering',
    sections: [
      {
        heading: 'Two synchronized visualizations',
        paragraphs: [
          'WorldWave ships both a realistic Three.js / React Three Fiber 3D Earth and a lightweight D3/TopoJSON Dotted Wireframe Globe. Real country boundary geometry maps every click accurately back to its ISO country code, so selecting a nation loads its live broadcasts.',
          'Markers are only placed where broadcasters publish genuine latitude and longitude metadata — coordinates are never fabricated. Stations without coordinates remain searchable inside their country directory.',
        ],
      },
      {
        heading: 'Proportional zoom and spatial clustering',
        paragraphs: [
          'Dense metro regions like Paris, Berlin, or Tokyo can contain dozens of stations sharing near-identical coordinates. Clustering groups nearby signals cleanly at planet scale and reveals individual pins proportionally scaled to camera distance as you zoom in.',
        ],
      },
      {
        heading: 'Decoupled control plane and audio playback',
        paragraphs: [
          'Station metadata is fetched, normalized, and cached through a multi-layer pipeline (in-memory LRU, persistent browser cache, HTTP stale-while-revalidate headers, and mirror discovery). Audio itself streams directly from independent broadcasters via HTML5 Audio or HLS.js, remaining uninterrupted even as you navigate routes.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Try the 3D Earth Explorer', to: '/explore' },
      { label: 'Tunisia Radio Stations', to: '/countries/tunisia' },
      { label: 'France Radio Stations', to: '/countries/france' },
    ],
  },
  {
    slug: 'discovering-radio-culture-across-countries',
    title: 'Discovering Radio Culture Across Countries',
    summary:
      'Why live local radio remains one of the most authentic ways to hear languages, music scenes, and perspectives from across the planet.',
    readingTime: '4 min read',
    category: 'Culture',
    sections: [
      {
        heading: 'Every region has a distinct sonic signature',
        paragraphs: [
          'Algorithmic playlists often flatten regional character into the same global tracks. Live radio does the opposite: tune into Tunisia or Morocco during the evening for North African grooves and bilingual call-in shows; switch to Japan at midnight for ambient city soundscapes; drop into Germany or the UK for independent DJ residencies.',
        ],
      },
      {
        heading: 'A practical companion for language learners',
        paragraphs: [
          'Listening to natural-speed news and talk broadcasts helps language learners pick up everyday phrasing, intonation, and regional accents far better than isolated textbook drills. WorldWave’s language filter on Discover lets you narrow directly into French, Arabic, German, Japanese, English, Spanish, and dozens more.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Tunisia Radio', to: '/countries/tunisia' },
      { label: 'Japan Radio', to: '/countries/japan' },
      { label: 'World Music Stations', to: '/genres/world-music' },
    ],
  },
  {
    slug: 'finding-radio-stations-by-language-and-genre',
    title: 'How to Find Radio Stations by Language and Genre',
    summary:
      'Use WorldWave’s search, tag clusters, language filters, and Similar drawer to uncover independent broadcasts that match your mood.',
    readingTime: '3 min read',
    category: 'Discovery Tips',
    sections: [
      {
        heading: 'Combine genre hubs with country filters',
        paragraphs: [
          'Dedicated genre hubs like Jazz, Classical, Electronic, News, Rock, and World Music gather popular real-time streams matching those Radio-Browser tags. From there, open the player’s Similar & Suggested panel to discover adjacent broadcasts sharing the same primary genre or country.',
        ],
      },
      {
        heading: 'Search smart with partial names and languages',
        paragraphs: [
          'On the Discover page, the debounced search bar queries station names live while tag and language selectors refine the stream list instantly. Results are cached in your browser so revisiting a favorite filter feels immediate.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Explore Electronic Radio', to: '/genres/electronic' },
      { label: 'Explore News Radio', to: '/genres/news' },
      { label: 'Open Discover Search', to: '/' },
    ],
  },
];

export function resolveCountryParam(param: string): {
  isoCode: string;
  featured: FeaturedCountrySeo | null;
} {
  const clean = param.trim().toLowerCase();
  const bySlug = FEATURED_COUNTRIES.find((c) => c.slug === clean);
  if (bySlug) {
    return { isoCode: bySlug.isoCode, featured: bySlug };
  }
  const upper = clean.toUpperCase();
  const byIso = FEATURED_COUNTRIES.find((c) => c.isoCode === upper) ?? null;
  return { isoCode: upper, featured: byIso };
}

export function getFeaturedCountryByIso(isoCode: string): FeaturedCountrySeo | null {
  return FEATURED_COUNTRIES.find((c) => c.isoCode === isoCode.toUpperCase()) ?? null;
}

export function getGenreBySlug(slug: string): GenreSeoConfig | null {
  return GENRE_PAGES.find((g) => g.slug === slug.trim().toLowerCase()) ?? null;
}

export function getGuideBySlug(slug: string): GuideArticle | null {
  return GUIDE_ARTICLES.find((a) => a.slug === slug.trim().toLowerCase()) ?? null;
}
