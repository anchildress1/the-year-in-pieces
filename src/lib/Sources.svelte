<script lang="ts">
  import { sources } from "./threads";
  let { id }: { id: string } = $props();
</script>

<div class="links">
  {#each sources(id) as source}
    {#if source.link}<a href={source.link} target="_blank" rel="noreferrer">
        {source.type === "DEV post" ? "Read on DEV" : source.title} ↗
      </a>{/if}
  {/each}
</div>
