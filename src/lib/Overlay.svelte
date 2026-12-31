<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { charge } from "./clues";
  let {
    title,
    close,
    children,
  }: { title: string; close: () => void; children: Snippet } = $props();
  let dialog: HTMLDialogElement;
  onMount(() => dialog.showModal());
</script>

<dialog
  bind:this={dialog}
  aria-label={title}
  oncancel={(event) => {
    event.preventDefault();
    close();
  }}
>
  <header>
    <div>
      <small>{title}</small>
      <p>{charge}</p>
    </div>
    <button aria-label="Close" onclick={close}>×</button>
  </header>
  {@render children()}
</dialog>

<style>
  dialog {
    width: min(880px, 95vw);
    max-height: 93dvh;
    color: inherit;
    padding: clamp(16px, 4vw, 38px);
    background:
      linear-gradient(120deg, #192422f7, #111717fa),
      url("/workshop-leather.jpg") center/cover;
    border: 1px solid #bb9259;
    outline: 1px solid #846136;
    outline-offset: -7px;
    box-shadow: 0 20px 90px #000b;
    overscroll-behavior: contain;
  }
  dialog::backdrop {
    background: #040605a6;
    backdrop-filter: blur(4px);
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1em;
    border-bottom: 1px solid #d6aa695e;
    margin-bottom: 1.3em;
  }
  header p {
    font:
      1.05rem/1.35 Georgia,
      serif;
    margin: 0.5rem 0 1rem;
  }
  header button {
    font-size: 1.6rem;
    padding: 0.12em 0.48em;
  }
</style>
