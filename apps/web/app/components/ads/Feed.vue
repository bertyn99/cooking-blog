<script setup lang="ts">
const {
  placement,
  /** Grid cell (recipe cards) vs stacked row (article list). */
  dense = false,
  class: className,
} = defineProps<{
  placement: "feedRecipes" | "feedArticles";
  /** Grid cell (recipe cards) vs stacked row (article list). */
  dense?: boolean;
  class?: string;
}>();

const { public: config } = useRuntimeConfig();
const { consented } = useAdConsent();

const slotId = computed(() => {
  const raw = config.adsenseSlots?.[placement];
  return raw ? String(raw) : "";
});
const layoutKey = computed(() => {
  const raw = config.adsenseLayoutKeys?.[placement];
  return raw ? String(raw) : "";
});
// In-feed units are `fluid` and require the layout key AdSense generates with
// the unit. A plain responsive Display unit has no layout key, so fall back to
// `auto` instead of rendering nothing — one ad unit then serves the slot either
// way instead of silently disappearing when the key is missing.
const isInFeed = computed(() => Boolean(layoutKey.value));
const enabled = computed(
  () =>
    Boolean(config.adsenseClient)
    && Boolean(slotId.value)
    && consented.value,
);

// Fluid in-feed units need ≥250px. The auto-fill recipe grid guarantees every
// column ≥250px, so the slot always fits ONE cell — it never spans 2 columns.
// If a cell still measures under 250px (edge layouts), the unit is not pushed
// and collapses in production instead of widening.
const { ins, status } = useAdSlot({
  client: String(config.adsenseClient),
  consented,
  minWidth: isInFeed.value ? 250 : 0,
  widen: false,
});
</script>

<template>
  <aside
    v-if="enabled"
    v-show="status !== 'collapsed'"
    class="ad-slot print:hidden"
    :class="[
      dense
        ? [
            // Exactly one card cell: the auto-fill grid guarantees every
            // column ≥250px, so the fluid unit fits without spanning more.
            'col-span-1 w-full',
            // self-start: don't stretch to the row height. overflow-hidden
            // clips anything that would paint past the card-sized box.
            'flex flex-col items-center self-start overflow-hidden',
            'min-h-[280px] sm:max-h-[360px]',
          ]
        : 'w-full overflow-hidden',
      className,
    ]"
  >
    <p
      class="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400"
    >
      Publicité
    </p>
    <!-- Fixed min-height reserves the space before the creative iframe lands
         (CLS) and — deliberately — makes the fluid creative fill it, so the
         recipe in-feed unit takes the same vertical card shape as the recipe
         cards around it. The blog list unit is horizontal on purpose: it is
         a DIFFERENT AdSense slot (feedArticles vs feedRecipes, own layout
         key) rendered full-width. The composable collapses the whole aside
         when the slot ends unfilled. -->
    <ins
      ref="ins"
      class="adsbygoogle block w-full overflow-hidden"
      :class="dense ? 'sm:max-h-[330px]' : ''"
      :style="dense ? 'display: block; min-height: 250px' : 'display: block'"
      :data-ad-client="String(config.adsenseClient)"
      :data-ad-slot="slotId"
      :data-ad-format="isInFeed ? 'fluid' : 'auto'"
      :data-ad-layout-key="isInFeed ? layoutKey : undefined"
      :data-full-width-responsive="isInFeed ? undefined : 'true'"
    />
  </aside>
</template>
