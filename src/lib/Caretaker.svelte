<script lang="ts">
  import { onDestroy } from "svelte";
  import {
    CHAT_LENGTH,
    QUESTION_LENGTH,
    caretakerCue,
    type CaretakerContext,
    type CaretakerTurn,
  } from "./caretaker";
  import { readJsonObject } from "./validation";

  let {
    visit,
    history = $bindable(),
  }: { visit: CaretakerContext; history: CaretakerTurn[] } = $props();
  let question = $state("");
  let pending = $state(false);
  let message = $state("");
  let mounted = true;
  onDestroy(() => {
    mounted = false;
  });

  const suggestion = $derived(
    visit.game.entries.length
      ? "What’s the weakest part of my case?"
      : "Where should I look first?",
  );

  async function ask(text: string) {
    const prompt = text.trim();
    if (!prompt || pending) return;
    const conversation = history;
    pending = true;
    message = "";
    question = prompt;

    try {
      const response = await fetch("/api/caretaker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...visit, question: prompt, history }),
      });
      const result = await readJsonObject(response);
      if (
        !response.ok ||
        typeof result?.reply !== "string" ||
        !result.reply.trim()
      ) {
        if (mounted) {
          message =
            typeof result?.error === "string" && result.error.trim()
              ? result.error
              : "The Caretaker couldn’t answer just now. Try again.";
        }
        return;
      }

      // A restart or a newer reply replaces the conversation while this request is in flight.
      if (history !== conversation) return;
      history = [
        ...history,
        { role: "user" as const, text: prompt },
        { role: "model" as const, text: result.reply.trim() },
      ].slice(-CHAT_LENGTH);
      if (mounted) question = "";
    } catch {
      if (mounted) {
        message = "The Caretaker couldn’t answer just now. Try again.";
      }
    } finally {
      if (mounted) pending = false;
    }
  }
</script>

<section>
  <h2>The Caretaker</h2>
  <p>{caretakerCue(visit)}</p>
  <div id="caretaker-chat">
    <div class="conversation" role="log" aria-label="Caretaker conversation">
      {#each history as turn, index (index)}
        <p class={{ "user-turn": turn.role === "user" }}>
          <strong>{turn.role === "user" ? "You" : "Caretaker"}</strong>
          {turn.text}
        </p>
      {/each}
    </div>
    <button
      class="caretaker-suggestion"
      type="button"
      disabled={pending}
      onclick={() => ask(suggestion)}
    >
      {suggestion}
    </button>
    <form
      class="stack"
      onsubmit={(event) => {
        event.preventDefault();
        void ask(question);
      }}
    >
      <label for="caretaker-question">Ask about the house or your case</label>
      <div>
        <input
          id="caretaker-question"
          bind:value={question}
          maxlength={QUESTION_LENGTH}
          required
        />
        <button type="submit" disabled={pending}>Ask</button>
      </div>
    </form>
    {#if pending}<p class="caretaker-status" role="status">
        The Caretaker is thinking…
      </p>{/if}
    {#if message}<p class="caretaker-status" role="alert">{message}</p>{/if}
    <p class="model-credit">
      Ask sends your question, recent conversation and case to Gemini when
      configured.
    </p>
  </div>
</section>
