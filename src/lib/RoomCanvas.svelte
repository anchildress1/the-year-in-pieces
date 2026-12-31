<script lang="ts">
  import { Canvas } from "@threlte/core";
  import type { ComponentProps } from "svelte";
  import { PCFShadowMap } from "three";
  import Room from "./Room.svelte";

  let props: ComponentProps<typeof Room> = $props();
</script>

<Canvas shadows={PCFShadowMap} dpr={[1, 1.65]}>
  <Room {...props} />
</Canvas>
