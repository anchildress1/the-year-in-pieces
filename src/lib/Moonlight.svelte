<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";
  import Block from "./Block.svelte";
  import LightShaft from "./LightShaft.svelte";
  let { windowMap }: { windowMap: Texture } = $props();
</script>

<Block at={[0, 0, 0]} size={[1.54, 2.45, 0.08]} color="#271c19" />
<T.Mesh position.z={0.05}>
  <T.PlaneGeometry args={[1.46, 2.37]} />
  <T.MeshBasicMaterial map={windowMap} toneMapped={false} />
</T.Mesh>
<Block at={[0, -1.21, 0.04]} size={[1.68, 0.09, 0.25]} color="#795949" />
<T.PointLight
  position={[0, 0.14, 0.58]}
  color="#79baff"
  intensity={6}
  distance={4}
/>
<LightShaft
  start={[0, 0.72, 0.09]}
  end={[-0.58, -1.62, 3.7]}
  spread={1.2}
  strength={0.23}
  tint="#84bcff"
/>
