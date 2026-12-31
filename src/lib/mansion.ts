import { hasExhibit, exhibits } from "./clues";
import { exhibition, type Find } from "./archive";

export const mansion = [
  ["attic", "gallery", "control"],
  ["parlor", "entry", "library"],
  ["workshop", "cellar", "back"],
] as const;

export type RoomName = (typeof mansion)[number][number];
export type ArchiveWing = Exclude<RoomName, "attic" | "entry" | "workshop">;

export const roomNames: Record<RoomName, string> = {
  attic: "The Attic",
  gallery: "The Gallery",
  control: "The Control Room",
  parlor: "The Parlor",
  entry: "The Entry Hall",
  library: "The Library",
  workshop: "The Workshop",
  cellar: "The Lower Cellar",
  back: "The Back Hall",
};

export const wingTitles: Record<ArchiveWing, string[]> = {
  gallery: ["Finished work", "Challenge entries", "The remaining exhibits"],
  control: [
    "The automation ledger",
    "Attribution records",
    "Tools and decisions",
  ],
  parlor: [
    "Notes on how the work got done",
    "Community letters",
    "Field correspondence",
  ],
  library: ["Collected essays", "Working notebooks", "Further reading"],
  cellar: [
    "Unfinished experiments",
    "Alternate approaches",
    "Abandoned branches",
  ],
  back: ["Tools for other people", "Field projects", "Dispatch records"],
};

const projectWings: Partial<Record<string, ArchiveWing>> = {
  "project-vestige": "gallery",
  "project-gravespeaker": "gallery",
  "project-legacy-smelter": "gallery",
  "project-save-the-sun": "gallery",
  "project-unearthed": "gallery",
  "project-soundboard": "gallery",
  "project-rai-commit-badge": "control",
  "project-rai-lint": "control",
  "project-rai-attribution-bench": "control",
  "project-delegate-action": "control",
  "project-eslint-config-echo": "control",
  "project-admin-things": "control",
  "project-devto-mirror": "control",
  "project-commit-chronicles": "control",
  "project-multivert": "cellar",
  "project-my-hermantic-agent": "cellar",
  "project-awesome-ai": "cellar",
  "project-underfoot-underground-travel-planner": "cellar",
  "project-npm-nodejs-template": "cellar",
};

const postWings: [RegExp, ArchiveWing][] = [
  [
    /gravespeaker|solstice|oracle and the wolf|forged between|the dragon|giving the person|coal mine behind/i,
    "gallery",
  ],
  [
    /signing your name|credit did|gh stack|git trailers|nine months|commit chronicles|write to my database/i,
    "control",
  ],
  [
    /farewell|proper goodbye|what do you do while|years of friendship|recreated management|happen to have/i,
    "parlor",
  ],
  [
    /side quests|i genuinely meant|code review|stopped reviewing|setup is|skills aren’t/i,
    "cellar",
  ],
];

const collections: Record<ArchiveWing, Find[]> = {
  gallery: [],
  control: [],
  parlor: [],
  library: [],
  cellar: [],
  back: [],
};

for (const find of exhibition.gallery) {
  collections[projectWings[find.id] ?? "back"].push(find);
}
for (const find of exhibition.library) {
  const destination = postWings.find(([pattern]) =>
    pattern.test(find.title),
  )?.[1];
  collections[destination ?? "library"].push(find);
}

export type Packet = {
  id: string;
  title: string;
  x: number;
  z: number;
  finds: Find[];
};

const stations = [
  { x: -1.39, z: 1.45 },
  { x: 1.36, z: -0.39 },
  { x: -1.39, z: -2.49 },
  { x: 1.37, z: -4.25 },
  { x: 1.41, z: 2.65 },
];

const packetsByRoom = Object.fromEntries(
  Object.entries(collections).map(([room, entries]) => {
    const name = room as ArchiveWing;
    const size = Math.min(6, Math.ceil(entries.length / 2));
    const count = Math.ceil(entries.length / (size || 1));
    const packets = Array.from({ length: count }, (_, index): Packet => ({
      id: "packet-" + name + "-" + index,
      title:
        index === 0 && hasExhibit(name)
          ? exhibits[name].title
          : (wingTitles[name][index] ?? "Additional evidence " + (index + 1)),
      ...stations[index],
      finds: entries.slice(index * size, index * size + size),
    }));
    return [name, packets];
  }),
) as Record<ArchiveWing, Packet[]>;

export function packetsIn(room: RoomName): Packet[] {
  if (room === "attic" || room === "workshop" || room === "entry") return [];
  return packetsByRoom[room];
}

type Direction = "north" | "east" | "south" | "west";

export type ManorDoor = {
  id: string;
  to: RoomName;
  position: [number, number, number];
  yaw: number;
  direction: Direction;
};

const doorPositions: Record<Direction, [number, number, number]> = {
  north: [1.18, 0.02, -6.02],
  east: [2.92, 0.02, -1.65],
  south: [-0.36, 0.02, 4.44],
  west: [-2.92, 0.02, 0.92],
};
const doorYaw: Record<Direction, number> = {
  north: 0,
  east: -Math.PI / 2,
  south: Math.PI,
  west: Math.PI / 2,
};

const specialDoorPositions: Partial<
  Record<RoomName, Partial<typeof doorPositions>>
> = {
  workshop: { north: [1.39, 0.025, -9.15], east: [2.92, 0.02, -3.81] },
  attic: { east: [2.72, 0.025, 1.72], south: [-2.12, 0.025, 4.22] },
};

export function doorsIn(room: RoomName): ManorDoor[] {
  const row = mansion.findIndex((rooms: readonly RoomName[]) =>
    rooms.includes(room),
  );
  const rooms: readonly RoomName[] = mansion[row];
  const column = rooms.indexOf(room);
  const directions: [Direction, number, number][] = [
    ["north", -1, 0],
    ["east", 0, 1],
    ["south", 1, 0],
    ["west", 0, -1],
  ];
  return directions.flatMap(([direction, dy, dx]) => {
    const to = mansion[row + dy]?.[column + dx];
    if (!to) return [];
    const position =
      specialDoorPositions[room]?.[direction] ?? doorPositions[direction];
    return [
      { id: "door-" + to, to, position, yaw: doorYaw[direction], direction },
    ];
  });
}

export function doorDestination(id: string) {
  if (!id.startsWith("door-")) return undefined;
  return mansion.flat().find((room) => "door-" + room === id);
}
