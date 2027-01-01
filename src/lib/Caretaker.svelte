<script lang="ts">
  import {
    CHAT_LENGTH,
    QUESTION_LENGTH,
    caretakerCue,
    type CaretakerContext,
    type CaretakerAction,
    type CaretakerChat,
  } from "./caretaker";
  import { readJsonObject } from "./validation";

  let {
    visit,
    chat = $bindable(),
    saves,
  }: {
    visit: CaretakerContext & { actions: CaretakerAction[] };
    chat: CaretakerChat;
    saves: boolean;
  } = $props();
  let question = $state("");
  const suggestion = $derived(
    visit.game.entries.length
      ? "What’s the weakest part of my case?"
      : "Where should I look first?",
  );

  async function ask(text: string) {
    const prompt = text.trim();
    if (!prompt || chat.pending) return;
    // Closing the panel keeps this chat. A restart creates a different one.
    const conversation = chat;
    const history = conversation.history;
    conversation.pending = true;
    conversation.message = "";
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
        conversation.message =
          typeof result?.error === "string" && result.error.trim()
            ? result.error
            : "The Caretaker couldn’t answer just now. Try again.";
        return;
      }

      conversation.history = [
        ...history,
        { role: "user" as const, text: prompt },
        { role: "model" as const, text: result.reply.trim() },
      ].slice(-CHAT_LENGTH);
      question = "";
    } catch {
      conversation.message =
        "The Caretaker couldn’t answer just now. Try again.";
    } finally {
      conversation.pending = false;
    }
  }
</script>

<section>
  <h2>The Caretaker</h2>
  <p>{caretakerCue(visit)}</p>
  <div id="caretaker-chat">
    <div class="conversation" role="log" aria-label="Caretaker conversation">
      {#each chat.history as turn, index (index)}
        <p class={{ "user-turn": turn.role === "user" }}>
          <strong>{turn.role === "user" ? "You" : "Caretaker"}</strong>
          {turn.text}
        </p>
      {/each}
    </div>
    <button
      class="caretaker-suggestion"
      type="button"
      disabled={chat.pending}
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
        <button type="submit" disabled={chat.pending}>Ask</button>
      </div>
    </form>
    {#if chat.pending}<p class="caretaker-status" role="status">
        The Caretaker is thinking…
      </p>{/if}
    {#if chat.message}<p class="caretaker-status" role="alert">
        {chat.message}
      </p>{/if}
    <p class="model-credit">
      {saves
        ? "Your browser saves the last three exchanges and ten actions with your case."
        : "Your recent exchanges and actions stay only in this tab between questions."}
      When connected, Ask sends Gemini your question, case, last three exchanges and
      ten recent actions.
    </p>
  </div>
</section>
