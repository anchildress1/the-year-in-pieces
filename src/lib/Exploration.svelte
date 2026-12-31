<script lang="ts">
  import type { ClueId } from "./clues";
  import { onMount } from "svelte";
  import {
    walk,
    walkKeys,
    nearbyTarget,
    canReach,
    type Move,
    type Pose,
    type RoomName,
  } from "./exploration";
  import { doorsIn, roomNames } from "./mansion";

  let {
    room,
    pose = $bindable(),
    paused,
    focus,
    pins,
    canOpen,
    use,
    notify,
  }: {
    room: RoomName;
    pose: Pose;
    paused: boolean;
    focus?: string;
    pins: ClueId[];
    canOpen: boolean;
    use: (id: string) => void;
    notify: (text: string) => void;
  } = $props();

  let viewportElement: HTMLDivElement;
  let animationFrame = 0;
  let lastFrame = 0;
  let lookPointer: { id: number; x: number; moved: boolean } | undefined;
  let suppressClick = false;
  const heldKeys = new Map<string, Move>();
  const controls: { move: Move; symbol: string; label: string }[] = [
    { move: "turnLeft", symbol: "↶", label: "Turn left" },
    { move: "forward", symbol: "↑", label: "Walk forward" },
    { move: "turnRight", symbol: "↷", label: "Turn right" },
    { move: "left", symbol: "←", label: "Step left" },
    { move: "back", symbol: "↓", label: "Walk back" },
    { move: "right", symbol: "→", label: "Step right" },
  ];
  const target = $derived(nearbyTarget(pose, room));

  let ready = $state(false);
  let reduced = $state(false);
  let webgl = $state(false);
  let Scene = $state<typeof import("../lib/RoomCanvas.svelte").default>();

  let width = $state(0);
  let height = $state(0);

  onMount(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const motionChanged = () => (reduced = media.matches);
    motionChanged();
    media.addEventListener("change", motionChanged);

    webgl = Boolean(globalThis.WebGL2RenderingContext);
    if (webgl) {
      void import("../lib/RoomCanvas.svelte")
        .then(({ default: RoomCanvas }) => {
          Scene = RoomCanvas;
        })
        .catch(() => {
          webgl = false;
        });
    }

    ready = true;
    return () => {
      stopMoving();
      media.removeEventListener("change", motionChanged);
    };
  });
  $effect(() => {
    if (paused) stopMoving();
  });

  function advance(delta: number, moves: ReadonlySet<Move>) {
    pose = walk(pose, room, moves, delta);
  }
  function frame(now: number) {
    if (!heldKeys.size) {
      animationFrame = 0;
      return;
    }
    const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
    lastFrame = now;
    if (!reduced) advance(delta, new Set(heldKeys.values()));
    animationFrame = requestAnimationFrame(frame);
  }

  function startMoving(id: string, move: Move) {
    if (heldKeys.has(id)) {
      if (reduced) advance(0.095, new Set([move]));
      return;
    }
    notify("");
    heldKeys.set(id, move);
    advance(0.095, new Set([move]));
    if (!animationFrame && !reduced) {
      lastFrame = 0;
      animationFrame = requestAnimationFrame(frame);
    }
  }

  function stopMoving() {
    heldKeys.clear();
    lookPointer = undefined;
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastFrame = 0;
  }

  function beginLook(event: PointerEvent) {
    if (event.button !== 0) return;
    viewportElement.focus({ preventScroll: true });
    suppressClick = false;
    lookPointer = { id: event.pointerId, x: event.clientX, moved: false };
  }

  function dragLook(event: PointerEvent) {
    if (!lookPointer || lookPointer.id !== event.pointerId) return;
    const distance = event.clientX - lookPointer.x;
    if (!lookPointer.moved && Math.abs(distance) < 6) return;
    if (!lookPointer.moved && event.currentTarget instanceof HTMLElement) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    lookPointer.moved = true;
    lookPointer.x = event.clientX;
    const step = Math.max(-42, Math.min(distance, 42));
    pose = { ...pose, yaw: pose.yaw - step * 0.005 };
  }

  function endLook(event: PointerEvent) {
    if (lookPointer?.id !== event.pointerId) return;
    suppressClick = lookPointer.moved;
    lookPointer = undefined;
  }

  function keydown(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      paused ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey
    )
      return;
    if (event.code === "KeyE" && !event.repeat) {
      event.preventDefault();
      if (target) interact(target.id);
      else notify("Move closer and face the object to inspect it.");
      return;
    }
    const move = walkKeys[event.code];
    if (!move || (event.repeat && !heldKeys.has(event.code))) return;
    event.preventDefault();
    startMoving(event.code, move);
  }
  function interact(id: string) {
    if (paused) return;
    if (!canReach(pose, room, id)) {
      notify("Walk closer to reach it.");
      return;
    }
    stopMoving();
    use(id);
  }
</script>

<svelte:window
  onkeydown={keydown}
  onkeyup={(event) => heldKeys.delete(event.code)}
  onblur={stopMoving}
/>
<div
  class="viewport"
  bind:this={viewportElement}
  role="region"
  aria-label="Explore the house"
  tabindex="-1"
  bind:clientWidth={width}
  bind:clientHeight={height}
>
  <div
    class="scene"
    aria-hidden="true"
    role="presentation"
    onpointerdown={beginLook}
    onpointermove={dragLook}
    onpointerup={endLook}
    onpointercancel={endLook}
    onclickcapture={(event) => {
      if (suppressClick) event.stopPropagation();
      suppressClick = false;
    }}
  >
    {#if webgl && Scene && width && height}
      <svelte:boundary onerror={() => (webgl = false)}>
        <Scene
          {room}
          {pose}
          {pins}
          {focus}
          {width}
          {height}
          {reduced}
          inspect={interact}
          {canOpen}
        />
      </svelte:boundary>
    {/if}
  </div>

  {#if ready && !webgl}
    <div class="flat">
      <p>3D unavailable · Room exits</p>
      {#each doorsIn(room) as door}<button onclick={() => use(door.id)}>
          {roomNames[door.to]}
        </button>{/each}
    </div>
  {:else if !Scene}<p class="flat">Lighting the house…</p>{/if}
  <div class="game-controls" aria-label="Movement controls">
    {#each controls as control}
      <button
        type="button"
        data-game-control
        aria-label={control.label}
        onpointerdown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          startMoving(String(event.pointerId), control.move);
        }}
        onpointerup={(event) => heldKeys.delete(String(event.pointerId))}
        onpointercancel={(event) => heldKeys.delete(String(event.pointerId))}
        onlostpointercapture={(event) =>
          heldKeys.delete(String(event.pointerId))}
        onclick={(event) => {
          if (event.detail === 0) advance(0.25, new Set([control.move]));
        }}
      >
        {control.symbol}
      </button>
    {/each}
  </div>
  {#if target}
    <button
      type="button"
      class="game-interact"
      data-game-control
      onclick={() => interact(target.id)}
    >
      <kbd aria-hidden="true">E</kbd>
      {target.label}
    </button>
  {/if}
</div>

<style>
  .viewport,
  .scene {
    position: absolute;
    inset: 0;
    touch-action: none;
    outline: none;
  }
  .flat,
  .game-controls,
  .game-interact {
    z-index: 2;
  }
  .flat,
  .game-interact {
    position: absolute;
    bottom: 25%;
    left: 50%;
    transform: translateX(-50%);
    background: #151410f0;
    max-width: 93vw;
    width: max-content;
  }
  .game-interact {
    border: 1px solid #f5c575;
    box-shadow: 0 6px 22px #000b;
  }
  .game-controls {
    position: absolute;
    bottom: 24px;
    right: 28px;
    display: grid;
    grid-template-columns: repeat(3, 42px);
    gap: 4px;
  }
  .game-controls button {
    touch-action: none;
    user-select: none;
    padding: 0;
    height: 39px;
    font-size: 1.2rem;
  }
  @media (max-width: 750px) {
    .game-controls {
      bottom: 15px;
      right: 12px;
    }
    .game-interact {
      bottom: 150px;
    }
  }
</style>
