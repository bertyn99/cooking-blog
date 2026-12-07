<script setup lang="ts">
const { slotId, format = "auto", class: className } = defineProps<{
  slotId: string;
  format?: "auto" | "fluid" | "rectangle";
  class?: string;
}>();

const { public: config } = useRuntimeConfig();
const { consented } = useAdConsent();

// Nuxt's runtime env layer coerces digit-only values to numbers, so a slot id
// like `1234567890` can arrive as a number here. Coerce to string to keep
// `data-ad-slot` byte-identical to the id configured in AdSense.
const resolvedSlotId = computed(() => {
  const raw = slotId;
  return raw ? String(raw) : "";
});

// Ads are not a supported Partytown library (DOM measurements + iframes), so
// the registry script loads on the main thread. The consent trigger keeps it
// completely idle — zero network requests — until the CMP grants consent.
// The push, the fill watch and the collapse of an unfilled slot all live in
// `useAdSlot` — no global CSS.
const { ins, status } = useAdSlot({
  client: String(config.adsenseClient),
  consented,
});
</script>

<template>
  <aside
    v-show="status !== 'collapsed'"
    class="ad-slot my-8 w-full print:hidden"
    :class="className"
  >
    <p
      class="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400"
    >
      Publicité
    </p>
    <!-- Fixed min-height reserves the space before the ad iframe lands (CLS). -->
    <ins
      ref="ins"
      class="adsbygoogle block w-full"
      style="display: block; min-height: 280px"
      :data-ad-client="String(config.adsenseClient)"
      :data-ad-slot="resolvedSlotId"
      :data-ad-format="format"
      data-full-width-responsive="true"
    />
  </aside>
</template>
