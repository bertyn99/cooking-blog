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

// Fluid in-feed units are hard-rejected below 250px of layout width. The cell
// stays a single grid column by default; when the measured cell is narrower
// than 250px (4-column recipe grid on desktop), `widened` flips and the slot
// spans 2 columns so its own minimum is honored. The composable guards the
// push and retries on resize either way.
const { ins, status, widened } = useAdSlot({
  client: String(config.adsenseClient),
  consented,
  minWidth: isInFeed.value ? 250 : 0,
  widen: dense,
});
</script>

<template>
  <aside
    v-if="enabled"
    v-show="status !== 'collapsed'"
    class="ad-slot print:hidden"
    :class="[
      dense
        ? [widened ? 'sm:col-span-2' : 'col-span-1', 'flex flex-col']
        : 'w-full',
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
      class="adsbygoogle block w-full"
      :style="dense ? 'display: block; min-height: 250px' : 'display: block'"
      :data-ad-client="String(config.adsenseClient)"
      :data-ad-slot="slotId"
      :data-ad-format="isInFeed ? 'fluid' : 'auto'"
      :data-ad-layout-key="isInFeed ? layoutKey : undefined"
      :data-full-width-responsive="isInFeed ? undefined : 'true'"
    />
  </aside>
</template>
