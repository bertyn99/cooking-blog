<script lang="ts" setup>
const { mode, adsConfigured, openConsentBanner } = useAdConsent();

// The local banner is the consent surface; in `google-cmp` mode Google's own
// message holds the settings entry, and with no ad client there is no choice
// to manage.
const showConsentSettings = computed(
  () => mode.value === "local" && adsConfigured.value,
);

const links = [
  {
    id: 1,
    name: "Accueil",
    url: "/",
    current: true,
  },
  {
    id: 1,
    name: "Blog",
    url: "/blog",
    current: true,
  },
  {
    id: 2,
    name: "Recette",
    url: "/recette",
    current: true,
  },
  {
    id: 3,
    name: "Bases de la Cuisine",
    url: "/techniques-culinaires",
    current: true,
  },
  {
    id: 4,
    name: "Guide des ustensiles",
    url: "/techniques-culinaires/guide-des-ustensiles",
    current: false,
  },
  { id: 2, name: "A propos", url: "/a-propos", current: false },
];
</script>

<template>
  <footer
    class="py-2 px-1 md:px-4lg:px-8 m-0 w-full leading-6 align-top border-0 print:hidden border-solid border-stone-200 text-stone-500"
    style="outline: 0px; background-position: 0px center"
  >
    <div
      class="w-full max-w-7xl mx-auto flex flex-wrap justify-around items-center"
    >
      <div class="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
        <span>© {{ new Date().getFullYear() }} JournalDuCuistot, Tous droit reservée</span>
        <button
          v-if="showConsentSettings"
          type="button"
          class="text-xs text-neutral-600 underline underline-offset-2 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          @click="openConsentBanner()"
        >
          Gérer les cookies
        </button>
      </div>

      <ul
        class="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-center align-top border-0 text-zinc-700 font-semibold tracking-widest uppercase"
      >
        <li v-for="item in links" :key="item.id">
          <NuxtLink :to="item.url">
            {{ item.name }}
          </NuxtLink>
        </li>
      </ul>

      <ul class="flex w-2/3 md:w-auto justify-around">
        <li>
          <NuxtLink
            to="https://www.instagram.com/journalducuistot"
            class="text-neutral-600"
          >
            <Icon name="uil:instagram" />
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/rss.xml" target="_blank" class="text-neutral-600">
            <Icon name="ic:sharp-rss-feed" />
          </NuxtLink>
        </li>
        <li>
          <NuxtLink
            to="https://www.pinterest.com/journalducuistot/"
            class="text-neutral-600"
          >
            <Icon name="ph:pinterest-logo-bold" />
          </NuxtLink>
        </li>
      </ul>
    </div>
  </footer>
</template>
