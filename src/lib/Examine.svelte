<script lang="ts">
  import type { Remember } from "./caretaker";
  import { exhibits, type ExhibitRoom, type ClueId } from "./clues";
  import type { Case, Place } from "./case";
  import Finding from "./Finding.svelte";
  import Sources from "./Sources.svelte";
  let {
    room,
    game,
    remember,
    place,
  }: {
    room: ExhibitRoom;
    game: Case;
    remember: Remember;
    place: (id: ClueId, where: Place) => void;
  } = $props();

  const exhibit = $derived(exhibits[room]);
  let found = $state<ClueId>();
  let exchanged = $state(false);
  let lifted = $state(false);
  let first = $state(false);
  let second = $state(false);
  const both = $derived(first && second);

  function inspect(clue: ClueId) {
    found = clue;
    remember({ type: "inspect", clue });
  }
</script>

<div class="split">
  <div
    class={["still", { turned: exchanged }]}
    style:background-position={(exhibit.photo % 3) * 50 +
      "% " +
      (exhibit.photo < 3 ? 0 : 100) +
      "%"}
  ></div>
  <section>
    <h2>{exhibit.title}</h2>
    {#if !found}
      <p>{exhibit.scene}</p>
      <Sources id={exhibit.project} />
    {/if}
    {#if room === "gallery"}
      <div class="actions">
        <button onclick={() => inspect("note")}>Examine note</button>
        <button onclick={() => inspect("journal")}>Read journal</button>
        <button
          aria-pressed={exchanged}
          onclick={() => (exchanged = !exchanged)}
        >
          Exchange nameplates
        </button>
      </div>
      {#if exchanged}<p>
          The wolf reads every word perfectly. The Oracle guesses at your
          meaning. You lose a turn before the wolf even moves.
        </p>{/if}
    {:else if !found}
      {#if room === "control"}
        <p class="paper">
          Flash or better · Keep the uncertainty instruction<br /><del
            class={{ visible: lifted }}
          >
            Run four separate calls
          </del>
        </p>
        {#if !lifted}<button onclick={() => (lifted = true)}>
            Overlay the amendment
          </button>
        {:else}<button onclick={() => inspect("rule")}>
            Check what survived
          </button>{/if}
      {:else if room === "library"}
        {#if !lifted}<button onclick={() => (lifted = true)}>
            Hold copies to the light
          </button>
        {:else}<p class="paper">
            The combined prompt is missing one line. How should it handle
            uncertainty?
          </p>
          <button onclick={() => inspect("copy")}>
            Restore the line and rerun
          </button>{/if}
      {:else if room === "cellar"}
        {#if !lifted}<button onclick={() => (lifted = true)}>
            Peel back the label
          </button>
        {:else if !first}<button onclick={() => (first = true)}>
            Switch to Flash-Lite
          </button>
        {:else}<button onclick={() => inspect("reel")}>
            Run the marked reel
          </button>{/if}
      {:else if room === "workshop"}
        <div class="actions">
          <button aria-pressed={first} onclick={() => (first = true)}>
            While I wait
          </button>
          <button aria-pressed={second} onclick={() => (second = true)}>
            After I leave
          </button>
        </div>
        {#if first}<p>
            On the phone, transcription and follow-up share a response. A
            separate pass bought nothing.
          </p>{/if}
        {#if second}<p>
            In later analysis, three readings run independently. Their
            differences carry information.
          </p>{/if}
        {#if both}<button onclick={() => inspect("recording")}>
            Compare recordings
          </button>{/if}
      {:else if room === "back"}
        <div class="actions">
          <button aria-pressed={first} onclick={() => (first = true)}>
            Feed 200 commits
          </button>
          <button aria-pressed={second} onclick={() => (second = true)}>
            Feed 20,000 commits
          </button>
        </div>
        {#if first}<p>200 commits · feed stopped at 140 lines</p>{/if}
        {#if second}<p>20,000 commits · feed stopped at 140 lines</p>{/if}
        {#if both}<button onclick={() => inspect("invoice")}>
            Inspect the stop
          </button>{/if}
      {/if}
    {/if}
    {#if found}<Finding id={found} {game} {place} />{/if}
  </section>
</div>

<style>
  .still {
    background-image: url("/photo.jpg");
    background-size: 300% 200%;
    aspect-ratio: 1;
    box-shadow:
      inset 0 0 35px #0009,
      0 0 0 1px #866e44;
    align-self: start;
  }
  .turned {
    transform: scaleX(-1);
  }
  del:not(.visible) {
    text-decoration: none;
  }
  @media (max-width: 700px) {
    .still {
      width: min(40vw, 180px);
      margin: auto;
    }
  }
</style>
