<script lang="ts">
  import { T, useThrelte } from "@threlte/core";
  import { CanvasTexture, SRGBColorSpace } from "three";

  let {
    text,
    width = 0.45,
    height = 0.15,
    color = "#cfb588",
  }: {
    text: string;
    width?: number;
    height?: number;
    color?: string;
  } = $props();

  const { invalidate } = useThrelte();
  const surface = document.createElement("canvas");
  surface.width = 512;
  surface.height = 192;
  const brush = surface.getContext("2d");

  const ink = new CanvasTexture(surface);
  ink.colorSpace = SRGBColorSpace;

  $effect(() => {
    if (!brush) return;
    brush.fillStyle = "#242521";
    brush.fillRect(0, 0, 512, 192);
    brush.strokeStyle = "#aa9165";
    brush.lineWidth = 4;
    brush.strokeRect(8, 8, 496, 176);
    brush.font = "bold 54px Georgia, serif";
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.fillStyle = color;
    const lines: string[] = [];
    let current = "";
    for (const word of text.split(/\s+/)) {
      const next = current ? current + " " + word : word;
      if (current && brush.measureText(next).width > 450) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    const shown = lines.slice(0, 3);
    shown.forEach((line, index) => {
      brush.fillText(
        line + (index === 2 && lines.length > 3 ? "…" : ""),
        256,
        96 + (index - (shown.length - 1) / 2) * 47,
        456,
      );
    });
    ink.needsUpdate = true;
    invalidate();
    return () => ink.dispose();
  });
</script>

<T.Mesh>
  <T.PlaneGeometry args={[width, height]} />
  <T.MeshBasicMaterial map={ink} color="#e2d9c9" />
</T.Mesh>
