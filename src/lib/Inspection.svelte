<script lang="ts">
  import type { Remember } from "./caretaker";
  import { finds } from "./archive";
  import { hasExhibit, type ClueId } from "./clues";
  import { packetsIn, type RoomName } from "./mansion";
  import type { Case, Place } from "./case";
  import Archive from "./Archive.svelte";
  import Examine from "./Examine.svelte";
  import type { Interviews } from "./interviews";
  import Witness from "./Witness.svelte";
  let {
    room,
    focus,
    game,
    remember,
    place,
    interviews = $bindable(),
    record = $bindable(),
  }: {
    room: RoomName;
    focus: string;
    game: Case;
    remember: Remember;
    place: (id: ClueId, where: Place) => void;
    interviews: Interviews;
    record?: string;
  } = $props();
  const packet = $derived(packetsIn(room).find((item) => item.id === focus));
  const items = $derived(
    packet?.finds ?? finds.filter((item) => item.id === focus),
  );
  const featured = $derived(
    focus === "vestige" || focus === packetsIn(room)[0]?.id,
  );
</script>

{#if focus === "phone"}
  <Witness {remember} bind:interviews {game} {place} />
{:else if featured && hasExhibit(room)}
  <Examine {remember} {room} {game} {place} />
  <details>
    <summary>Browse the accompanying archive · {items.length}</summary><Archive
      {items}
      bind:record
    />
  </details>
{:else if items.length}
  <Archive {items} bind:record />
{/if}
