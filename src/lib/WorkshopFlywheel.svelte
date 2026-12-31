<script lang="ts">
  import type { Texture } from "three";
  import { T } from "@threlte/core";
  import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

  let { radius = 0.78, iron }: { radius?: number; iron: Texture } = $props();

  const spokes = [0, 1, 2, 3, 4, 5];
</script>

<T.Group scale={radius / 0.78}>
  {#each [-0.063, 0.063] as z}
    <T.Mesh position.z={z} castShadow receiveShadow>
      <T.TorusGeometry args={[0.705, 0.057, 10, 66]} />
      <T.MeshPhysicalMaterial
        color="#514a41"
        metalness={0.78}
        roughness={0.52}
        clearcoat={0.12}
      />
    </T.Mesh>
  {/each}
  <T.Mesh rotation.x={Math.PI / 2} castShadow receiveShadow>
    <T.CylinderGeometry args={[0.738, 0.738, 0.143, 64, 1, true]} />
    <T.MeshStandardMaterial color="#493d31" metalness={0.44} roughness={0.64} />
  </T.Mesh>
  {#each spokes as spoke}
    <T.Group rotation.z={(Math.PI * spoke) / 3}>
      <T.Mesh
        position={[0, 0.39, 0]}
        rotation.z={0.13}
        castShadow
        receiveShadow
      >
        <T is={RoundedBoxGeometry} args={[0.105, 0.6, 0.111, 3, 0.027]} />
        <T.MeshStandardMaterial
          color="#483e33"
          metalness={0.73}
          roughness={0.57}
        />
      </T.Mesh>
      <T.Mesh position={[0, 0.157, 0.092]} rotation.x={Math.PI / 2}>
        <T.CylinderGeometry args={[0.025, 0.025, 0.023, 6]} />
        <T.MeshStandardMaterial
          color="#94826c"
          metalness={0.73}
          roughness={0.4}
        />
      </T.Mesh>
    </T.Group>
  {/each}
  <T.Mesh rotation.x={Math.PI / 2}>
    <T.CylinderGeometry args={[0.217, 0.225, 0.172, 40]} />
    <T.MeshStandardMaterial
      color="#4c4540"
      metalness={0.68}
      roughness={0.44}
      map={iron}
      bumpMap={iron}
      bumpScale={0.014}
    />
  </T.Mesh>
  <T.Mesh position.z={0.113} rotation.x={Math.PI / 2}>
    <T.CylinderGeometry args={[0.111, 0.13, 0.076, 28]} />
    <T.MeshStandardMaterial color="#837061" metalness={0.72} roughness={0.41} />
  </T.Mesh>
</T.Group>
