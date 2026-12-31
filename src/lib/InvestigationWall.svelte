<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";
  import { boardTarget } from "./exploration";
  import { clues, type ClueId } from "./clues";
  import HousePlaque from "./HousePlaque.svelte";
  import FramedPrint from "./FramedPrint.svelte";
  import Block from "./Block.svelte";

  let {
    pins,
    inspect,
    timber,
    leather,
  }: {
    pins: ClueId[];
    inspect: (id: string) => void;
    timber: Texture;
    leather: Texture;
  } = $props();
</script>

<T.Group
  position={[boardTarget.x, 1.57, boardTarget.z]}
  onclick={() => inspect(boardTarget.id)}
>
  <Block
    at={[0, 0, 0]}
    size={[2.72, 1.8, 0.11]}
    color="#875931"
    grain={timber}
  />
  <Block
    at={[0, 0, 0.05]}
    size={[2.6, 1.68, 0.04]}
    color="#cfa25c"
    metalness={0.25}
  />
  <Block
    at={[0, 0, 0.07]}
    size={[2.55, 1.63, 0.035]}
    color="#ae6847"
    grain={leather}
  />
  <T.Group position={[0, 0.59, 0.12]}>
    <HousePlaque text="The Fourth Opinion" width={1.45} height={0.3} />
  </T.Group>
  {#each [-1, 1] as side}
    <T.Group position={[side * 0.91, 0.07, 0.135]} rotation.z={side * 0.12}>
      <FramedPrint width={0.46} index={side < 0 ? 0 : 4} />
    </T.Group>
    <Block
      at={[side * 0.45, 0.03, 0.12]}
      size={[0.95, 0.012, 0.01]}
      rotation={[0, 0, side * 0.21]}
      color={side < 0 ? "#dda531" : "#851c1c"}
    />
  {/each}
  {#if !pins.length}
    <T.Group position={[0, 0, 0.15]} rotation.z={-0.05}>
      <Block at={[0, 0, 0]} size={[0.56, 0.72, 0.017]} color="#eed4a5" />
      {#each [0, 1, 2, 3, 4] as n}
        <Block
          at={[-0.02, 0.19 - n * 0.064, 0.012]}
          size={[n === 4 ? 0.26 : 0.42, 0.019, 0.012]}
          color="#573225"
        />
      {/each}
      <T.Mesh position={[0, 0.32, 0.022]}>
        <T.SphereGeometry args={[0.03, 12, 8]} /><T.MeshStandardMaterial
          color="#992323"
        />
      </T.Mesh>
    </T.Group>
  {:else}
    {#each pins as id, index}
      <T.Group
        position={[
          ((index % 3) - 1) * 0.78,
          0.25 - Math.floor(index / 3) * 0.26,
          0.21,
        ]}
      >
        <HousePlaque text={clues[id].title} width={0.76} height={0.22} />
      </T.Group>
    {/each}
  {/if}
  <T.PointLight
    position={[0, 0.97, 0.7]}
    color="#ffc982"
    intensity={4.3}
    distance={2.7}
  />
</T.Group>
