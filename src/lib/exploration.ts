import {
  doorDestination,
  doorsIn,
  mansion,
  packetsIn,
  roomNames,
  type RoomName,
} from "./mansion";
export { roomNames, type RoomName } from "./mansion";

export type Pose = { x: number; z: number; yaw: number };
export type Move =
  "forward" | "back" | "left" | "right" | "turnLeft" | "turnRight";
type Target = { id: string; label: string; x: number; z: number };

export const entryStart: Pose = { x: 0.22, z: 3.38, yaw: 0 };
export const atticStart: Pose = { x: 0.34, z: 3.02, yaw: 0.09 };
export const glassLocation = [2.42, 1.055, -1.62] as const;
export const recordLocation = [2.4, 1.06, -6.74] as const;

const workshopFinds: Target[] = [
  { id: "carbon", label: "Open the drawer", x: -0.32, z: 2.1 },
  { id: "vestige", label: "Open the notebook", x: -1.6, z: 1.25 },
  {
    id: "glass",
    label: "Inspect the glass",
    x: glassLocation[0],
    z: glassLocation[2],
  },
  {
    id: "record",
    label: "Inspect the record player",
    x: recordLocation[0],
    z: recordLocation[2],
  },
];

export const boardTarget = {
  id: "board",
  label: "Open investigation board",
  x: -1.13,
  z: -5.98,
};
export const phoneTarget = {
  id: "phone",
  label: "Pick up the telephone",
  x: 0.1,
  z: -1.65,
};

const roomTargets = Object.fromEntries(
  mansion.flat().map((room) => [
    room,
    [
      ...doorsIn(room).map(({ id, to, position }) => ({
        id,
        label:
          to === "attic"
            ? "Try the attic door"
            : "Enter " + roomNames[to].slice(4).toLowerCase(),
        x: position[0],
        z: position[2],
      })),
      ...packetsIn(room).map(({ id, title, x, z }) => ({
        id,
        label: "Search " + title.toLowerCase(),
        x,
        z,
      })),
      ...(room === "entry" ? [boardTarget] : []),
      ...(room === "parlor" ? [phoneTarget] : []),
      ...(room === "workshop" ? workshopFinds : []),
    ],
  ]),
) as Record<RoomName, Target[]>;

export const roomForDoor = doorDestination;

export function arrive(room: RoomName, from?: RoomName): Pose {
  if (room === "attic") return { ...atticStart };
  const portal = doorsIn(room).find(({ to }) => to === from);
  if (!portal) return { ...entryStart };
  const [x, , z] = portal.position;
  const spacing = 1.12;
  return {
    x: x + Math.sin(portal.yaw) * spacing,
    z: z + Math.cos(portal.yaw) * spacing,
    yaw: portal.yaw + Math.PI,
  };
}

export const walkKeys: Record<string, Move> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  KeyD: "right",
  ArrowLeft: "turnLeft",
  ArrowRight: "turnRight",
};

function canStand(room: RoomName, x: number, z: number) {
  if (room === "attic") {
    return (
      Math.abs(x) <= 2.55 &&
      z >= -1.89 &&
      z <= 4.25 &&
      !(x > -0.89 && x < 1.72 && z > -0.53 && z < 1.08)
    );
  }
  if (room === "workshop") {
    return (
      x >= -2.49 &&
      x <= 2.23 &&
      z >= -8.87 &&
      z <= 4.72 &&
      !(x < 0.32 && z > 0.51 && z < 2.43) &&
      !(x < -1.19 && z < 1.13 && z > -7.19)
    );
  }
  if (
    room === "parlor" &&
    Math.hypot(x - phoneTarget.x, z - phoneTarget.z) < 0.55
  )
    return false;
  if (Math.abs(x) > 2.56 || z < -5.74 || z > 4.16) return false;
  return !packetsIn(room).some(
    (packet) => Math.abs(x - packet.x) < 0.57 && Math.abs(z - packet.z) < 0.48,
  );
}

export function walk(
  pose: Pose,
  room: RoomName,
  moves: ReadonlySet<Move>,
  seconds: number,
): Pose {
  const yaw =
    pose.yaw +
    (Number(moves.has("turnLeft")) - Number(moves.has("turnRight"))) *
      seconds *
      1.65;
  const forward = Number(moves.has("forward")) - Number(moves.has("back"));
  const side = Number(moves.has("right")) - Number(moves.has("left"));
  const distance = (seconds * 2.15) / (forward && side ? Math.SQRT2 : 1);
  const nextX =
    pose.x + (Math.cos(yaw) * side - Math.sin(yaw) * forward) * distance;
  const nextZ =
    pose.z - (Math.cos(yaw) * forward + Math.sin(yaw) * side) * distance;
  const x = canStand(room, nextX, pose.z) ? nextX : pose.x;
  const z = canStand(room, x, nextZ) ? nextZ : pose.z;
  const movement = Math.hypot(x - pose.x, z - pose.z, yaw - pose.yaw);
  return movement < 0.000001 ? pose : { x, z, yaw };
}

function reach(id: string) {
  if (roomForDoor(id)) return 1.48;
  return id.startsWith("packet-") ? 1.67 : 2.4;
}

export function canReach(pose: Pose, room: RoomName, id: string) {
  const target = roomTargets[room].find((item) => item.id === id);
  return Boolean(
    target && Math.hypot(pose.x - target.x, pose.z - target.z) <= reach(id),
  );
}

export function nearbyTarget(pose: Pose, room: RoomName) {
  let best: Target | undefined;
  let bestScore = -Infinity;
  for (const candidate of roomTargets[room]) {
    const dx = candidate.x - pose.x;
    const dz = candidate.z - pose.z;
    const distance = Math.hypot(dx, dz);
    if (distance > reach(candidate.id)) continue;
    const alignment =
      distance < 0.3
        ? 1
        : (-Math.sin(pose.yaw) * dx - Math.cos(pose.yaw) * dz) / distance;
    const score = alignment * 1.52 - distance * 0.35;
    if (alignment < 0.18 || score < bestScore) continue;
    best = candidate;
    bestScore = score;
  }
  return best;
}
