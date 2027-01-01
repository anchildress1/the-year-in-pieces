<script lang="ts">
  import "./archive.css";
  import { onMount } from "svelte";
  import { spotifyShare } from "../lib/archive";
  import {
    decodeCase,
    saveKey,
    filed,
    placeClue,
    type Case,
    type Closing,
    type Place,
  } from "../lib/case";
  import { charge, clues, type ClueId } from "../lib/clues";
  import { arrive, nearbyTarget } from "../lib/exploration";
  import { doorDestination, roomNames, type RoomName } from "../lib/mansion";
  import {
    ACTION_LIMIT,
    caretakerCue,
    decodeLocalSave,
    type CaretakerAction,
    newChat,
  } from "../lib/caretaker";
  import { newInterviews } from "../lib/interviews";
  import Exploration from "../lib/Exploration.svelte";
  import Board from "../lib/Board.svelte";
  import CaseFile from "../lib/CaseFile.svelte";
  import Caretaker from "../lib/Caretaker.svelte";
  import Inspection from "../lib/Inspection.svelte";
  import Overlay from "../lib/Overlay.svelte";

  type Panel = "board" | "guide" | "file" | "inspection";
  let game = $state<Case>({ entries: [] });
  let room = $state<RoomName>("entry");
  let pose = $state(arrive("entry"));
  let panel = $state<Panel>();
  let focus = $state<string>();
  let notice = $state("");
  let ready = $state(false);
  let shared = $state(false);
  let storageAvailable = $state(true);
  let interviews = $state(newInterviews());
  let chat = $state(newChat());
  let lastSave: string | null = null;
  let actions = $state<CaretakerAction[]>([]);
  let voice = $state(false);
  let record = $state<string>();
  const visit = $derived({
    room,
    game,
    actions,
    nearby: nearbyTarget(pose, room)?.label,
  });
  const cue = $derived(notice || caretakerCue(visit));
  const pins = $derived(filed(game).map(({ id }) => id));

  onMount(() => {
    const params = new URLSearchParams(location.search);
    const guest = decodeCase(params.get("case-v1"));
    if (guest?.closing) {
      shared = true;
      game = guest;
      showFile();
    } else {
      try {
        lastSave = localStorage.getItem(saveKey);
        const saved = decodeLocalSave(lastSave);
        if (saved) {
          game = saved.game;
          actions = saved.actions;
          chat = newChat(saved.history);
        }
        record = spotifyShare(
          localStorage.getItem("workshop:spotify") ?? "",
        )?.url;
      } catch {
        storageAvailable = false;
        notice = "Local saves are unavailable in this browser.";
      }
      if (game.closing) travel("attic");
      if (params.has("case-v1")) {
        notice = storageAvailable
          ? "Invalid case link. You’re in your own investigation."
          : "Invalid case link. Local saves are unavailable in this browser.";
      }
    }
    ready = true;
    return () => window.speechSynthesis?.cancel();
  });
  function canSave() {
    if (shared || !storageAvailable) return false;
    try {
      // A stale tab must not resurrect a conversation erased in another tab.
      if (localStorage.getItem(saveKey) === lastSave) return true;
      notice =
        "Another tab changed the case. Reload to use that save. Changes here stay in this tab.";
    } catch {
      notice = "Local saves are unavailable. Keep this tab open.";
    }
    storageAvailable = false;
    return false;
  }
  async function save(snapshot: string, spotify: string | undefined) {
    try {
      // The comparison and write must run under the same cross-tab lock.
      await navigator.locks.request(saveKey, () => {
        if (!canSave()) return;
        localStorage.setItem(saveKey, snapshot);
        lastSave = snapshot;
        if (spotify) localStorage.setItem("workshop:spotify", spotify);
        else localStorage.removeItem("workshop:spotify");
      });
    } catch {
      storageAvailable = false;
      notice = "Local saves are unavailable. Keep this tab open.";
    }
  }
  $effect(() => {
    if (!ready || shared || !storageAvailable) return;
    void save(
      JSON.stringify({ ...game, actions, history: chat.history }),
      record,
    );
  });
  $effect(() => {
    if (!ready || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (voice && !panel)
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(cue));
  });

  function remember(action: CaretakerAction) {
    actions = [...actions, action].slice(-ACTION_LIMIT);
  }
  function dismiss() {
    panel = undefined;
    focus = undefined;
  }
  function travel(to: RoomName) {
    dismiss();
    notice = "";
    pose = arrive(to, to === "entry" ? undefined : room);
    if (ready && room !== to) remember({ type: "enter", room: to });
    room = to;
  }
  function interact(id: string) {
    notice = "";
    const destination = doorDestination(id);
    if (destination === "attic" && !game.closing) {
      notice =
        "File an exhibit and deliver your verdict at the board to open the attic.";
    } else if (destination) travel(destination);
    else if (id === "board") panel = "board";
    else {
      focus = id;
      panel = "inspection";
    }
  }
  function place(id: ClueId, where: Place) {
    const next = placeClue(game, id, where);
    if (next === game) return;
    game = next;
    remember({ type: where, clue: id });
    notice =
      clues[id].title +
      (where === "pocket"
        ? " is in your pocket. Press B to review it."
        : " filed as " + where + ". Press B to compare your evidence.");
    if (panel !== "board") dismiss();
  }
  function seal(closing: Closing) {
    if (game.closing) return;
    game = { entries: game.entries, closing };
    travel("attic");
  }
  function showFile() {
    if (room !== "attic") travel("attic");
    panel = "file";
  }
  function restart() {
    const prompt = canSave()
      ? "Erase this local case and begin again?"
      : "Start a new case only in this tab? The saved case will stay unchanged.";
    if (!confirm(prompt)) return;
    game = { entries: [] };
    chat = newChat();
    interviews = newInterviews();
    travel("entry");
    actions = [];
  }
  function shortcut(event: KeyboardEvent) {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (
      event.target instanceof HTMLElement &&
      event.target.closest("input,textarea,select")
    )
      return;
    if (panel === "board" && event.code === "KeyE") {
      event.preventDefault();
      dismiss();
      return;
    }
    if (event.code === "KeyB") {
      if (panel === "board") dismiss();
      else {
        focus = undefined;
        panel = "board";
      }
    }
  }
</script>

<svelte:head>
  <title>The Year in Pieces · The Fourth Opinion</title>
</svelte:head>
<svelte:window onkeydown={shortcut} />
<main>
  <Exploration
    {room}
    bind:pose
    {pins}
    {focus}
    paused={!!panel}
    canOpen={!!game.closing}
    use={interact}
    notify={(text) => (notice = text)}
  />
  <header class="hud">
    <div>
      <small>The Year in Pieces · 2026</small>
      <h1>{roomNames[room]}</h1>
    </div>
    {#if room !== "attic"}<div class="charge" aria-label="Accusation">
        <small>The Fourth Opinion · Happen to Have?</small>
        <p>{charge}</p>
      </div>{:else}<div></div>{/if}
    <button onclick={() => (panel = "board")}>
      <kbd>B</kbd> Board · {game.entries.length}
    </button>
  </header>
  <div class="guide">
    <button class="speak" onclick={() => (panel = "guide")}>
      The Caretaker ↗
    </button>
    <p role="status">{cue}</p>
    <small class="keys">WASD walk　 ← → turn　 E interact　 B board</small>
    {#if room === "attic"}<button class="gold" onclick={showFile}>
        Read case file
      </button>{/if}
  </div>
</main>

{#if panel}
  <Overlay
    close={dismiss}
    title={panel === "file" ? "2026 case file" : "The Fourth Opinion"}
  >
    {#if panel === "board"}
      <Board
        {game}
        {place}
        {seal}
        {remember}
        atHall={room === "entry"}
        goHome={() => {
          travel("entry");
          panel = "board";
        }}
        readFile={showFile}
      />
    {:else if panel === "inspection" && focus}
      <Inspection
        bind:interviews
        {remember}
        {room}
        {focus}
        {game}
        {place}
        bind:record
      />
    {:else if panel === "guide"}
      <button aria-pressed={voice} onclick={() => (voice = !voice)}>
        {voice ? "Silence guide" : "Hear the guide"}
      </button>
      <Caretaker {visit} bind:chat saves={storageAvailable && !shared} />
    {:else if panel === "file" && game.closing}
      <CaseFile {game} closing={game.closing} {shared} {restart} />
    {/if}
  </Overlay>
{/if}
