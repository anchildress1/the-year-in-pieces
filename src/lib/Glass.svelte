<script lang="ts">
  import { T } from "@threlte/core";
  import { DoubleSide, Shape } from "three";

  let { size = 1, light = 0 }: { size?: number; light?: number } = $props();

  const colors = [
    "#f5ab54",
    "#ed714d",
    "#5fc5a3",
    "#5b8eda",
    "#ad80d0",
    "#f0ca79",
  ];
  const sections = 12;

  function point(radius: number, step: number): [number, number] {
    const theta = (step * Math.PI * 2) / sections;
    return [radius * Math.sin(theta), radius * Math.cos(theta)];
  }

  function pane(points: [number, number][]) {
    const x = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const y = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    const shape = new Shape();
    points.forEach(([px, py], index) => {
      const next: [number, number] = [
        px * 0.96 + x * 0.04,
        py * 0.96 + y * 0.04,
      ];
      if (index === 0) shape.moveTo(...next);
      else shape.lineTo(...next);
    });
    shape.closePath();
    return shape;
  }

  const panes = Array.from({ length: sections }, (_, index) => {
    const outer = point(0.97, index);
    const nextOuter = point(0.97, index + 1);
    const mid = point(0.7, index + 0.5);
    const inner = point(0.26, index);
    const nextInner = point(0.26, index + 1);
    return [
      {
        shape: pane([outer, nextOuter, mid]),
        color: colors[index % colors.length],
      },
      {
        shape: pane([outer, mid, nextOuter, nextInner, inner]),
        color: colors[(index + 2) % colors.length],
      },
      {
        shape: pane([[0, 0], inner, nextInner]),
        color: colors[(index + 4) % colors.length],
      },
    ];
  }).flat();
</script>

<T.Group scale={size}>
  <T.Mesh>
    <T.CircleGeometry args={[1.025, 12]} />
    <T.MeshStandardMaterial color="#302924" side={DoubleSide} />
  </T.Mesh>
  <T.Mesh position.z={0.013}>
    <T.RingGeometry args={[0.986, 1.05, 12]} />
    <T.MeshStandardMaterial
      color="#a07951"
      metalness={0.55}
      roughness={0.42}
      side={DoubleSide}
    />
  </T.Mesh>
  {#each panes as { shape, color }}
    <T.Mesh position.z={0.025}>
      <T.ShapeGeometry args={[shape]} />
      <T.MeshStandardMaterial
        {color}
        emissive={color}
        emissiveIntensity={0.2 + light * 0.94}
        side={DoubleSide}
        roughness={0.32}
      />
    </T.Mesh>
  {/each}
</T.Group>
