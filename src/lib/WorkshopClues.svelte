<script lang="ts">
  import { T } from "@threlte/core";
  import { cubicOut } from "svelte/easing";
  import { Tween } from "svelte/motion";
  import type { Texture } from "three";
  import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
  import Block from "./Block.svelte";
  import Glass from "./Glass.svelte";
  import { glassLocation, recordLocation } from "./exploration";

  let {
    timber,
    focus,
    reduced,
    inspect,
  }: {
    timber: Texture;
    focus?: string;
    reduced: boolean;
    inspect: (id: string) => void;
  } = $props();

  const glass = new Tween(0);
  const tonearm = new Tween(0);

  function point(
    { nativeEvent }: { nativeEvent: PointerEvent },
    cursor: string,
  ) {
    if (nativeEvent.target instanceof HTMLElement)
      nativeEvent.target.style.cursor = cursor;
  }

  $effect(() => {
    const options = { duration: reduced ? 0 : 460, easing: cubicOut };
    void glass.set(focus === "glass" ? 1 : 0, options);
    void tonearm.set(focus === "record" ? 0.58 : 0, options);
  });
</script>

<T.Group position={[...glassLocation]} rotation.y={-Math.PI / 2}>
  <T.Group
    onpointerenter={(event: { nativeEvent: PointerEvent }) =>
      point(event, "pointer")}
    onpointerleave={(event: { nativeEvent: PointerEvent }) => point(event, "")}
    onclick={() => inspect("glass")}
  >
    <T.Mesh position={[0, 0.022, 0]}>
      <T.CylinderGeometry args={[0.227, 0.229, 0.014, 12]} />
      <T.MeshStandardMaterial color="#594231" roughness={0.83} />
    </T.Mesh>
    <T.Group
      position={[0, 0.039 + glass.current * 0.19, 0]}
      rotation={[-Math.PI / 2 + glass.current * 0.88, 0, 0.16]}
    >
      <Glass size={0.218} light={glass.current * 0.25} />
    </T.Group>
  </T.Group>
</T.Group>

<T.Group position={[...recordLocation]} rotation.y={-Math.PI / 2}>
  <T.Group
    position={[0, 0.019, 0]}
    rotation.y={0.08}
    onpointerenter={(event: { nativeEvent: PointerEvent }) =>
      point(event, "pointer")}
    onpointerleave={(event: { nativeEvent: PointerEvent }) => point(event, "")}
    onclick={() => inspect("record")}
  >
    <T.Mesh position={[0, -0.014, 0]} castShadow receiveShadow>
      <T is={RoundedBoxGeometry} args={[0.678, 0.081, 0.53, 2, 0.02]} />
      <T.MeshStandardMaterial color="#463a37" map={timber} roughness={0.6} />
    </T.Mesh>
    <T.Mesh position={[-0.046, 0.035, 0]}>
      <T.CylinderGeometry args={[0.203, 0.207, 0.015, 64]} />
      <T.MeshPhysicalMaterial
        color="#171719"
        metalness={0.34}
        roughness={0.29}
        clearcoat={0.42}
      />
    </T.Mesh>
    {#each [0.079, 0.094, 0.11, 0.125, 0.142, 0.161, 0.177, 0.192] as radius}
      <T.Mesh position={[-0.046, 0.043, 0]} rotation.x={-Math.PI / 2}>
        <T.RingGeometry args={[radius, radius + 0.0016, 64]} />
        <T.MeshStandardMaterial
          color="#4a4647"
          metalness={0.45}
          roughness={0.32}
        />
      </T.Mesh>
    {/each}
    <T.Mesh position={[-0.046, 0.044, 0]} rotation.x={-Math.PI / 2}>
      <T.CircleGeometry args={[0.061, 32]} />
      <T.MeshStandardMaterial color="#946443" roughness={0.8} />
    </T.Mesh>
    <T.Mesh position={[-0.046, 0.052, 0]}>
      <T.CylinderGeometry args={[0.008, 0.008, 0.02, 12]} />
      <T.MeshStandardMaterial
        color="#c1a77d"
        metalness={0.81}
        roughness={0.36}
      />
    </T.Mesh>
    <T.Group
      position={[0.258, 0.058, -0.185]}
      rotation.y={0.3 + tonearm.current}
    >
      <Block
        at={[0, 0.008, 0.15]}
        size={[0.024, 0.022, 0.291]}
        color="#8f806a"
        metalness={0.68}
      />
      <Block
        at={[0, 0.008, 0.295]}
        size={[0.045, 0.035, 0.046]}
        color="#252221"
        metalness={0.35}
      />
    </T.Group>
  </T.Group>
</T.Group>
