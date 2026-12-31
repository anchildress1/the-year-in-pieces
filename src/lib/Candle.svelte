<script lang="ts">
  import { T } from "@threlte/core";

  let { at, height = 0.27 }: { at: [number, number, number]; height?: number } =
    $props();
</script>

<T.Group position={at}>
  <T.Mesh position.y={0.024} receiveShadow>
    <T.CylinderGeometry args={[0.1, 0.13, 0.04, 14]} />
    <T.MeshStandardMaterial color="#a0874c" metalness={0.52} roughness={0.5} />
  </T.Mesh>
  <T.Mesh position.y={height / 2 + 0.04} castShadow>
    <T.CylinderGeometry args={[0.049, 0.054, height, 12]} />
    <T.MeshStandardMaterial color="#c1ae85" roughness={0.86} />
  </T.Mesh>
  <T.Mesh position.y={height + 0.09} scale={[0.56, 1.04, 0.56]}>
    <T.SphereGeometry args={[0.06, 12, 12]} />
    <T.MeshBasicMaterial color="#ffe1a2" toneMapped={false} />
  </T.Mesh>
</T.Group>
