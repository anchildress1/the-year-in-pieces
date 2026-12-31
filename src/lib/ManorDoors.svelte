<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";
  import ManorArch from "./ManorArch.svelte";
  import HousePlaque from "./HousePlaque.svelte";
  import { doorsIn, roomNames, type RoomName } from "./mansion";

  let {
    room,
    doorMap,
    canOpen,
    inspect,
  }: {
    room: RoomName;
    doorMap: Texture;
    canOpen: boolean;
    inspect: (id: string) => void;
  } = $props();

  const doors = $derived(doorsIn(room));
</script>

{#each doors as door (door.id)}
  <T.Group
    position={door.position}
    rotation.y={door.yaw}
    scale={[1.05, 1.39, 1]}
  >
    <ManorArch
      door={doorMap}
      unlocked={door.to !== "attic" || canOpen}
      enter={() => inspect(door.id)}
    />
    <T.Group position={[0, 1.88, 0.055]}>
      <HousePlaque
        text={roomNames[door.to].slice(4)}
        width={0.9}
        height={0.23}
      />
    </T.Group>
  </T.Group>
{/each}
