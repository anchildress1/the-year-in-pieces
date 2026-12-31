<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";
  let { glass, light, lit }: { glass: Texture; light: number; lit: number } =
    $props();
  const sections = 12;
  const arc = (2 * Math.PI) / sections;
</script>

<T.Mesh>
  <T.CircleGeometry args={[0.94, 96]} />
  <T.MeshBasicMaterial
    map={glass}
    transparent
    opacity={0.15 + 0.85 * light}
    toneMapped={false}
  />
</T.Mesh>
<T.Mesh>
  <T.TorusGeometry args={[0.95, 0.045, 10, 96]} />
  <T.MeshStandardMaterial color="#b17a3d" metalness={0.3} />
</T.Mesh>
{#each Array(sections) as _, index}
  <T.Mesh position.z={0.01}>
    <T.RingGeometry
      args={[1, 1.075, 12, 1, Math.PI / 2 - index * arc, 0.95 * arc]}
    />
    <T.MeshBasicMaterial
      color={index < lit ? "#ffc65a" : "#403840"}
      toneMapped={false}
    />
  </T.Mesh>
{/each}
