<script lang="ts">
  import { T } from "@threlte/core";
  import { onDestroy } from "svelte";
  import { CanvasTexture, Object3D } from "three";

  const panes = document.createElement("canvas");
  panes.width = panes.height = 128;
  const painter = panes.getContext("2d");
  if (painter) {
    painter.fillStyle = "#090c12";
    painter.fillRect(0, 0, 128, 128);
    const light = painter.createLinearGradient(0, 0, 0, 128);
    light.addColorStop(0, "#a0b4bf");
    light.addColorStop(0.43, "#f5f9ff");
    light.addColorStop(1, "#a7bdce");
    painter.fillStyle = light;
    for (let row = 0; row < 2; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        painter.fillRect(17 + column * 33, 15 + row * 50, 28, 45);
      }
    }
  }

  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 64;
  const graphite = shadow.getContext("2d");
  if (graphite) {
    const falloff = graphite.createRadialGradient(32, 32, 2, 32, 32, 32);
    falloff.addColorStop(0, "rgba(0,0,0,0.9)");
    falloff.addColorStop(0.48, "rgba(0,0,0,0.59)");
    falloff.addColorStop(1, "rgba(0,0,0,0)");
    graphite.fillStyle = falloff;
    graphite.fillRect(0, 0, 64, 64);
  }

  const windowMask = new CanvasTexture(panes);
  const floorShadow = new CanvasTexture(shadow);
  const moonPatch = new Object3D();
  moonPatch.position.set(0.7, 0.04, 0.08);
  const farPatch = new Object3D();
  farPatch.position.set(0.85, 0.04, -4.25);

  const shadows: {
    position: [number, number, number];
    size: [number, number];
  }[] = [
    { position: [-1.07, 0.008, 1.48], size: [3.72, 1.82] },
    { position: [-1.81, 0.009, 0.48], size: [1.85, 1.88] },
    { position: [-2.02, 0.009, -2.65], size: [1.62, 1.58] },
    { position: [-2.05, 0.009, -5.31], size: [1.48, 1.56] },
    { position: [2.57, 0.009, -1.64], size: [1.35, 2] },
    { position: [2.57, 0.009, -3.8], size: [1.35, 2] },
    { position: [2.57, 0.009, -6.78], size: [1.35, 2] },
  ];

  onDestroy(() => {
    windowMask.dispose();
    floorShadow.dispose();
  });
</script>

<T is={moonPatch} />
<T is={farPatch} />
<T.SpotLight
  position={[-2.91, 3.48, -0.63]}
  target={moonPatch}
  map={windowMask}
  color="#a9d3f5"
  angle={0.33}
  penumbra={0.42}
  intensity={15}
  distance={7.7}
/>
<T.SpotLight
  position={[-2.9, 3.51, -5.89]}
  target={farPatch}
  map={windowMask}
  color="#9cc9ed"
  angle={0.304}
  penumbra={0.5}
  intensity={20}
  distance={8.1}
/>
{#each shadows as { position, size }}
  <T.Mesh {position} rotation.x={-Math.PI / 2}>
    <T.PlaneGeometry args={size} />
    <T.MeshBasicMaterial
      map={floorShadow}
      transparent
      opacity={0.65}
      depthWrite={false}
      toneMapped={false}
    />
  </T.Mesh>
{/each}
