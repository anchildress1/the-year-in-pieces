<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";
  import { phoneTarget } from "./exploration";
  import Block from "./Block.svelte";
  import HousePlaque from "./HousePlaque.svelte";
  let { inspect, timber }: { inspect: (id: string) => void; timber: Texture } =
    $props();
</script>

<T.Group
  position={[phoneTarget.x, 0, phoneTarget.z]}
  rotation.y={Math.PI / 2}
  onclick={() => inspect(phoneTarget.id)}
>
  <Block
    at={[0, 0.5, 0]}
    size={[0.68, 1, 0.6]}
    grain={timber}
    color="#855534"
  />
  <Block
    at={[0, 1.02, 0]}
    size={[0.84, 0.06, 0.76]}
    grain={timber}
    color="#b98246"
  />
  <Block
    at={[0, 1.16, 0]}
    size={[0.54, 0.19, 0.43]}
    color="#1b1816"
    rotation={[0.28, 0, 0]}
  />
  <T.Mesh position={[0, 1.244, 0.11]} rotation.x={-1.22}>
    <T.TorusGeometry args={[0.113, 0.031, 10, 32]} /><T.MeshStandardMaterial
      color="#d5a45d"
      metalness={0.4}
    />
  </T.Mesh>
  <Block at={[0, 1.42, -0.1]} size={[0.49, 0.064, 0.076]} color="#111416" />
  {#each [-0.22, 0.22] as x}
    <T.Mesh position={[x, 1.37, -0.1]}>
      <T.CylinderGeometry
        args={[0.076, 0.109, 0.15, 24]}
      /><T.MeshStandardMaterial color="#352519" />
    </T.Mesh>
  {/each}
  <T.Group position={[0, 0.82, 0.32]}>
    <HousePlaque text="Witness line" width={0.55} height={0.19} />
  </T.Group>
</T.Group>
