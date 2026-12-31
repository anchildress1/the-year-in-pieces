<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";
  import Block from "./Block.svelte";
  let {
    unlocked,
    enter,
    door,
  }: { unlocked: boolean; enter: () => void; door: Texture } = $props();
</script>

<T.Group onclick={enter}>
  <Block at={[0, 0.89, 0]} size={[1.22, 1.78, 0.115]} color="#492719" />
  <Block at={[0, 1.72, 0.055]} size={[1.35, 0.08, 0.17]} color="#956139" />
  {#each [-1, 1] as side}
    <Block
      at={[side * 0.55, 0.87, 0.067]}
      size={[0.026, 1.71, 0.06]}
      color="#c1995a"
      metalness={0.42}
    />
  {/each}
  <T.Mesh position={[0, 0.84, 0.07]}>
    <T.PlaneGeometry args={[1.03, 1.68]} />
    <T.MeshStandardMaterial
      map={door}
      bumpMap={door}
      bumpScale={0.04}
      emissiveMap={door}
      emissive="#937358"
    />
  </T.Mesh>
  <T.Mesh position={[0.36, 0.71, 0.133]}>
    <T.SphereGeometry args={[0.058, 16, 12]} />
    <T.MeshStandardMaterial
      color="#cf9858"
      emissive="#fcad5d"
      emissiveIntensity={unlocked ? 0.44 : 0}
      metalness={0.55}
    />
  </T.Mesh>
  {#if unlocked}<T.PointLight
      position={[0.24, 0.8, 0.5]}
      color="#ffca81"
      intensity={1.25}
      distance={1.85}
    />{/if}
</T.Group>
