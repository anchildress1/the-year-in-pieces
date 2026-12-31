<script lang="ts">
  import { T, useThrelte } from "@threlte/core";
  import { interactivity } from "@threlte/extras";
  import { onDestroy } from "svelte";
  import { Tween } from "svelte/motion";
  import {
    DoubleSide,
    RepeatWrapping,
    SRGBColorSpace,
    TextureLoader,
  } from "three";
  import Block from "./Block.svelte";
  import RoseWindow from "./RoseWindow.svelte";
  import ManorWalls from "./ManorWalls.svelte";
  import Candle from "./Candle.svelte";
  import LightShaft from "./LightShaft.svelte";
  import WorkshopSet from "./WorkshopSet.svelte";
  import { type Pose, type RoomName } from "./exploration";
  import ArchiveRoom from "./ArchiveRoom.svelte";
  import ManorDoors from "./ManorDoors.svelte";
  import { clues, type ClueId } from "./clues";

  let {
    room,
    pose,
    focus,
    pins,
    width,
    height,
    reduced,
    inspect,
    canOpen,
  }: {
    room: RoomName;
    pose: Pose;
    focus: string | undefined;
    pins: ClueId[];
    width: number;
    height: number;
    reduced: boolean;
    inspect: (id: string) => void;
    canOpen: boolean;
  } = $props();

  interactivity();

  const { invalidate } = useThrelte();
  const loader = new TextureLoader();

  function loadMaterial(url: string, repeat?: [number, number]) {
    const texture = loader.load(url, () => invalidate());
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    if (repeat) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.repeat.set(...repeat);
    }
    return texture;
  }

  const glass = loadMaterial("/rose.jpg");
  const doorMap = loadMaterial("/door.jpg");
  const windowMap = loadMaterial("/window.jpg");
  const paper = loadMaterial("/walls.jpg", [3, 1]);
  const timber = loadMaterial("/workshop-timber.jpg", [1, 2.3]);
  const brick = loadMaterial("/workshop-brick.jpg", [6, 2.8]);
  const leather = loadMaterial("/workshop-leather.jpg");
  const iron = loadMaterial("/workshop-iron.jpg");
  onDestroy(() => {
    glass.dispose();
    doorMap.dispose();
    windowMap.dispose();
    paper.dispose();
    brick.dispose();
    timber.dispose();
    leather.dispose();
    iron.dispose();
  });

  const attic = $derived(room === "attic");
  const atticLight = new Tween(0);
  const compact = $derived(width / height < 1.18);
  const pinnedFinds = $derived(pins.slice(0, 6).map((id) => clues[id]));

  $effect(() => {
    void atticLight.set(attic ? 1 : 0, {
      duration: attic && !reduced ? 640 : 0,
    });
  });
</script>

<T.PointLight
  position={[
    pose.x + 0.42 * Math.cos(pose.yaw),
    1.56,
    pose.z - 0.42 * Math.sin(pose.yaw),
  ]}
  intensity={1.1}
  color="#ffc07b"
  distance={3.2}
/>
{#if attic}
  <T.PerspectiveCamera
    makeDefault
    position={[pose.x, 1.72, pose.z]}
    rotation={[0.109, pose.yaw, 0, "YXZ"]}
    fov={compact ? 60 : 49}
    near={0.15}
    far={34}
  />
  <T.HemisphereLight args={["#7e99b4", "#221e1d", 0.62]} />
  <T.DirectionalLight
    position={[-2.4, 5, 2.8]}
    color="#94c9ff"
    intensity={1.21}
    castShadow
    shadow.mapSize.width={1024}
    shadow.mapSize.height={1024}
    shadow.bias={-0.0003}
  />
  <T.DirectionalLight position={[1.7, 3, 5]} color="#abc8df" intensity={0.31} />
  <ManorWalls {timber} />

  <T.Group position={[0, 2.9, -2.135]}>
    <RoseWindow {glass} lit={pins.length} light={atticLight.current} />
  </T.Group>
  <T.PointLight
    position={[0, 3.35, -1.75]}
    color="#90c5fc"
    intensity={1 + atticLight.current * 9}
    distance={5.5}
  />
  <LightShaft
    start={[0, 3.53, -2.05]}
    end={[0.2, 0.04, 2.15]}
    spread={1.12}
    strength={atticLight.current * 0.42}
    tint="#8acaff"
  />
  <LightShaft
    start={[-0.15, 3.41, -2.04]}
    end={[-0.68, 0.05, 1.74]}
    spread={0.6}
    strength={atticLight.current * 0.23}
    tint="#8bc6f1"
  />
  {#each ["#e66a51", "#eaa84f", "#5ccee2", "#71cf9b", "#ad7ccd"] as color, index}
    <T.Mesh
      position={[-1.63 + index * 0.43, 0.019, 0.35 + index * 0.18]}
      rotation={[-Math.PI / 2, 0, 0.6]}
    >
      <T.CircleGeometry args={[0.67, 5]} />
      <T.MeshBasicMaterial
        {color}
        side={DoubleSide}
        opacity={atticLight.current * 0.38}
        transparent
        depthWrite={false}
      />
    </T.Mesh>
  {/each}
  <Candle at={[-1.1, 0.02, -1.22]} height={0.62} />
  <Candle at={[-0.79, 0.02, -1.39]} height={0.48} />
  <Candle at={[2.13, 0.03, -1.47]} height={0.83} />
  <T.PointLight
    position={[2.13, 0.99, -1.47]}
    color="#ff9f59"
    intensity={2.2}
    distance={2.8}
  />
  <Block
    at={[0.4, 0.41, 0.25]}
    size={[2.42, 0.77, 1.17]}
    color="#694c36"
    grain={timber}
  />
  <Block
    at={[0.4, 0.84, 0.25]}
    size={[2.58, 0.1, 1.31]}
    color="#9b8061"
    grain={timber}
  />
  {#each pinnedFinds as find, index}
    <Block
      at={[-0.35 + (index % 3) * 0.76, 0.905, index < 3 ? 0.53 : -0.07]}
      size={[0.55, 0.027, 0.49]}
      color={find.room === "parlor" ? "#aa7664" : "#d0b890"}
      rotation={[0, 0.14 - index * 0.12, 0]}
    />
    {#each [0.12, 0.23, 0.34] as z}
      <Block
        at={[-0.35 + (index % 3) * 0.76, 0.922, z + (index < 3 ? 0.26 : -0.34)]}
        size={[0.31, 0.004, 0.012]}
        color="#594133"
      />
    {/each}
  {/each}
  <Block at={[-2.49, 0.24, -1.33]} size={[0.7, 0.43, 1.18]} color="#4e3c2e" />
  <Block at={[-2.49, 0.5, -1.33]} size={[0.74, 0.1, 1.22]} color="#795a40" />
{:else}
  <T.PerspectiveCamera
    makeDefault
    position={[pose.x, 1.77, pose.z]}
    rotation={[-0.081, pose.yaw, 0, "YXZ"]}
    fov={compact ? 67 : 51}
    near={0.14}
    far={38}
  />
  {#if room === "workshop"}
    <WorkshopSet
      {brick}
      {timber}
      {leather}
      {iron}
      {focus}
      {reduced}
      {pins}
      {inspect}
    />
  {:else if room !== "attic"}
    <ArchiveRoom
      {windowMap}
      {paper}
      {pins}
      {room}
      {timber}
      {leather}
      {brick}
      activePacket={focus}
      {inspect}
    />
  {/if}
{/if}
{#key room}
  <ManorDoors {doorMap} {room} {canOpen} {inspect} />
{/key}
