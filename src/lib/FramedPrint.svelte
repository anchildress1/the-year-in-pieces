<script lang="ts">
  import { T, useThrelte } from "@threlte/core";
  import { TextureLoader, SRGBColorSpace } from "three";
  import Block from "./Block.svelte";
  let { index, width }: { index: number; width: number } = $props();
  const { invalidate } = useThrelte();
  const image = new TextureLoader().load("/photo.jpg", () => invalidate());
  image.colorSpace = SRGBColorSpace;
  image.repeat.set(0.327, 0.49);
  $effect(() => {
    image.offset.set((index % 3) / 3 + 0.003, index < 3 ? 0.505 : 0.005);
    invalidate();
    return () => image.dispose();
  });
</script>

<T.Group scale={width}>
  <Block at={[0, 0, 0]} size={[1.08, 1.08, 0.065]} color="#402913" />
  <Block
    at={[0, 0, 0.02]}
    size={[1.045, 1.045, 0.052]}
    color="#e0ac5e"
    metalness={0.32}
  />
  <T.Mesh position.z={0.05}>
    <T.PlaneGeometry args={[1, 1]} />
    <T.MeshStandardMaterial
      map={image}
      emissiveMap={image}
      emissive="#847665"
    />
  </T.Mesh>
</T.Group>
