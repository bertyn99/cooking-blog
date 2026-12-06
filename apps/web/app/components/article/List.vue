<script lang="ts" setup>
import type { Article } from "~/types/strapiMeta";

const { articles, feedEvery } = defineProps<{
  articles: Article[];
  /** Insert one in-feed unit after every N posts. 0/undefined = no ad. */
  feedEvery?: number;
}>();

// Trailing ads are skipped: an ad after the last post sits below the list with
// nothing to break up, which reads as a stray band before the pagination.
function showFeed(index: number) {
  if (!feedEvery || feedEvery < 1) return false;
  return (index + 1) % feedEvery === 0 && index + 1 < articles.length;
}
</script>

<template>
  <div class="space-y-20 lg:space-y-20 px-2">
    <template v-for="(article, index) in articles" :key="article.id">
      <ArticleCard :post="article" />
      <AdsFeed
        v-if="showFeed(index)"
        placement="feedArticles"
      />
    </template>
  </div>
</template>
