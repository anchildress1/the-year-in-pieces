<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";

  let {
    at,
    size,
    color,
    rotation = [0, 0, 0],
    metalness = 0,
    grain,
    receiveShadow = true,
    roughness = 0.79,
  }: {
    at: [number, number, number];
    size: [number, number, number];
    color: string;
    rotation?: [number, number, number];
    metalness?: number;
    grain?: Texture;
    receiveShadow?: boolean;
    roughness?: number;
  } = $props();
</script>

<T.Mesh position={at} {rotation} castShadow {receiveShadow}>
  <T.BoxGeometry args={size} />
  <T.MeshStandardMaterial
    {color}
    {metalness}
    map={grain}
    bumpMap={grain}
    bumpScale={0.03}
    {roughness}
  />
</T.Mesh>
