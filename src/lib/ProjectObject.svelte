<script lang="ts">
  import { T } from "@threlte/core";
  import Block from "./Block.svelte";

  let { id }: { id: string } = $props();
  const dataWork = [
    "project-metal-birds-feed",
    "project-unearthed",
    "project-dev-community-dashboard",
    "project-commit-chronicles",
    "project-rai-attribution-bench",
    "project-rai-commit-badge",
  ];
  const mobile = ["project-vestige", "project-wild-find", "project-multivert"];
</script>

{#if dataWork.includes(id)}
  <Block
    at={[0, 0.111, -0.143]}
    size={[0.202, 0.125, 0.089]}
    color="#273e42"
    metalness={0.54}
  />
  {#each [0.053, 0.085, 0.117, 0.149] as y}
    <Block
      at={[0, y, -0.093]}
      size={[0.164, 0.014, 0.022]}
      color="#776c49"
      metalness={0.56}
    />
    <T.Mesh position={[0.056, y, -0.08]}>
      <T.CircleGeometry args={[0.008, 9]} />
      <T.MeshBasicMaterial color="#99d8c9" />
    </T.Mesh>
  {/each}
{:else if mobile.includes(id)}
  <T.Group position={[0, 0.108, -0.092]} rotation.x={-0.72}>
    <Block
      at={[0, 0, 0]}
      size={[0.105, 0.183, 0.024]}
      color="#3d3c39"
      metalness={0.7}
    />
    <Block
      at={[0, 0, 0.015]}
      size={[0.089, 0.15, 0.006]}
      color={id === "project-wild-find" ? "#627d51" : "#506975"}
      metalness={0.18}
    />
  </T.Group>
{:else if id === "project-gravespeaker"}
  <Block at={[0, 0.043, -0.11]} size={[0.181, 0.043, 0.144]} color="#685e58" />
  <Block at={[0, 0.103, -0.127]} size={[0.111, 0.13, 0.067]} color="#857f71" />
  <T.Mesh position={[0, 0.164, -0.127]} rotation.x={Math.PI / 2}>
    <T.CylinderGeometry args={[0.055, 0.055, 0.065, 18]} />
    <T.MeshStandardMaterial color="#857f71" roughness={0.9} />
  </T.Mesh>
{:else if id === "project-legacy-smelter"}
  <T.Mesh position={[0, 0.088, -0.12]}>
    <T.CylinderGeometry args={[0.091, 0.061, 0.12, 16, 1, true]} />
    <T.MeshStandardMaterial
      color="#694a3d"
      metalness={0.63}
      roughness={0.69}
      side={2}
    />
  </T.Mesh>
  <T.Mesh position={[0, 0.1, -0.12]} rotation.x={-Math.PI / 2}>
    <T.CircleGeometry args={[0.076, 18]} />
    <T.MeshBasicMaterial color="#d86b3e" />
  </T.Mesh>
{:else if id === "project-soundboard"}
  <Block
    at={[0, 0.083, -0.124]}
    size={[0.2, 0.068, 0.148]}
    rotation={[0.3, 0, 0]}
    color="#514139"
    metalness={0.4}
  />
  {#each [-0.059, 0, 0.059] as x}
    <T.Mesh position={[x, 0.122, -0.126]}>
      <T.CylinderGeometry args={[0.016, 0.019, 0.028, 9]} />
      <T.MeshStandardMaterial
        color="#ad9575"
        metalness={0.64}
        roughness={0.54}
      />
    </T.Mesh>
  {/each}
{/if}
