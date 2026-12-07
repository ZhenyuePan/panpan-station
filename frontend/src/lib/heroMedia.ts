// Session-scoped in-memory Blob URL cache for the two hero clips (~748KB total).
// Preloading them during the blue wave curtain prevents network stalls and
// poster/white flickers on intro -> loop handoff and on SPA returns to Home.
const INTRO_URL = "/media/fv-intro.mp4";
const LOOP_URL = "/media/fv-loop.mp4";

export type HeroSources = {
  intro: string;
  loop: string;
};

let cached: HeroSources | null = null;
let inflight: Promise<HeroSources> | null = null;

async function fetchAsBlobURL(url: string): Promise<string> {
  try {
    const res = await fetch(url, { cache: "force-cache" });
    if (!res.ok) return url;
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch {
    return url;
  }
}

export function getCachedHeroSources(): HeroSources {
  return cached ?? { intro: INTRO_URL, loop: LOOP_URL };
}

export function preloadHeroSources(): Promise<HeroSources> {
  if (cached) return Promise.resolve(cached);
  if (inflight) return inflight;
  inflight = Promise.all([
    fetchAsBlobURL(INTRO_URL),
    fetchAsBlobURL(LOOP_URL),
  ]).then(([intro, loop]) => {
    cached = { intro, loop };
    return cached;
  });
  return inflight;
}
