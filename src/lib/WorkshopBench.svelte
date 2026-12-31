<script lang="ts">
  import { T } from "@threlte/core";
  import { cubicOut } from "svelte/easing";
  import { Tween } from "svelte/motion";
  import { DoubleSide, Object3D, Vector2, type Texture } from "three";
  import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
  import Block from "./Block.svelte";

  let {
    timber,
    leather,
    focus,
    reduced,
    inspect,
  }: {
    timber: Texture;
    leather: Texture;
    focus?: string;
    reduced: boolean;
    inspect: (id: string) => void;
  } = $props();

  const drawer = new Tween(0);
  const notebook = new Tween(0);
  const lampTarget = new Object3D();
  lampTarget.position.set(-0.05, 1.02, 0.12);
  function point(
    { nativeEvent }: { nativeEvent: PointerEvent },
    cursor: string,
  ) {
    if (nativeEvent.target instanceof HTMLElement)
      nativeEvent.target.style.cursor = cursor;
  }

  const shade = [
    new Vector2(0.061, 0.125),
    new Vector2(0.087, 0.116),
    new Vector2(0.101, 0.085),
    new Vector2(0.142, 0.048),
    new Vector2(0.184, -0.004),
    new Vector2(0.214, -0.051),
    new Vector2(0.219, -0.062),
  ];

  $effect(() => {
    const options = { duration: reduced ? 0 : 460, easing: cubicOut };
    void drawer.set(focus === "carbon" ? 0.39 : 0.08, options);
    void notebook.set(focus === "vestige" ? 1.76 : 0, options);
  });
</script>

<T.Group position={[-0.97, 0, 1.49]} rotation.y={-0.38}>
  {#each [-0.38, -0.128, 0.125, 0.38] as z, index}
    <T.Mesh position={[0, 1.018, z]} castShadow receiveShadow>
      <T
        is={RoundedBoxGeometry}
        args={[2.62 - (index % 2) * 0.017, 0.1, 0.247, 2, 0.014]}
      />
      <T.MeshPhysicalMaterial
        color={index % 2 ? "#9a7149" : "#a57b51"}
        map={timber}
        bumpMap={timber}
        bumpScale={0.026}
        roughness={0.65}
        clearcoat={0.095}
        clearcoatRoughness={0.61}
      />
    </T.Mesh>
  {/each}
  {#each [-1.14, 1.14] as x}
    {#each [-0.39, 0.39] as z}
      <Block
        at={[x, 0.49, z]}
        size={[0.126, 0.96, 0.142]}
        color="#70523e"
        grain={timber}
      />
      <Block
        at={[x, 0.08, z]}
        size={[0.148, 0.1, 0.159]}
        color="#2d2a25"
        metalness={0.58}
      />
      <T.Mesh position={[x, 0.85, z + 0.075]} rotation.x={Math.PI / 2}>
        <T.CylinderGeometry args={[0.023, 0.023, 0.012, 6]} />
        <T.MeshStandardMaterial
          color="#423d35"
          metalness={0.8}
          roughness={0.38}
        />
      </T.Mesh>
    {/each}
  {/each}
  <Block
    at={[0, 0.22, 0]}
    size={[2.48, 0.06, 0.68]}
    color="#76604b"
    grain={timber}
  />
  <Block
    at={[0, 0.88, -0.39]}
    size={[2.62, 0.17, 0.116]}
    color="#8a6a49"
    grain={timber}
  />
  <Block
    at={[-0.43, 0.89, 0.43]}
    size={[1.77, 0.19, 0.066]}
    color="#654c38"
    grain={timber}
  />
  <Block
    at={[0.83, 0.795, 0.24]}
    size={[0.78, 0.065, 0.47]}
    color="#382d24"
    grain={timber}
  />

  <T.Group
    position={[0.83, 0.82, 0.36 + drawer.current]}
    onpointerenter={(event: { nativeEvent: PointerEvent }) =>
      point(event, "pointer")}
    onpointerleave={(event: { nativeEvent: PointerEvent }) => point(event, "")}
    onclick={() => inspect("carbon")}
  >
    <Block
      at={[0, 0.014, 0]}
      size={[0.73, 0.042, 0.56]}
      color="#826446"
      grain={timber}
    />
    {#each [-0.352, 0.352] as x}
      <Block
        at={[x, 0.069, -0.025]}
        size={[0.041, 0.129, 0.548]}
        color="#795b3e"
        grain={timber}
      />
    {/each}
    <Block
      at={[0, 0.054, -0.276]}
      size={[0.7, 0.104, 0.039]}
      color="#614a39"
      grain={timber}
    />
    <T.Mesh position={[0, 0.059, 0.29]} castShadow receiveShadow>
      <T is={RoundedBoxGeometry} args={[0.79, 0.188, 0.063, 2, 0.009]} />
      <T.MeshStandardMaterial
        color="#8d6648"
        map={timber}
        bumpMap={timber}
        bumpScale={0.037}
        roughness={0.73}
      />
    </T.Mesh>
    <Block
      at={[0, 0.074, 0.328]}
      size={[0.13, 0.087, 0.016]}
      color="#68533a"
      metalness={0.57}
    />
    <T.Mesh position={[0, 0.055, 0.352]} rotation.x={0.24}>
      <T.TorusGeometry args={[0.042, 0.009, 9, 23]} />
      <T.MeshStandardMaterial
        color="#a78553"
        metalness={0.8}
        roughness={0.34}
      />
    </T.Mesh>
    <Block
      at={[-0.091, 0.048, 0.065]}
      size={[0.34, 0.023, 0.21]}
      rotation={[0, -0.14, 0]}
      color="#b5a58c"
    />
    <T.Mesh
      position={[0.139, 0.079, -0.065]}
      rotation={[0.02, 0.23, 0.66]}
      castShadow
    >
      <T.OctahedronGeometry args={[0.08]} />
      <T.MeshPhysicalMaterial
        color="#8e9caa"
        metalness={0.38}
        roughness={0.27}
        clearcoat={0.5}
      />
    </T.Mesh>
  </T.Group>

  <T.Group
    position={[-0.65, 1.08, 0.01]}
    rotation.y={-0.13}
    onpointerenter={(event: { nativeEvent: PointerEvent }) =>
      point(event, "pointer")}
    onpointerleave={(event: { nativeEvent: PointerEvent }) => point(event, "")}
    onclick={() => inspect("vestige")}
  >
    <Block at={[0, 0.007, 0]} size={[0.49, 0.016, 0.36]} color="#493426" />
    <T.Mesh position={[0, 0.035, 0]} castShadow receiveShadow>
      <T is={RoundedBoxGeometry} args={[0.469, 0.055, 0.337, 2, 0.014]} />
      <T.MeshStandardMaterial color="#aa9671" roughness={0.95} />
    </T.Mesh>
    {#each [0.014, 0.022, 0.03, 0.041, 0.051] as y}
      <Block at={[0, y, 0.17]} size={[0.449, 0.0025, 0.002]} color="#675941" />
    {/each}
    <T.Group position={[-0.238, 0.067, 0]} rotation.z={notebook.current}>
      <T.Mesh position={[0.24, 0, 0]} castShadow receiveShadow>
        <T is={RoundedBoxGeometry} args={[0.484, 0.027, 0.359, 2, 0.01]} />
        <T.MeshStandardMaterial
          color="#c4a584"
          map={leather}
          bumpMap={leather}
          bumpScale={0.012}
          roughness={0.75}
        />
      </T.Mesh>
    </T.Group>
    {#each [-0.11, 0, 0.11] as z}
      <Block
        at={[-0.239, 0.037, z]}
        size={[0.026, 0.061, 0.015]}
        color="#443021"
      />
    {/each}
  </T.Group>

  <T.Group position={[-1.064, 1.07, -0.31]}>
    <T.Mesh position.y={0.02}>
      <T.CylinderGeometry args={[0.12, 0.146, 0.04, 24]} />
      <T.MeshStandardMaterial
        color="#524731"
        metalness={0.8}
        roughness={0.48}
      />
    </T.Mesh>
    <Block
      at={[0, 0.365, 0]}
      size={[0.033, 0.71, 0.033]}
      color="#9b7342"
      metalness={0.78}
    />
    <Block
      at={[0.195, 0.717, 0.011]}
      size={[0.424, 0.024, 0.024]}
      rotation={[0, 0, 0.1]}
      color="#987446"
      metalness={0.76}
    />
    <T.Group position={[0.374, 0.635, 0.069]} rotation.z={-0.17}>
      <T.Mesh castShadow>
        <T.LatheGeometry args={[shade, 32]} />
        <T.MeshPhysicalMaterial
          color="#33302a"
          metalness={0.68}
          roughness={0.37}
          clearcoat={0.27}
          side={DoubleSide}
        />
      </T.Mesh>
      <T.Mesh position.y={-0.064} rotation.x={Math.PI / 2}>
        <T.CircleGeometry args={[0.209, 32]} />
        <T.MeshBasicMaterial color="#ffc78d" toneMapped={false} />
      </T.Mesh>
    </T.Group>
  </T.Group>
  <T.Group position={[-1.22, 1.0, 0.305]}>
    <T.Mesh castShadow receiveShadow>
      <T is={RoundedBoxGeometry} args={[0.24, 0.12, 0.24, 3, 0.022]} />
      <T.MeshStandardMaterial
        color="#342e29"
        metalness={0.67}
        roughness={0.58}
      />
    </T.Mesh>
    <T.Mesh position={[0, 0.059, 0.091]} castShadow receiveShadow>
      <T is={RoundedBoxGeometry} args={[0.268, 0.081, 0.061, 2, 0.007]} />
      <T.MeshStandardMaterial
        color="#534e47"
        metalness={0.79}
        roughness={0.42}
      />
    </T.Mesh>
    <T.Mesh position={[0, 0.013, 0.168]} rotation.x={Math.PI / 2}>
      <T.CylinderGeometry args={[0.053, 0.043, 0.122, 16]} />
      <T.MeshPhysicalMaterial
        color="#656054"
        metalness={0.77}
        roughness={0.44}
      />
    </T.Mesh>
    <T.Mesh position={[0.005, 0.008, 0.228]} rotation.z={0.27}>
      <T.CylinderGeometry args={[0.009, 0.009, 0.252, 12]} />
      <T.MeshStandardMaterial
        color="#b19a79"
        metalness={0.72}
        roughness={0.5}
      />
    </T.Mesh>
  </T.Group>
  <T.Mesh position={[-0.984, 1.157, -0.07]} castShadow>
    <T.CylinderGeometry args={[0.073, 0.063, 0.164, 24, 1, true]} />
    <T.MeshPhysicalMaterial
      color="#7b5b3b"
      metalness={0.69}
      roughness={0.55}
      side={DoubleSide}
    />
  </T.Mesh>
  {#each [-0.07, 0.01, 0.085] as angle}
    <T.Mesh
      position={[-0.984 + angle * 0.43, 1.25, -0.075]}
      rotation={[angle * 4, 0, angle * 3]}
      castShadow
    >
      <T.CylinderGeometry args={[0.008, 0.012, 0.28 + angle * 0.7, 8]} />
      <T.MeshStandardMaterial
        color="#79543b"
        metalness={0.18}
        roughness={0.63}
      />
    </T.Mesh>
  {/each}
  <T is={lampTarget} />
  <T.SpotLight
    position={[-0.688, 1.624, -0.244]}
    target={lampTarget}
    color="#ffab6c"
    intensity={9}
    distance={3.9}
    angle={0.81}
    penumbra={0.78}
    castShadow
    shadow.mapSize.width={1024}
    shadow.mapSize.height={1024}
    shadow.bias={-0.0002}
  />
</T.Group>
