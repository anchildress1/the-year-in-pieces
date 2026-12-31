<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { clues, projectFor } from "./clues";
  import { filed, reasonText, type Case, type Closing } from "./case";
  import Sources from "./Sources.svelte";
  import { readJsonObject } from "./validation";
  let {
    game,
    closing,
    shared,
    restart,
  }: { game: Case; closing: Closing; shared: boolean; restart: () => void } =
    $props();
  let result = $state<{ outcome: string; record: string; inference: string }>();
  let failed = $state(false);
  let copied = $state(false);
  let link = $state("");
  let dissent = $state(false);
  const controller = new AbortController();
  onDestroy(() => controller.abort());

  async function openRecord() {
    failed = false;
    try {
      const response = await fetch("/api/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(game),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("No decision");
      const parsed = await readJsonObject(response);
      if (controller.signal.aborted) return;
      if (
        !parsed ||
        typeof parsed.outcome !== "string" ||
        typeof parsed.record !== "string" ||
        typeof parsed.inference !== "string"
      ) {
        throw new Error("Invalid verdict record");
      }
      result = {
        outcome: parsed.outcome,
        record: parsed.record,
        inference: parsed.inference,
      };
    } catch {
      if (controller.signal.aborted) return;
      failed = true;
    }
  }
  onMount(() => {
    void openRecord();
  });
  async function share() {
    const url = new URL("/", location.origin);
    url.searchParams.set("case-v1", JSON.stringify(game));
    link = url.href;
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
    } catch {
      copied = false;
    }
  }
</script>

<small>
  {shared ? "Visiting another investigator’s file" : "Your 2026 case file"} · The
  Fourth Opinion
</small>
{#if result}
  <h2>{result.outcome}</h2>
  <article class="paper">
    <h3>
      {closing.verdict === "accuse" ? "Accuse" : "Pardon"} · {clues[
        closing.exhibit
      ].title}
    </h3>
    <p>{reasonText(closing)}</p>
    <small>What your citation establishes</small>
    <p>{result.inference}</p>
    <p>{clues[closing.exhibit].limit}</p>
  </article>
  <h3>The September decision</h3>
  <p>{result.record}</p>
  <Sources id="project-happen-to-have" />
  <div class="links">
    <a
      href="https://github.com/anchildress1/happen-to-have/blob/d8ed2ab9d80ef79dc8064f370eddfacc0f83cc25/docs/spike-002-guardrails.md#what-later-measurement-overturned"
      target="_blank"
      rel="noreferrer"
    >
      Engineering record ↗
    </a>
    <a
      href="https://anchildress1.dev/notes?project=Happen+to+Have%3F"
      target="_blank"
      rel="noreferrer"
    >
      Ashley’s System Notes ↗
    </a>
  </div>
  <details>
    <summary>{filed(game).length} filed · Trace your evidence</summary>
    {#each filed(game) as { id, place }}
      <article class="paper">
        <small>{place}</small>
        <h3>{clues[id].title}</h3>
        <p>{clues[id].finding}</p>
        <Sources id={projectFor(id)} />
      </article>
    {/each}
  </details>
  <button aria-pressed={dissent} onclick={() => (dissent = !dissent)}>
    Challenge the interpretation
  </button>
  {#if dissent}<p>
      Would you pay for insurance against a prohibited downgrade? The record
      fixes what Ashley did. It can’t show that a future downgrade would have
      happened, or that four calls would have saved it.
    </p>{/if}
  <details open>
    <summary>Last words · Dramatized</summary>
    <p>
      Claude — “Ashley gave me permission to do less work. I should have asked
      for that in writing. Oh, wait.”
    </p>
    <p>
      Codex — “She removed a requirement and kept the implementation. Somewhere
      a product manager just felt a disturbance.”
    </p>
  </details>
{:else if failed}
  <p role="alert">The record didn’t arrive. Your verdict is sealed.</p>
  <button onclick={openRecord}>Retry</button>
{:else}<p>Opening the September record…</p>{/if}
<div class="actions">
  <button onclick={share}>{copied ? "Link copied" : "Copy case link"}</button>
  {#if shared}<a href="/" data-sveltekit-reload>
      Return to my investigation
    </a>{:else}<button onclick={restart}>Start a new case</button>{/if}
</div>
{#if link && !copied}<input aria-label="Case link" readonly value={link} />{/if}
<small>Concept credit · Ashley Childress’s House of Accusations</small>
