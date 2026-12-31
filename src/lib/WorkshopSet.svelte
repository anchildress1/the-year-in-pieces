<script lang="ts">
  import { T, useThrelte } from "@threlte/core";
  import { onDestroy } from "svelte";
  import {
    BufferGeometry,
    Float32BufferAttribute,
    PMREMGenerator,
    type Texture,
  } from "three";
  import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
  import Block from "./Block.svelte";
  import LightShaft from "./LightShaft.svelte";

  import WorkshopBench from "./WorkshopBench.svelte";
  import WorkshopAtmosphere from "./WorkshopAtmosphere.svelte";
  import WorkshopClues from "./WorkshopClues.svelte";
  import WorkshopFlywheel from "./WorkshopFlywheel.svelte";

  let {
    brick,
    timber,
    leather,
    iron,
    focus,
    reduced,
    pins,
    inspect,
  }: {
    brick: Texture;
    timber: Texture;
    leather: Texture;
    iron: Texture;
    focus?: string;
    reduced: boolean;
    pins: string[];
    inspect: (id: string) => void;
  } = $props();

  const { renderer, scene } = useThrelte();
  const previousEnvironment = scene.environment;
  const previousIntensity = scene.environmentIntensity;
  const roomEnvironment = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const reflections = generator.fromScene(roomEnvironment, 0.045);
  roomEnvironment.dispose();
  generator.dispose();
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.19;

  const dust = new BufferGeometry();
  dust.setAttribute(
    "position",
    new Float32BufferAttribute(
      Array.from({ length: 178 }, (_, i) => [
        -2.52 + ((i * 571) % 894) / 280,
        0.98 + ((i * 397) % 581) / 216,
        -6.8 + ((i * 347) % 997) / 114,
      ]).flat(),
      3,
    ),
  );

  onDestroy(() => {
    scene.environment = previousEnvironment;
    scene.environmentIntensity = previousIntensity;
    reflections.dispose();
    dust.dispose();
  });

  const floorColors = ["#766957", "#655c51", "#73685d", "#84776a", "#6e6358"];
  const joists = [2.7, 0.3, -2.1, -4.5, -6.9, -9.2];
  const machinery = [
    { z: 0.52, y: 1.4, radius: 0.98, x: -1.78 },
    { z: -2.65, y: 1.13, radius: 0.74, x: -2.02 },
    { z: -5.31, y: 1.09, radius: 0.65, x: -2.03 },
  ];
</script>

<T.FogExp2 attach="fog" args={["#17252f", 0.046]} />
<T.HemisphereLight args={["#789bbf", "#35291f", 0.26]} />
<T.DirectionalLight
  position={[-3.2, 4, 3.5]}
  color="#c2e1ff"
  intensity={1.16}
  castShadow
  shadow.mapSize.width={1024}
  shadow.mapSize.height={1024}
  shadow.bias={-0.00022}
/>
<T.PointLight
  position={[-2.65, 3.06, 0.1]}
  color="#a3d3fa"
  intensity={5.9}
  distance={7}
/>
<T.PointLight
  position={[0.75, 1.95, -6.56]}
  color="#edab7e"
  intensity={5.3}
  distance={5.7}
/>
<T.PointLight
  position={[2.08, 1.5, 2.25]}
  color="#a1bbd4"
  intensity={1.85}
  distance={5.1}
/>

{#each Array(21) as _, index}
  <Block
    at={[-2.89 + index * 0.289, -0.042, -1.93 + (index % 2) * 0.025]}
    size={[0.282, 0.087, 14.76]}
    color={floorColors[index % floorColors.length]}
    grain={timber}
    roughness={0.49 + (index % 3) * 0.029}
  />
  {#each [-7.62, -4.31, -0.93, 2.52] as seam}
    <Block
      at={[-2.89 + index * 0.289, 0.003, seam + (index % 3) * 0.81]}
      size={[0.28, 0.004, 0.016]}
      color="#2d2a27"
    />
  {/each}
{/each}
<Block at={[0, -0.096, -1.94]} size={[6.13, 0.08, 14.76]} color="#322e2a" />

<T.Mesh position={[0, 2.23, -9.27]} receiveShadow>
  <T.PlaneGeometry args={[6.11, 4.48]} />
  <T.MeshStandardMaterial
    color="#92918c"
    map={brick}
    bumpMap={brick}
    bumpScale={0.078}
    roughness={0.96}
  />
</T.Mesh>
{#each [-1, 1] as side}
  <T.Mesh
    position={[side * 3.04, 2.24, -1.93]}
    rotation.y={(-side * Math.PI) / 2}
    receiveShadow
  >
    <T.PlaneGeometry args={[14.71, 4.48]} />
    <T.MeshStandardMaterial
      color="#9c9b97"
      map={brick}
      bumpMap={brick}
      bumpScale={0.071}
      roughness={0.97}
    />
  </T.Mesh>
  <Block
    at={[side * 2.96, 0.12, -1.93]}
    size={[0.16, 0.23, 14.62]}
    color="#48423a"
    grain={timber}
  />
{/each}
<Block
  at={[0, 4.48, -1.93]}
  size={[6.17, 0.11, 14.76]}
  color="#5f5149"
  grain={timber}
/>
{#each joists as z}
  <Block
    at={[0, 3.93, z]}
    size={[6.03, 0.233, 0.25]}
    color="#655244"
    grain={timber}
  />
  {#each [-1, 1] as side}
    <Block
      at={[side * 2.863, 2.05, z]}
      size={[0.251, 4.1, 0.29]}
      color="#625141"
      grain={timber}
    />
    <Block
      at={[side * 2.46, 3.55, z]}
      size={[1.09, 0.168, 0.21]}
      rotation={[0, 0, -side * 0.79]}
      color="#5d4c40"
      grain={timber}
    />
  {/each}
{/each}

{#each [2.0, -0.62, -3.29, -5.94, -8.22] as z}
  <T.Group position={[-2.946, 3.255, z]} rotation.y={Math.PI / 2}>
    <Block at={[0, 0, 0]} size={[1.5, 1.0, 0.092]} color="#343333" />
    <T.Mesh position.z={0.048}>
      <T.PlaneGeometry args={[1.39, 0.878]} />
      <T.MeshStandardMaterial
        color="#5f7181"
        emissive="#83b7dc"
        emissiveIntensity={0.93}
        roughness={0.65}
      />
    </T.Mesh>
    {#each [-0.35, 0, 0.35] as x}
      <Block
        at={[x, 0, 0.083]}
        size={[0.038, 0.91, 0.041]}
        color="#262b2e"
        metalness={0.35}
      />
    {/each}
    {#each [-0.145, 0.143] as y}
      <Block
        at={[0, y, 0.081]}
        size={[1.42, 0.036, 0.047]}
        color="#292b2c"
        metalness={0.31}
      />
    {/each}
    <Block at={[0, -0.502, 0.074]} size={[1.62, 0.096, 0.2]} color="#514b46" />
  </T.Group>
{/each}
<LightShaft
  start={[-2.88, 3.41, 2.0]}
  end={[0.59, 0.045, 2.8]}
  spread={0.72}
  strength={0.13}
/>
<LightShaft
  start={[-2.89, 3.37, -0.61]}
  end={[0.9, 0.04, 0.51]}
  spread={0.77}
  strength={0.19}
/>
<LightShaft
  start={[-2.89, 3.34, -3.28]}
  end={[1.03, 0.04, -1.91]}
  spread={0.83}
  strength={0.17}
/>
<LightShaft
  start={[-2.89, 3.32, -5.94]}
  end={[0.97, 0.04, -4.59]}
  spread={0.72}
  strength={0.14}
/>
<T.Points geometry={dust}>
  <T.PointsMaterial
    color="#aab6bb"
    size={0.014}
    transparent
    opacity={0.23}
    depthWrite={false}
    sizeAttenuation
  />
</T.Points>

<T.Mesh rotation.x={Math.PI / 2} position={[-2.06, 3.82, -2.58]} castShadow>
  <T.CylinderGeometry args={[0.048, 0.048, 12.21, 24]} />
  <T.MeshPhysicalMaterial color="#544a41" metalness={0.85} roughness={0.47} />
</T.Mesh>
{#each machinery as { x, y, z, radius }}
  <Block
    at={[x, 0.35, z - 0.17]}
    size={[0.91, 0.68, 0.61]}
    color="#494039"
    metalness={0.52}
    roughness={0.6}
  />
  <Block
    at={[x, 0.66, z - 0.1]}
    size={[1.06, 0.105, 0.75]}
    color="#695745"
    metalness={0.53}
    roughness={0.5}
  />
  <T.Group position={[x - 0.09, y, z]} rotation.y={0.18}>
    <WorkshopFlywheel {radius} {iron} />
  </T.Group>
  <T.Group position={[x - 0.15, 3.822, z - 0.12]} rotation.y={0.14}>
    <WorkshopFlywheel radius={0.24} {iron} />
  </T.Group>
  <Block
    at={[x + radius * 0.8, (y + 3.82) / 2, z - 0.019]}
    size={[0.126, 3.82 - y + 0.05, 0.03]}
    rotation={[0.04, 0, 0.21]}
    color="#5e4b3a"
    grain={leather}
  />
  <Block
    at={[x - radius * 0.81, (y + 3.82) / 2, z - 0.03]}
    size={[0.126, 3.82 - y + 0.05, 0.03]}
    rotation={[0.04, 0, -0.2]}
    color="#3a3128"
    grain={leather}
  />
{/each}

{#each [-1.64, -6.77] as z}
  <Block
    at={[2.58, 0.97, z]}
    size={[0.83, 0.13, 1.33]}
    color="#795940"
    grain={timber}
  />
  {#each [-0.54, 0.54] as edge}
    <Block
      at={[2.36, 0.45, z + edge]}
      size={[0.11, 0.9, 0.11]}
      color="#5a4536"
      grain={timber}
    />
  {/each}
{/each}

<T.PointLight
  position={[1.95, 1.46, -8.45]}
  color="#eb9a58"
  intensity={4.3}
  distance={3.0}
/>
<WorkshopBench {timber} {leather} {focus} {reduced} {inspect} />
<WorkshopClues {timber} {focus} {reduced} {inspect} />
<T.PointLight
  position={[2.33, 1.65, -1.6]}
  color="#b2c8dd"
  intensity={2.4}
  distance={2.7}
/>
<T.PointLight
  position={[2.28, 1.56, -6.64]}
  color="#eab78b"
  intensity={2.65}
  distance={2.8}
/>
{#each pins.slice(0, 3) as id, index (id)}
  <Block
    at={[2.13 + index * 0.23, 1.22, -5.9]}
    size={[0.18, 0.26, 0.018]}
    rotation={[0.17, 0, 0.14 - index * 0.09]}
    color="#937a5e"
  />
{/each}
