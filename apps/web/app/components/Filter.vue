<script lang="ts" setup>
type FormattedCategory = { name: string; id: number };

const showMoreCategories = ref(false);
// Below lg the panel stacks above the cards, so the categories + apply button
// start collapsed; the search field stays visible. From lg the panel is always
// open, so the disclosure state is derived from the viewport.
//
// The media query is only read in onMounted: evaluating it in setup would make
// the client's hydration render differ from the SSR HTML, and the collapsible
// content would hydrate in a broken hidden state.
const filtersOpen = ref(false);
const isDesktop = ref(false);
onMounted(() => {
  const mql = matchMedia("(min-width: 1024px)");
  isDesktop.value = mql.matches;
  mql.addEventListener("change", (e) => (isDesktop.value = e.matches));
});
const panelOpen = computed(() => isDesktop.value || filtersOpen.value);

const { categories, selected, searchValue } = defineProps<{
  categories: FormattedCategory[];
  selected: string[];
  searchValue: string;
}>();

const emit = defineEmits<{
  "update:selected": [value: string[]];
  "update:searchValue": [value: string];
  filter: [];
}>();

const localSearch = ref(searchValue);

watch(
  () => searchValue,
  (value) => {
    if (value !== localSearch.value) {
      localSearch.value = value;
    }
  },
);

const emitSearchDebounced = useDebounceFn((value: string) => {
  emit("update:searchValue", value);
}, 300);

const onSearchUpdate = (value: string) => {
  localSearch.value = value;
  emitSearchDebounced(value);
};

const flushSearch = () => {
  emitSearchDebounced.cancel?.();
  emit("update:searchValue", localSearch.value);
};

const check = (optionName: string, value: boolean | "indeterminate") => {
  // UCheckbox (reka) can emit "indeterminate"; the filter list never does, but
  // the value has to be narrowed before it touches `selected`.
  const updatedValue =
    value === true
      ? [...selected, optionName]
      : selected.filter((name) => name !== optionName);
  emit("update:selected", updatedValue);
};

const onFilter = () => {
  flushSearch();
  emit("filter");
};
</script>

<template>
  <div class="block py-0 pr-4 m-0 leading-6 align-baseline border-0 pl-0 text-stone-500">
    <h3 class="font-serif text-2xl font-normal text-black align-baseline break-words border-0">
      Filtrer
    </h3>
    <p class="p-0 mx-0 mt-2 mb-8 align-baseline border-0">
      Recherchez par mot-clé ou cochez une ou plusieurs catégories.
    </p>

    <!-- Search — always visible, on mobile and desktop alike. -->
    <div class="mx-0 mt-0 mb-8 align-baseline border-0">
      <UInput
        :model-value="localSearch"
        name="q"
        icon="i-lucide-search"
        size="xl"
        color="neutral"
        variant="outline"
        placeholder="Que recherchez-vous ?"
        class="w-full"
        :ui="{
          base:
            'rounded-none bg-transparent text-black placeholder:text-neutral-400',
        }"
        @update:model-value="onSearchUpdate"
        @keydown.enter="onFilter"
      />
    </div>

    <UCollapsible
      class="filter-collapsible"
      :open="panelOpen"
      :unmount-on-hide="false"
      :ui="{ content: 'motion-reduce:animate-none' }"
      @update:open="filtersOpen = $event"
    >
      <template #default="{ open }">
        <UButton
          class="mb-4 w-full rounded-none border border-black/15 bg-white px-4 py-3.5 text-black shadow-none transition-colors duration-200 hover:border-black/40 hover:bg-neutral-50 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black lg:hidden"
          color="neutral"
          variant="outline"
          block
        >
          <span class="flex w-full items-center justify-between gap-3">
            <span class="flex min-w-0 items-center gap-2.5">
              <UIcon name="i-lucide-sliders-horizontal" class="size-4 shrink-0 text-neutral-500" />
              <span class="truncate font-sans text-[11px] font-semibold tracking-[0.14em] uppercase">
                Filtrer par catégories
              </span>
              <span
                v-if="selected.length"
                class="flex h-5 min-w-5 shrink-0 items-center justify-center bg-black px-1.5 font-sans text-[10px] font-bold tracking-normal text-white"
              >
                {{ selected.length }}
              </span>
            </span>
            <UIcon
              name="i-lucide-chevron-down"
              class="size-4 shrink-0 text-neutral-500 transition-transform duration-300 ease-out"
              :class="open || panelOpen ? 'rotate-180' : ''"
            />
          </span>
        </UButton>
      </template>

      <template #content>
        <div id="filter-options">
          <div class="mx-0 mt-0 mb-8 align-baseline border-0">
            <h5
              class="mx-0 mt-0 mb-4 hidden font-serif text-lg font-normal text-black align-baseline break-words border-0 lg:block"
            >
              Catégories
            </h5>
            <div id="showmore-1" style="max-width: 768px" class="max-w-screen-md align-baseline border-0">
              <div
                class="overflow-hidden align-baseline border-0"
                :class="showMoreCategories ? '' : 'max-h-[156px]'"
              >
                <div
                  v-for="category in categories"
                  :key="category?.id"
                  class="-mx-2 flex items-center align-baseline border-0 px-2 py-1 transition-colors hover:bg-neutral-100"
                >
                  <UCheckbox
                    :model-value="selected.includes(category?.name)"
                    :label="category?.name"
                    color="neutral"
                    size="md"
                    :ui="{
                      base: 'rounded-none',
                      label: 'cursor-pointer font-normal text-neutral-700',
                    }"
                    @update:model-value="check(category?.name, $event)"
                  />
                </div>
              </div>

              <UButton
                v-if="categories.length > 6"
                variant="link"
                color="neutral"
                class="p-0 m-1 text-xs font-semibold tracking-widest text-black uppercase underline-offset-4 hover:underline"
                :aria-expanded="showMoreCategories"
                aria-controls="showmore-1"
                :label="showMoreCategories ? 'Voir moins' : 'Voir plus'"
                @click="showMoreCategories = !showMoreCategories"
              />
            </div>
          </div>

          <div class="p-0 mx-0 mt-0 mb-8 align-baseline border-0">
            <UButton
              color="neutral"
              variant="solid"
              size="lg"
              block
              class="rounded-none font-sans text-xs font-semibold uppercase tracking-[1.8px] lg:w-auto lg:justify-center"
              @click="onFilter"
            >
              Filtrer les résultats
            </UButton>
          </div>
        </div>
      </template>
    </UCollapsible>
  </div>
</template>
