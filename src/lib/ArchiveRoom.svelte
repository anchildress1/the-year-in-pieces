<script lang="ts">
  import { T } from "@threlte/core";
  import type { Texture } from "three";
  import Moonlight from "./Moonlight.svelte";
  import InvestigationWall from "./InvestigationWall.svelte";
  import Telephone from "./Telephone.svelte";
  import FramedPrint from "./FramedPrint.svelte";
  import { hasExhibit, exhibits, type ClueId } from "./clues";
  import Block from "./Block.svelte";
  import Candle from "./Candle.svelte";
  import HousePlaque from "./HousePlaque.svelte";
  import ProjectObject from "./ProjectObject.svelte";
  import { packetsIn, type RoomName } from "./mansion";

  let {
    room,
    paper,
    pins,
    windowMap,
    timber,
    leather,
    brick,
    activePacket,
    inspect,
  }: {
    windowMap: Texture;
    paper: Texture;
    pins: ClueId[];
    room: Exclude<RoomName, "attic" | "workshop">;
    timber: Texture;
    leather: Texture;
    brick: Texture;
    activePacket?: string;
    inspect: (id: string) => void;
  } = $props();

  const paint = {
    entry: "#8b6e55",
    gallery: "#666e66",
    control: "#646f75",
    parlor: "#814b49",
    library: "#8c6b47",
    cellar: "#6b746c",
    back: "#726858",
  };
  const wood = $derived(room !== "cellar");
  const packets = $derived(packetsIn(room));
  const lamp = $derived(
    room === "control" || room === "cellar" ? "#a9ccd7" : "#ffd29c",
  );
</script>

<T.FogExp2 attach="fog" args={["#23272b", 0.033]} />
<T.HemisphereLight args={["#b2bbc7", "#382829", 0.67]} />
<T.DirectionalLight
  position={[0, 4, 2]}
  color="#accbef"
  intensity={0.52}
  castShadow
  shadow.mapSize.width={1024}
  shadow.mapSize.height={1024}
  shadow.bias={-0.00028}
/>
{#each [-3.71, -0.58, 2.58] as z}
  <T.PointLight
    position={[0, 2.61, z]}
    color={lamp}
    intensity={8.1}
    distance={5.2}
  />
  <T.Mesh position={[0, 2.633, z]}>
    <T.SphereGeometry args={[0.092, 18, 12]} /><T.MeshBasicMaterial
      color="#ffe9ac"
    />
  </T.Mesh>
  <Block
    at={[0, 2.89, z]}
    size={[0.049, 0.24, 0.049]}
    color="#80705b"
    metalness={0.6}
  />
  <T.Mesh position={[0, 2.72, z]}>
    <T.ConeGeometry args={[0.26, 0.21, 17, 1, true]} />
    <T.MeshStandardMaterial color="#6d5c42" metalness={0.48} roughness={0.56} />
  </T.Mesh>
{/each}

{#each Array(17) as _, index}
  <Block
    at={[-2.9 + index * 0.362, -0.043, -0.63]}
    size={[0.354, 0.087, 10.4]}
    color={["#7d6453", "#715747", "#6e584b"][index % 3]}
    grain={timber}
    roughness={0.66}
  />
{/each}
{#each [-1, 1] as side}
  <T.Mesh
    position={[side * 3.09, 1.57, -0.79]}
    rotation.y={(-side * Math.PI) / 2}
    receiveShadow
  >
    <T.PlaneGeometry args={[10.65, 3.18]} />
    <T.MeshStandardMaterial
      map={wood ? paper : brick}
      bumpMap={wood ? paper : brick}
      bumpScale={0.035}
      color={wood ? "#fff6e6" : paint[room]}
      roughness={0.9}
    />
  </T.Mesh>
  {#each [-4.91, -2.64, 0.01, 2.76] as z}
    <Block
      at={[side * 2.972, 1.59, z]}
      size={[0.21, 3.19, 0.15]}
      color="#645140"
      grain={timber}
    />
    {#if room === "library" && z !== -2.64}
      <Block
        at={[side * 2.8, 1.32, z]}
        size={[0.26, 1.99, 1]}
        color="#6a523e"
        grain={timber}
      />
      {#each [0.57, 1.08, 1.59, 2.1] as y}
        <Block
          at={[side * 2.67, y, z]}
          size={[0.32, 0.071, 1.0]}
          color="#987250"
          grain={timber}
        />
      {/each}
    {/if}
  {/each}
{/each}
{#each [-6.17, 4.53] as z, index}
  <T.Mesh
    position={[0, 1.56, z]}
    rotation.y={index ? Math.PI : 0}
    receiveShadow
  >
    <T.PlaneGeometry args={[6.18, 3.12]} />
    <T.MeshStandardMaterial
      map={wood ? paper : brick}
      color={wood ? "#fff6e6" : paint[room]}
      roughness={0.89}
    />
  </T.Mesh>
{/each}
<Block
  at={[0, 3.18, -0.81]}
  size={[6.31, 0.16, 10.84]}
  color="#645246"
  grain={timber}
/>
{#each [-5.71, -3.38, -1.05, 1.3, 3.62] as z}
  <Block
    at={[0, 3.06, z]}
    size={[6.19, 0.14, 0.28]}
    color="#624e3b"
    grain={timber}
  />
{/each}

{#if room === "entry"}
  <InvestigationWall {pins} {timber} {leather} {inspect} />
  <Block
    at={[0, 0.007, -0.15]}
    size={[1.24, 0.013, 7.23]}
    color="#822837"
    grain={leather}
  />
  <Block at={[-0.6, 0.017, -0.15]} size={[0.04, 0.007, 7.22]} color="#b48a65" />
  <Block at={[0.6, 0.017, -0.15]} size={[0.04, 0.007, 7.22]} color="#b48a65" />
{/if}

{#if room === "parlor"}<Telephone {inspect} {timber} />{/if}
{#if room !== "cellar"}
  <T.Group position={[-2.95, 1.62, -3.77]} rotation.y={Math.PI / 2}>
    <Moonlight {windowMap} />
  </T.Group>
{/if}
{#if room === "gallery" || room === "control" || room === "parlor"}
  <T.Group position={[-0.64, 1.62, -6.04]}><Moonlight {windowMap} /></T.Group>
{/if}
<T.Group position={[2.95, 1.89, -3.77]} rotation.y={-Math.PI / 2}>
  <FramedPrint
    index={hasExhibit(room) ? exhibits[room].photo : 0}
    width={1.38}
  />
</T.Group>
{#each packets as packet, index (packet.id)}
  <T.Group
    position={[packet.x, 0, packet.z]}
    rotation.y={packet.x < 0 ? Math.PI / 4 : -Math.PI / 4}
    onclick={() => inspect(packet.id)}
    onpointerenter={({ nativeEvent }: { nativeEvent: PointerEvent }) => {
      if (nativeEvent.target instanceof HTMLElement)
        nativeEvent.target.style.cursor = "pointer";
    }}
    onpointerleave={({ nativeEvent }: { nativeEvent: PointerEvent }) => {
      if (nativeEvent.target instanceof HTMLElement)
        nativeEvent.target.style.cursor = "";
    }}
  >
    <Block
      at={[0, 0.94, 0]}
      size={[1.08, 0.1, 0.73]}
      color={wood ? "#fff6e6" : paint[room]}
      grain={timber}
    />
    {#each [-0.43, 0.43] as x}
      {#each [-0.28, 0.28] as z}
        <Block
          at={[x, 0.45, z]}
          size={[0.107, 0.9, 0.107]}
          color="#68513a"
          grain={timber}
        />
      {/each}
    {/each}
    {#each [0, 1, 2] as level}
      <Block
        at={[-0.16 + level * 0.04, 1.018 + level * 0.026, 0.035]}
        size={[0.38, 0.028, 0.3]}
        rotation={[0, level * 0.16, 0]}
        color={index % 2 === 0 ? "#846841" : "#6a574e"}
        grain={leather}
      />
    {/each}
    {#if index === 0 && hasExhibit(room)}
      <T.Group position={[0, 1.58, -0.19]}>
        <FramedPrint index={exhibits[room].photo} width={0.87} />
      </T.Group>
    {:else}
      <T.Group position={[0.24, 1.04, -0.16]}>
        <ProjectObject id={packet.finds[0]?.id ?? ""} />
      </T.Group>
    {/if}
    <T.Group position={[0, 1.19, -0.08]}>
      <HousePlaque
        text={packet.title}
        width={0.87}
        height={0.26}
        color={activePacket === packet.id ? "#c9e2c2" : "#e6c596"}
      />
    </T.Group>
    <Candle at={[0.36, 0.997, 0.22]} height={0.113} />
  </T.Group>
{/each}
