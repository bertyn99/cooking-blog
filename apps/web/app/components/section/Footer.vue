<script lang="ts" setup>
const { mode, adsConfigured, openConsentBanner } = useAdConsent();

// The local banner is the consent surface; in `google-cmp` mode Google's own
// message holds the settings entry, and with no ad client there is no choice
// to manage.
const showConsentSettings = computed(() => mode.value === "local" && adsConfigured.value);

const year = new Date().getFullYear();

const links = [
  { name: "Accueil", url: "/" },
  { name: "Blog", url: "/blog" },
  { name: "Recettes", url: "/recette" },
  { name: "Bases de la Cuisine", url: "/techniques-culinaires" },
  { name: "Guide des ustensiles", url: "/techniques-culinaires/guide-des-ustensiles" },
  { name: "À propos", url: "/a-propos" },
];

const socials = [
  { name: "Instagram", icon: "uil:instagram", url: "https://www.instagram.com/journalducuistot" },
  { name: "Flux RSS", icon: "ic:sharp-rss-feed", url: "/rss.xml" },
  { name: "Pinterest", icon: "ph:pinterest-logo-bold", url: "https://www.pinterest.com/journalducuistot/" },
];
</script>

<template>
  <footer class="print:hidden mt-12 border-t border-stone-200 px-4 pb-10 pt-8 md:px-8">
    <div
      class="mx-auto flex max-w-7xl flex-col items-center gap-7 text-center md:flex-row md:items-center md:justify-between md:gap-8 md:text-left"
    >
      <!-- Nav — DOM-first for crawlers; visually first on mobile, centered on desktop -->
      <nav aria-label="Pied de page" class="order-2 md:order-none">
        <ul
          class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-600"
        >
          <li v-for="link in links" :key="link.url">
            <NuxtLink
              :to="link.url"
              class="transition-colors duration-200 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
            >
              {{ link.name }}
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <!-- Social — icon-only, so every link carries its name -->
      <ul class="order-1 flex items-center gap-6 md:order-3 md:gap-5">
        <li v-for="social in socials" :key="social.name">
          <NuxtLink
            :to="social.url"
            :aria-label="social.name"
            class="block text-neutral-500 transition-colors duration-200 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
          >
            <Icon :name="social.icon" class="size-5" />
            <span class="sr-only">{{ social.name }}</span>
          </NuxtLink>
        </li>
      </ul>

      <!-- Legal: hairline-divided fine print, last on mobile, left on desktop -->
      <div
        class="order-3 flex flex-col items-center gap-2 border-t border-stone-200 pt-6 md:order-none md:items-start md:border-0 md:pt-0"
      >
        <p class="text-xs leading-5 text-stone-500">
          © {{ year }} <span class="font-medium text-stone-700">Journal du Cuistot</span> — Tous droits réservés.
        </p>
        <button
          v-if="showConsentSettings"
          type="button"
          class="text-xs text-neutral-500 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-black hover:decoration-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
          @click="openConsentBanner()"
        >
          Gérer les cookies
        </button>
      </div>
    </div>
  </footer>
</template>
