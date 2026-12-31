<script lang="ts">
  import { T } from "@threlte/core";
  import { Shape, type Texture } from "three";
  import Block from "./Block.svelte";

  let { timber }: { timber: Texture } = $props();

  const gable = new Shape();
  gable.moveTo(-3.05, 0);
  gable.lineTo(3.05, 0);
  gable.lineTo(3.05, 2.8);
  gable.lineTo(0, 4.92);
  gable.lineTo(-3.05, 2.8);
  gable.closePath();

  const boards = ["#5b524b", "#504941", "#615751", "#4b4541", "#554c41"];
  const pitch = Math.atan2(2.12, 3.05);
</script>

{#each boards as _, offset}
  {#each [0, 5, 10] as start}
    {const index = $derived(start + offset)}
    <Block
      at={[-2.846 + index * 0.406, -0.034, 1.35]}
      size={[0.397, 0.083, 7.5]}
      color={boards[offset]}
      grain={timber}
      receiveShadow
    />
    <Block
      at={[-2.846 + index * 0.406, 0.009, index % 2 ? 0.47 : -0.67]}
      size={[0.39, 0.003, 0.013]}
      color="#272523"
    />
  {/each}
{/each}
<Block
  at={[0, -0.096, 1.34]}
  size={[6.18, 0.12, 7.52]}
  color="#2b2424"
  receiveShadow
/>

<T.Mesh position.z={-2.286} receiveShadow>
  <T.ShapeGeometry args={[gable]} />
  <T.MeshStandardMaterial
    color="#62544a"
    map={timber}
    bumpMap={timber}
    bumpScale={0.028}
    roughness={0.94}
  />
</T.Mesh>
{#each [-1, 1] as side}
  <Block
    at={[side * 3.045, 1.4, 1.3]}
    size={[0.13, 2.8, 7.15]}
    color="#55463c"
    grain={timber}
    receiveShadow
  />
  <Block
    at={[side * 1.53, 3.86, 1.3]}
    size={[3.75, 0.11, 7.15]}
    rotation={[0, 0, -side * pitch]}
    color="#53443b"
    grain={timber}
    receiveShadow
  />
{/each}
{#each [-2.13, -0.35, 1.5, 3.3] as z}
  <Block
    at={[0, 4.43, z]}
    size={[1.39, 0.14, 0.19]}
    color="#423429"
    grain={timber}
    receiveShadow
  />
  {#each [-1, 1] as side}
    <Block
      at={[side * 1.53, 3.82, z]}
      size={[3.73, 0.19, 0.22]}
      rotation={[0, 0, -side * pitch]}
      color="#47372d"
      grain={timber}
      receiveShadow
    />
    <Block
      at={[side * 2.42, 2.19, z]}
      size={[1.39, 0.12, 0.18]}
      rotation={[0, 0, side * 1.05]}
      color="#47372d"
      grain={timber}
      receiveShadow
    />
  {/each}
{/each}
{#each [-2.8, -2.13, -1.43, -0.74, 0, 0.74, 1.43, 2.13, 2.8] as x}
  <Block at={[x, 1.42, -2.225]} size={[0.025, 2.78, 0.018]} color="#2d2723" />
{/each}
