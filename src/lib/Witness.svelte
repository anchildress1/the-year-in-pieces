<script lang="ts">
  import { onDestroy } from "svelte";
  import { clues, type ClueId } from "./clues";
  import { filed, type Case, type Place } from "./case";
  import {
    lines,
    questionLimit,
    historyLimit,
    writtenRecord,
    type WitnessName,
    type Interviews,
    type InterviewRequest,
    type Exchange,
  } from "./interviews";
  import Finding from "./Finding.svelte";

  let {
    game,
    place,
    interviews = $bindable(),
  }: {
    game: Case;
    place: (id: ClueId, where: Place) => void;
    interviews: Interviews;
  } = $props();

  let line = $state<WitnessName>("Claude");
  let question = $state("");
  let pending = $state(false);
  let presented = $state<ClueId>();
  const other = $derived(line === "Claude" ? "Codex" : "Claude");
  const previous = $derived(interviews[other].at(-1));
  const answer = $derived(interviews[line].at(-1));
  const controller = new AbortController();
  onDestroy(() => controller.abort());

  function dial(name: WitnessName) {
    line = name;
    question = "";
    presented = undefined;
  }

  async function ask(
    text: string,
    context: Pick<InterviewRequest, "challenge" | "exhibit"> = {},
  ) {
    if (pending || !text.trim()) return;
    pending = true;
    const witness = line;
    const call: InterviewRequest = {
      witness,
      question: text.trim(),
      ...context,
      history: interviews[witness]
        .filter((turn) => turn.model)
        .map(({ question, reply }) => ({ question, reply })),
    };
    presented = context.exhibit ?? context.challenge?.citation;
    let turn: Exchange;
    try {
      const response = await fetch("/api/witness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(call),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Line unavailable");
      const { model, reply, citation } = await response.json();
      turn = { question: call.question, model, reply, citation };
    } catch {
      if (controller.signal.aborted) return;
      const citation = writtenRecord(call);
      turn = {
        question: call.question,
        citation,
        reply: clues[citation].finding,
      };
    } finally {
      pending = false;
    }
    interviews[witness] = [...interviews[witness], turn].slice(-historyLimit);
    question = "";
  }

  function challenge(turn: Exchange) {
    const { citation, reply } = turn;
    void ask("What do you dispute in " + clues[citation].title + "?", {
      challenge: { citation, reply },
    });
  }
</script>

<h2>The Parlor telephone</h2>
<div class="actions">
  {#each lines as name}
    <button
      disabled={pending}
      aria-pressed={line === name}
      onclick={() => dial(name)}
    >
      {name}
    </button>
  {/each}
</div>
<small>
  {line === "Claude"
    ? "Anthropic · September correction"
    : "OpenAI · Commit Chronicles"}
</small>
<p>
  {line === "Claude"
    ? "Ask me about the missing instruction or the bill."
    : "Show me the comparison. I’ll tell you what it can support."}
</p>
<form
  onsubmit={(event) => {
    event.preventDefault();
    void ask(question);
  }}
>
  <input
    aria-label="Question for witness"
    placeholder="Ask about a test or decision…"
    required
    maxlength={questionLimit}
    disabled={pending}
    bind:value={question}
  />
  <button disabled={pending}>Ask {line}</button>
</form>
<div class="actions">
  <button disabled={pending} onclick={() => ask("Was the test fair?")}>
    Was the test fair?
  </button>
  <button disabled={pending} onclick={() => ask("What about the model rule?")}>
    What about the model rule?
  </button>
  {#if previous}<button
      disabled={pending}
      onclick={() => {
        if (previous) challenge(previous);
      }}
    >
      Challenge {clues[previous.citation].title}
    </button>{/if}
</div>
{#if filed(game).length}
  <label>
    Present a filed exhibit
    <select
      disabled={pending}
      value={presented ?? ""}
      onchange={(event) =>
        ask("What does this exhibit establish?", {
          exhibit: event.currentTarget.value as ClueId,
        })}
    >
      <option value="" disabled>Choose an exhibit</option>
      {#each filed(game) as entry}<option value={entry.id}>
          {clues[entry.id].title}
        </option>{/each}
    </select>
  </label>
{/if}
<p class="disclosure">
  Questions and recent replies go to {line === "Claude"
    ? "Anthropic"
    : "OpenAI"} when connected. Challenge shares the selected statement with this
  line.
</p>
{#if pending}<p role="status">Calling {line}…</p>
{:else if answer}
  <div aria-live="polite">
    {#if presented}<p>
        On “{clues[presented].title}” — {clues[presented].limit}
      </p>{/if}
    <p>You asked “{answer.question}”</p>
    {#if answer.model}
      <small>{line} · Live · {answer.model}</small>
      <p>{answer.reply}</p>
      <small>Supporting record · File this as evidence</small>
    {:else}
      <small>{line} unavailable · Written testimony only</small>
    {/if}
  </div>
  <Finding id={answer.citation} {game} {place} />
{/if}

<style>
  .disclosure {
    font-size: 0.85rem;
    color: #d2c8b5;
  }
</style>
