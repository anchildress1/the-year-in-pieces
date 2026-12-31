<script lang="ts">
  import { spotifyShare, type Find } from "./archive";
  import Sources from "./Sources.svelte";
  let { items, record = $bindable() }: { items: Find[]; record?: string } =
    $props();
  let selected = $state<Find>();
  const find = $derived(selected ?? items[0]);
  let url = $state("");
  let invalid = $state(false);
  const player = $derived(spotifyShare(record ?? ""));
</script>

<h2>From the 2026 archive</h2>
{#if items.length > 1}
  <div class="actions">
    {#each items as item}
      <button
        aria-pressed={find.id === item.id}
        onclick={() => (selected = item)}
      >
        {item.title}
      </button>
    {/each}
  </div>
{/if}
<article class="paper">
  <small>{find.type} · {find.object}</small>
  <h3>{find.title}</h3>
  <p>{find.description}</p>
  <Sources id={find.id} />
</article>
{#if find.id === "record"}
  <form
    onsubmit={(event) => {
      event.preventDefault();
      const share = spotifyShare(url);
      invalid = !share;
      if (share) record = share.url;
    }}
  >
    <input
      aria-label="Spotify link"
      placeholder="https://open.spotify.com/…"
      type="url"
      required
      bind:value={url}
    />
    <button>Load record</button>
  </form>
  {#if invalid}<p role="alert">
      Use a public Spotify track, album or playlist link.
    </p>{/if}
  {#if player}
    <iframe
      title="Spotify player"
      src={player.embed}
      width="100%"
      height="152"
      allow="encrypted-media; fullscreen"
    ></iframe>
    <button onclick={() => (record = undefined)}>Remove record</button>
  {/if}
{/if}
