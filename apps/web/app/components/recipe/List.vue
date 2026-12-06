<script lang="ts" setup>
import type { Recipe } from "~/types/strapiMeta";

const { list, showDetails, full, feedEvery } = defineProps<{
  list: Recipe[];
  showDetails?: boolean;
  full?: boolean;
  /** Insert one in-feed unit after every N cards. 0/undefined = no ad. */
  feedEvery?: number;
}>();

// Trailing ads are skipped: an ad after the last card sits below the list with
// nothing to break up, which reads as a stray band before the pagination.
function showFeed(index: number) {
  if (!feedEvery || feedEvery < 1) return false;
  return (index + 1) % feedEvery === 0 && index + 1 < list.length;
}
</script>

<template>
  <div
    class="mx-auto max-w-6xl py-1"
    :class="[!full ? '' : 'px-2 sm:px-4 lg:px-6']"
  >
    <div
      role="list"
      class="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 px-4"
    >
      <template v-for="(recipe, index) in list" :key="recipe?.id || recipe?.title">
        <RecipeCard :recipe="recipe" :details="showDetails" />
        <AdsFeed
          v-if="showFeed(index)"
          placement="feedRecipes"
          dense
        />
      </template>
    </div>
  </div>
</template>
