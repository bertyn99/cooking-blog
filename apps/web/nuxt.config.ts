// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'node:url'
import listRedirects from './app/utils/redirect.ts'
import { resolveSiteIdentity, toSchemaOrgIdentity, SITE_AUTHOR_NAME } from './shared/site-identity.ts'

const webRoot = fileURLToPath(new URL('.', import.meta.url))


/** KV asset bundling only when explicitly opted in (see infra/workers.ts). */
const skewProtectionBundleAssets = process.env.SKEW_BUNDLE_ASSETS === '1'

const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const siteOrigin = siteUrl.replace(/\/$/, '')
const siteName = process.env.NUXT_SITE_NAME || 'Journal du cuistot'
const siteDescription =
  process.env.NUXT_SITE_DESCRIPTION ||
  "Bienvenue sur le journal du cuistot, un blog de recettes de cuisine d'un globe-trotter"
const siteIdentity = resolveSiteIdentity({ siteOrigin, siteName })
const siteEnv =
  process.env.NUXT_SITE_ENV ||
  (process.env.NODE_ENV === 'production' ? 'production' : 'development')

// Google AdSense — stays OFF until a Google-certified CMP serves consent to
// EEA/UK visitors (Google requirement since 2024-01). Set
// NUXT_PUBLIC_ADSENSE_CLIENT (e.g. ca-pub-1234567890123456) plus the
// per-placement ad unit ids ONLY after the CMP is live. `NUXT_PUBLIC_*` names
// are deliberate: Nuxt maps them onto `runtimeConfig.public.*` at runtime, so
// ads can be switched on in the deploy environment without a rebuild.
//
// Env names mirror the config path exactly (`applyEnv` joins the object keys
// with `_`), hence `..._ADSENSE_SLOTS_ARTICLE` for `adsenseSlots.article`. A
// singular `..._SLOT_ARTICLE` looks right but is silently ignored at runtime.
//
// The script itself is loaded by @nuxt/scripts (`useScriptGoogleAdsense`)
// behind a consent trigger — never by Partytown, which does not support
// AdSense (DOM measurements + iframes).
const adsenseClient = process.env.NUXT_PUBLIC_ADSENSE_CLIENT || ''
const adsenseSlots = {
  // Display units. Empty id = placement renders nothing.
  article: process.env.NUXT_PUBLIC_ADSENSE_SLOTS_ARTICLE || '',
  recipe: process.env.NUXT_PUBLIC_ADSENSE_SLOTS_RECIPE || '',
  page: process.env.NUXT_PUBLIC_ADSENSE_SLOTS_PAGE || '',
  // In-feed units (need matching adsenseLayoutKeys).
  feedRecipes: process.env.NUXT_PUBLIC_ADSENSE_SLOTS_FEED_RECIPES || '',
  feedArticles: process.env.NUXT_PUBLIC_ADSENSE_SLOTS_FEED_ARTICLES || '',
}
const adsenseLayoutKeys = {
  feedRecipes: process.env.NUXT_PUBLIC_ADSENSE_LAYOUT_KEYS_FEED_RECIPES || '',
  feedArticles: process.env.NUXT_PUBLIC_ADSENSE_LAYOUT_KEYS_FEED_ARTICLES || '',
}

// Who owns the consent prompt.
// - `local` (default): the first-party banner gates the tag. Nothing loads
//   before a decision. NOT a Google-certified CMP, so EEA/UK traffic still
//   needs a certified CMP to serve ads.
// - `google-cmp`: AdSense's certified consent message (enabled in the AdSense
//   UI) renders the prompt; the tag must load immediately for it to appear, so
//   the local banner stays hidden.
const adsConsentMode =
  process.env.NUXT_PUBLIC_ADS_CONSENT_MODE === 'google-cmp' ? 'google-cmp' : 'local'

function isLocalSiteUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url)
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.local')
  }
  catch {
    return true
  }
}

function resolveSiteIndexable(): boolean {
  if (process.env.NUXT_SITE_INDEXABLE === 'true') {
    return true
  }
  if (process.env.NUXT_SITE_INDEXABLE === 'false') {
    return false
  }
  // Never mark localhost (or missing URL) as indexable — that ships noindex + bad canonicals.
  if (isLocalSiteUrl(siteUrl)) {
    return false
  }
  return siteEnv === 'production'
}

if (process.env.NODE_ENV === 'production' && isLocalSiteUrl(siteUrl)) {
  console.warn(
    '[seo] NUXT_PUBLIC_SITE_URL is localhost during a production build. Canonicals, sitemaps, and robots will be wrong until PROD_WEB_HOST / NUXT_PUBLIC_SITE_URL is set.',
  )
}

export default defineNuxtConfig({
  compatibilityDate: '2026-07-20',

  future: {
    compatibilityVersion: 5,
  },

  app: {
    head: {
      titleTemplate: '%s — %siteName',
      htmlAttrs: {
        lang: 'fr', // Set the default language here
      },
      link: [{ rel: 'icon', type: 'image/webp', href: '/img/logo.webp' }],
      meta: [
        // Awin site verification (promotional space journalducuistot.fr)
        { name: 'verification', content: '85dfe86d9b87dc4eaa5cb708d64b35fb' },
      ],
    },
  },

  modules: [
    '@journalducuistot/shared',
    '@nuxt/ui',
    '@nuxtjs/seo',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@nuxtjs/partytown',
    '@nuxt/scripts',
    '@nuxt/image',
    '@vueuse/nuxt',
    /*    [
       "@nuxtjs/google-fonts",
       {
         families: {
           Merriweather: true,
           "Merriweather+Sans": true,
           Catamaran: true,
           download: true,
           inject: true,
         },
       }
       ], */
    'nuxt-umami',
  ],

  fonts: {
    families: [
      // provider 'google' = @nuxt/fonts resolution; global: true is required for
      // families referenced by OG image templates (v7 resolves via @nuxt/fonts).
      // @see nuxtseo.com/docs/og-image/migration-guide/v7
      { name: 'Catamaran', provider: 'google', global: true },
      { name: 'Merriweather', provider: 'google', global: true },
    ],
  },

  partytown: {
    debug: siteEnv === 'development',
  },

  css: ['~/assets/css/index.css'],

  ui: {
    colorMode: false,
    fonts: false,
  },

  jdcContent: {
    surfaces: ['client'],
  },

  routeRules: {
    '/': { isr: 60 * 15 },
    '/blog/**': { isr: 60 * 25 },
    '/recette/**': { isr: 60 * 25 },
    '/glossaire': { isr: 60 * 25 },
    '/glossaire/**': { isr: 60 * 25 },
    '/images/**': {
      isr: 60 * 60 * 24 * 30,
      headers: {
        'Cache-Control': 'public, max-age=31536000, stale-while-revalidate=604800',
      },
    },
    '/sitemap.xml': { isr: 60 * 60 * 24 },
    '/rss.xml': { isr: 60 * 60 * 24 * 3 },
    '/preview': { robots: false },
    '/preview/**': { robots: false },
    // Nitro skew-protection endpoint — internal only, but Googlebot crawled it
    // into the GSC 404 report. Disallow keeps it out of robots + index.
    '/__skew': { robots: false },
    '/__skew/**': { robots: false },
    ...listRedirects,

    '/*/**': {
      ogImage: {
        component: 'Cooking',
        props: {
          title: 'Journal du cuistot',
        },
      },
    },
  },

  nitro: {
    experimental: {
      tasks: true,
    },
    ...(process.env.REDIS_URL
      ? {
          storage: {
            cache: { driver: 'redis', url: process.env.REDIS_URL },
          },
        }
      : {}),
  },

  components: [
    {
      path: '~/components/blocks',
      prefix: 'Block',
      pathPrefix: true,
      global: false,
    },
    {
      path: '~/components',
      ignore: ['prose/**', 'blocks/**'],
    },
    {
      global: true,
      path: '~/components/prose',
    },
  ],

  site: {
    url: siteUrl,
    name: siteName,
    description: siteDescription,
    defaultLocale: 'fr',
    trailingSlash: false,
    env: siteEnv,
    indexable: resolveSiteIndexable(),
  },

  schemaOrg: {
    identity: toSchemaOrgIdentity(siteIdentity, siteDescription),
  },

  seo: {
    redirectToCanonicalSiteUrl: siteEnv === 'production',
    meta: {
      // description + ogType are set by nuxt-seo-utils v9 from site config.
      author: SITE_AUTHOR_NAME,
      ogLocale: 'fr_FR',
      twitterCard: 'summary_large_image',
    },
  },

  aiReady: {
    database: {
      type: 'd1',
      bindingName: 'AI_READY_DB',
    },
    // botNegotiation is a top-level aiReady option (offers Markdown to AI bots
    // even when their Accept header prefers HTML; requires cache variance).
    botNegotiation: true,
    contentSignal: {
      aiTrain: true,
      search: true,
      aiInput: true,
    },
    llmsTxt: {
      sections: [
        {
          title: 'Contenu',
          links: [
            {
              title: 'Blog',
              href: '/blog',
              description: 'Articles et actualités cuisine',
            },
            {
              title: 'Recettes',
              href: '/recette',
              description: 'Catalogue des recettes',
            },
          ],
        },
        {
          title: 'Flux et index',
          links: [
            {
              title: 'RSS',
              href: '/rss.xml',
              description: 'Flux RSS du site',
            },
            {
              title: 'Index IA',
              href: '/api/sitemap-ia',
              description: 'Routes groupées pour agents',
            },
            {
              title: 'Plan du site',
              href: '/sitemap.xml',
              description: 'Index XML des sitemaps',
            },
          ],
        },
      ],
      notes: 'Journal du cuistot — recettes et articles de cuisine en français (fr-FR).',
    },
  },

  // OG Image v7 resolves fonts through @nuxt/fonts (pinned in `fonts` above) —
  // the default system-font stack (Segoe UI…) can't resolve.
  // @see nuxtseo.com/docs/og-image/migration-guide/v7

  skewProtection: {
    updateStrategy: 'polling',
    bundleAssets: skewProtectionBundleAssets,
    // No build-time storage override: the module defaults to fs at
    // node_modules/.cache/nuxt-seo/skew-protection (cached in CI via
    // actions/cache). 'cloudflare-kv-binding' with a namespaceId falls back
    // to the wrangler CLI driver, which is not installed — wrangler-free by
    // design under Alchemy (infra/workers.ts).
  },

  experimental: {
    checkOutdatedBuildInterval: 5 * 60 * 1000,
  },

  image: {
    providers: {
      localImageSharp: {
        provider: '~/providers/localImageSharp',
        options: {
          baseURL: `/images/`,
        },
      },
    },
  },

  umami: {
    id: process.env.NUXT_UMAMI_ID,
    host: process.env.NUXT_UMAMI_HOST,
    autoTrack: true,
    ignoreLocalhost: true,
    enabled: true,
    // Core Web Vitals (LCP, FCP, CLS, INP, TTFB) — requires Umami v3.1.0+
    performance: true,
  },

  runtimeConfig: {
    site: {
      name: siteName,
      description: siteDescription,
      url: siteUrl,
      identity: siteIdentity,
    },
    cmsPreviewToken: process.env.CMS_PREVIEW_TOKEN || (process.env.NODE_ENV === 'production' ? '' : 'local-preview'),
    public: {
      language: 'fr-FR', // prefer more explicit language codes like `en-AU` over `en`
      cmsBaseUrl: process.env.NUXT_PUBLIC_CMS_BASE_URL || 'http://localhost:3001',
      apiBase: process.env.NUXT_PUBLIC_CMS_BASE_URL || 'http://localhost:3001',
      // Read by the AdSlot components; empty = ads disabled site-wide.
      adsenseClient,
      adsenseSlots,
      adsenseLayoutKeys,
      adsConsentMode,
    },
  },

  sitemap: {
    exclude: ['/preview', '/preview/**', '/api/**', '/images/**'],
    sitemaps: {
      pages: {
        // CMS handler owns URL list — avoid duplicate `/` from app route discovery.
        // NO include/exclude here: `_sitemap` tags alone decide membership, and an
        // exclude on '/recette/**' silently DROPPED every CMS page rooted at
        // `recette` (hub aperitif, boissons, desserts, pâtes…) from BOTH sitemaps —
        // the recipes sitemap never re-routes URLs tagged `_sitemap: 'pages'`.
        includeAppSources: false,
        sitemapName: 'sitemap-pages.xml',
        sources: ['/api/__sitemap__/urls'],
        defaults: {
          changefreq: 'daily' as const,
          priority: 0.8,
        },
      },
      blog: {
        includeAppSources: false,
        include: ['/blog', '/blog/**'],
        sitemapName: 'sitemap-blog.xml',
        sources: ['/api/__sitemap__/urls'],
        defaults: {
          changefreq: 'daily' as const,
          priority: 0.8,
        },
      },
      recipes: {
        includeAppSources: false,
        include: ['/recette', '/recette/**'],
        sitemapName: 'sitemap-recipes.xml',
        sources: ['/api/__sitemap__/urls'],
        defaults: {
          changefreq: 'daily' as const,
          priority: 0.8,
        },
      },
    },
  },

  devServer: {
    // Explicit host: @nuxt/schema 4.6.x resolves `devServer.host` to a bare
    // object here, which crashes @nuxt/cli 4.0.1 in #syncAllowedHosts
    // (`options.hostname.toLowerCase is not a function`). Drop this once the
    // schema resolver is fixed upstream.
    host: 'localhost',
    // https: {
    //   key: 'localhost-key.pem',
    //   cert: 'localhost.pem',
    // },
  },

  devtools: {
    enabled: siteEnv === 'development',
  },
})
