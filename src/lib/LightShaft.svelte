<script lang="ts">
  import { T } from "@threlte/core";
  import { onDestroy, untrack } from "svelte";
  import {
    AdditiveBlending,
    BufferGeometry,
    Color,
    DoubleSide,
    Float32BufferAttribute,
  } from "three";

  let {
    start,
    end,
    spread,
    strength = 0.16,
    tint = "#6ea5d4",
  }: {
    start: [number, number, number];
    end: [number, number, number];
    spread: number;
    strength?: number;
    tint?: string;
  } = $props();

  const geometry = untrack(() => {
    const mesh = new BufferGeometry();
    mesh.setAttribute(
      "position",
      new Float32BufferAttribute(
        [
          start[0] - spread * 0.24,
          start[1],
          start[2],
          start[0] + spread * 0.24,
          start[1],
          start[2],
          end[0] + spread,
          end[1],
          end[2],
          end[0] - spread,
          end[1],
          end[2],
        ],
        3,
      ),
    );
    mesh.setAttribute(
      "uv",
      new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2),
    );
    mesh.setIndex([0, 1, 2, 0, 2, 3]);
    return mesh;
  });
  onDestroy(() => geometry.dispose());

  const uniforms = {
    beamColor: { value: new Color() },
    strength: { value: 0 },
  };
  $effect(() => {
    uniforms.strength.value = strength;
    uniforms.beamColor.value.set(tint);
  });

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const fragmentShader = `
    varying vec2 vUv;
    uniform vec3 beamColor;
    uniform float strength;
    void main() {
      float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
      float fade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.26, 1.0, vUv.y));
      gl_FragColor = vec4(beamColor, pow(edge, 1.8) * fade * strength);
      #include <colorspace_fragment>
    }
  `;
</script>

<T.Mesh {geometry} renderOrder={2}>
  <T.ShaderMaterial
    {vertexShader}
    {fragmentShader}
    {uniforms}
    transparent
    depthWrite={false}
    side={DoubleSide}
    blending={AdditiveBlending}
  />
</T.Mesh>
