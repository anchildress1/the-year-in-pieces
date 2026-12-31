import collection from "./archive-2026.json" with { type: "json" };

export type Find = {
  id: string;
  type: string;
  title: string;
  object: string;
  description: string;
  color: string;
  link?: string;
  action?: string;
  date?: string;
};

export const finds: readonly Find[] = [
  {
    id: "carbon",
    type: "Project",
    title: "Carbon Trace",
    object: "Trace specimen",
    description:
      "A diamond wakes up under pressure. Ashley built its journey as an interactive web piece with painted scenes, narration, and light.",
    link: "https://carbon-trace.anchildress1.dev",
    action: "Open Carbon Trace",
    color: "#e6a662",
  },
  {
    id: "vestige",
    type: "DEV post",
    title: "Vestige, in Ashley’s words",
    object: "Workbench notebook",
    description:
      "The write-up on Vestige and Gemma 4. The published title makes a fairly specific promise about what it won’t blow.",
    link: "https://dev.to/anchildress1/vestige-a-gemma-4-brain-tracker-that-wont-blow-smoke-up-your-ass-5caf",
    action: "Read on DEV",
    color: "#d58f80",
  },
  {
    id: "glass",
    type: "Stained glass",
    title: "Copper foil and colored glass",
    object: "Glass sample",
    description:
      "Copper foil wraps each piece so it can be soldered to the next. The sample on the bench and the attic window are original prototype pieces.",
    color: "#82baa1",
  },
  {
    id: "record",
    type: "Spotify",
    title: "A record for the workshop",
    object: "Record player",
    description:
      "Add a public Spotify track, album, or playlist link to load the player.",
    color: "#a69ac6",
  },
  ...collection.projects,
  ...collection.posts,
];

export const exhibition = {
  gallery: collection.projects,
  library: collection.posts,
};

export function spotifyShare(value: string) {
  const match =
    /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist)\/([a-z0-9]{22})(?:[?#].*)?$/i.exec(
      value.trim(),
    );
  if (!match) return undefined;

  const [, type, id] = match;
  return {
    url: `https://open.spotify.com/${type.toLowerCase()}/${id}`,
    embed: `https://open.spotify.com/embed/${type.toLowerCase()}/${id}`,
  };
}
