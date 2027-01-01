<script lang="ts">
  import type { Remember } from "./caretaker";
  import { clues, type ClueId } from "./clues";
  import { filed, type Case, type Closing, type Place } from "./case";
  import Finding from "./Finding.svelte";
  import Argument from "./Argument.svelte";

  let {
    game,
    atHall,
    goHome,
    remember,
    place,
    seal,
    readFile,
  }: {
    game: Case;
    atHall: boolean;
    goHome: () => void;
    remember: Remember;
    place: (id: ClueId, where: Place) => void;
    seal: (closing: Closing) => void;
    readFile: () => void;
  } = $props();

  const columns = [
    { id: "proof", title: "Proof", hint: "She kept four" },
    { id: "objection", title: "Objection", hint: "She merged them" },
    { id: "pocket", title: "Pocket", hint: "Undecided" },
  ] as const;
  let selection = $state<ClueId>();
  let compare = $state<ClueId>();
  let closing = $state(false);

  function select(id: ClueId) {
    if (id !== selection && id !== compare)
      remember({ type: "inspect", clue: id });
    if (!selection || selection === id) {
      selection = selection ? undefined : id;
      compare = undefined;
    } else compare = compare === id ? undefined : id;
  }
</script>

{#if closing}
  <Argument {game} {seal} cancel={() => (closing = false)} />
{:else}
  <h2>Investigation board</h2>
  <p>
    September 2026 · Happen to Have? · Four calls cost about $0.0015 more per
    contribution. Did Ashley keep paying after the tests tied?
  </p>
  <small>
    {selection
      ? "Select a second clue to compare. Select the first again to clear."
      : "Open a note to review it or file it from your pocket."}
  </small>
  <div class="board">
    {#each columns as column}
      <section class={column.id}>
        <h3>{column.title}</h3>
        <div class="notes">
          {#each game.entries.filter((entry) => entry.place === column.id) as { id }}
            <button
              class="pin"
              aria-pressed={id === selection || id === compare}
              onclick={() => select(id)}
            >
              {clues[id].title}
            </button>
          {:else}
            <span>{column.hint}</span>
          {/each}
        </div>
      </section>
    {/each}
  </div>
  {#if selection}
    <div class={{ paired: !!compare }}>
      <div><Finding id={selection} {game} {place} /></div>
      {#if compare}<div><Finding id={compare} {game} {place} /></div>{/if}
    </div>
  {/if}
  <div class="actions">
    {#if game.closing}
      <button class="gold" onclick={readFile}>Read case file</button>
    {:else if atHall && filed(game).length}
      <button class="gold" onclick={() => (closing = true)}>
        Deliver verdict
      </button>
    {:else if !filed(game).length}
      <p>File one clue to unlock a verdict in the Entry Hall.</p>
    {/if}
    {#if !atHall}<button onclick={goHome}>Return to Entry Hall</button>{/if}
  </div>
{/if}

<style>
  .board {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    background:
      linear-gradient(#371c1077, #34170788),
      url("/workshop-leather.jpg") center/cover;
    border: 8px ridge #835332;
    box-shadow: inset 0 0 30px #000;
    margin-top: 1em;
    padding: clamp(10px, 3vw, 28px);
  }
  section {
    --thread: #e6b65c;
    text-align: center;
    min-width: 0;
  }
  .objection {
    --thread: #bc4241;
    border-left: 1px solid #daac7659;
  }
  .pocket {
    grid-column: 1/-1;
    border-top: 1px solid #daac7659;
    padding-top: 0.6rem;
    --thread: #648080;
  }
  h3 {
    color: #ffebca;
    text-shadow: 0 2px 4px #000;
  }
  .notes {
    display: flex;
    gap: 0.8rem;
    justify-content: center;
    flex-wrap: wrap;
    align-items: center;
    background: linear-gradient(
        5deg,
        transparent 48%,
        var(--thread) 49%,
        var(--thread) 50%,
        transparent 51%
      )
      center/100% 54px no-repeat;
  }
  span {
    background: #211816;
    padding: 0.4rem;
    color: #e3ccb1;
  }
  .pin {
    background: #efdfb8;
    color: #261914;
    box-shadow: 2px 5px 7px #120b09a8;
    transform: rotate(-2deg);
    position: relative;
    padding: 1.1em 0.6em 0.6em;
    font:
      bold 1rem Georgia,
      serif;
    max-width: 11rem;
  }
  .pin:nth-child(even) {
    transform: rotate(2deg);
  }
  .pin:before {
    content: "";
    width: 10px;
    height: 10px;
    position: absolute;
    top: 4px;
    left: 47%;
    border-radius: 50%;
    background: var(--thread);
    box-shadow: 1px 2px 3px #261914;
  }
  .pin[aria-pressed="true"] {
    outline: 3px solid #ffcb72;
    background: #fff6df;
  }
  .paired {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  @media (max-width: 600px) {
    .paired {
      display: block;
    }
    .board {
      gap: 0.6rem;
    }
  }
</style>
