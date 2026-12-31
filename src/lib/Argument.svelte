<script lang="ts">
  import { clues, type ClueId } from "./clues";
  import {
    argumentsFor,
    filed,
    type Case,
    type Closing,
    type Verdict,
  } from "./case";
  let {
    game,
    seal,
    cancel,
  }: { game: Case; seal: (closing: Closing) => void; cancel: () => void } =
    $props();
  let verdict = $state<Verdict>();
  let exhibit = $state<ClueId>();
  let reason = $state("");
  function decide(value: Verdict) {
    verdict = value;
    reason = "";
  }
</script>

<h2>Make your case</h2>
<div class="actions">
  <button aria-pressed={verdict === "accuse"} onclick={() => decide("accuse")}>
    Accuse · She kept four
  </button>
  <button aria-pressed={verdict === "pardon"} onclick={() => decide("pardon")}>
    Pardon · She merged them
  </button>
</div>
<label>
  Which filed exhibit do you rely on?
  <select bind:value={exhibit}>
    <option value={undefined} disabled>Choose evidence</option>
    {#each filed(game) as { id, place }}<option value={id}>
        {clues[id].title} · {place}
      </option>{/each}
  </select>
</label>
{#if exhibit}<p class="paper">{clues[exhibit].finding}</p>{/if}
{#if verdict}
  <fieldset>
    <legend>What do you infer?</legend>
    {#each Object.entries(argumentsFor[verdict]) as [id, text]}
      <label>
        <input type="radio" value={id} bind:group={reason} />
        {text}
      </label>
    {/each}
  </fieldset>
{/if}
<small>Sealing freezes your board. Either verdict opens the attic.</small>
<div class="actions">
  <button onclick={cancel}>Keep investigating</button>
  <button
    class="gold"
    disabled={!exhibit || !reason || !verdict}
    onclick={() => {
      if (verdict && exhibit && reason) seal({ verdict, exhibit, reason });
    }}
  >
    Seal verdict
  </button>
</div>
