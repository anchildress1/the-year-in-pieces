<script lang="ts">
  import { clues, projectFor, type ClueId } from "./clues";
  import type { Case, Place } from "./case";
  import Sources from "./Sources.svelte";
  let {
    id,
    game,
    place,
  }: { id: ClueId; game: Case; place: (id: ClueId, where: Place) => void } =
    $props();
  const current = $derived(
    game.entries.find((entry) => entry.id === id)?.place,
  );
</script>

<article class="paper">
  <h3>{clues[id].title}</h3>
  <p>{clues[id].finding}</p>
  <Sources id={projectFor(id)} />
</article>
{#if !game.closing && (!current || current === "pocket")}
  <small>Filing is permanent. Does this support keeping four?</small>
  <div class="actions">
    <button class="gold" onclick={() => place(id, "proof")}>Proof</button>
    <button class="red" onclick={() => place(id, "objection")}>
      Objection
    </button>
    {#if !current}<button onclick={() => place(id, "pocket")}>
        Pocket
      </button>{/if}
  </div>
{:else if current}
  <small>On the board · {current}</small>
{/if}
