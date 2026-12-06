<script lang="ts" setup>
const props = defineProps<{
  totalPage: number
  currentPage: number
}>()

const route = useRoute()

function toPage(page: number) {
  return listPageLocation(route.path, route.query, page)
}
</script>

<template>
  <!-- UPagination drives the windowing, ellipsis, aria-current and routing
       (`to`). items-per-page=1 maps our page count onto its total model.
       Custom prev/next slots replace the default first+prev / next+last
       control pairs, which would not fit a 375px viewport. -->
  <UPagination
    v-if="props.totalPage > 1"
    :page="props.currentPage"
    :total="props.totalPage"
    :items-per-page="1"
    :sibling-count="1"
    :show-controls="false"
    :to="toPage"
    size="sm"
    color="neutral"
    variant="ghost"
    active-color="neutral"
    active-variant="solid"
    class="my-10 w-full justify-center"
    :ui="{
      item: 'rounded-none',
      prev: 'rounded-none',
      next: 'rounded-none',
      ellipsis: 'text-zinc-400',
    }"
  >
    <template #prev>
      <UButton
        icon="i-lucide-chevron-left"
        color="neutral"
        variant="outline"
        size="sm"
        class="rounded-none bg-white"
        :disabled="props.currentPage <= 1"
        :to="props.currentPage > 1 ? toPage(props.currentPage - 1) : undefined"
        :aria-label="`Page précédente (page ${props.currentPage - 1})`"
      />
    </template>
    <template #next>
      <UButton
        icon="i-lucide-chevron-right"
        color="neutral"
        variant="outline"
        size="sm"
        class="rounded-none bg-white"
        :disabled="props.currentPage >= props.totalPage"
        :to="props.currentPage < props.totalPage ? toPage(props.currentPage + 1) : undefined"
        :aria-label="`Page suivante (page ${props.currentPage + 1})`"
      />
    </template>
  </UPagination>
</template>
