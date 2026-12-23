// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    ssr: true,

    // nitro: {
    //     prerender: {
    //         crawlLinks: true,
    //         routes: ['/sitemap.xml', '/'],
    //     }
    // },

    app: {
        head: {
            htmlAttrs: {lang: 'ru'},
            link: [
                {rel: 'icon', href: '/favicon.ico', sizes: '48x48'},
                {rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml'},
                {rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png', sizes: '180x180'},
                {rel: 'manifest', href: '/site.webmanifest'},
            ],
            meta: [
                {name: 'viewport', content: 'width=device-width, initial-scale=1'},
                {name: 'yandex-verification', content: 'a8189c5e7213294d'},
                {name: 'theme-color', content: '#ffffff'},
                {property: 'og:site_name', content: 'AGAIN'},
                {property: 'og:locale', content: 'ru_RU'},
            ]
        },
    },
    routeRules: {
        // Старые адреса и дубли – в server/utils/redirects.ts.
        // Кабинет рендерим только в браузере: сервер не знает, вошёл ли клиент, и отправлял
        // любую ссылку вида /profile/... на вход, а оттуда в «Контактные данные».
        '/profile/**': { ssr: false },
    },
    compatibilityDate: '2025-05-15',
    devtools: {enabled: true},
    vite: {
        css: {
            preprocessorOptions: {
                scss: {
                    additionalData: '@use "~/assets/css/variables/_media.scss" as *;'
                }
            }
        },
        ssr: {
            noExternal: ['@fancyapps/ui'],
        },
    },
    vue: {
        compilerOptions: {
            isCustomElement: (tag) => tag.startsWith('swiper-'),
        },
    },
    css: [
        '~/assets/css/style.scss',
        '~/assets/css/tailwind.css',
        '~/assets/css/typography.scss',
    ],
    runtimeConfig: {
        public: {
            DEV_URI: process.env.API_URL || 'http://localhost:3000',

            API_BASE_URL: process.env.API_BASE_URL,
            REVERB_KEY: process.env.REVERB_APP_KEY || '',
            REVERB_HOST: process.env.REVERB_HOST || 'localhost',
            REVERB_PORT: process.env.REVERB_PORT || '443',
            REVERB_SCHEME: process.env.REVERB_SCHEME || 'wss',

            YANDEX_MAPS_API_KEY: process.env.YANDEX_MAPS_API_KEY || '',
        }
    },
    build: {
        transpile: [
            '@vuepic/vue-datepicker'
        ]
    },
    modules: [
        '@pinia/nuxt',
        'pinia-plugin-persistedstate/nuxt',
        'nuxt-auth-utils',
        '@vueuse/nuxt',
        '@nuxtjs/tailwindcss'
    ],
})
