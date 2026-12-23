<template>
  <div class="">
    <Preloader/>
    <NuxtLayout>
      <Top/>
      <Header/>
      <div class="wrapper">
        <NuxtPage/>
      </div>
      <Footer/>
    </NuxtLayout>

    <Livechatwidget/>
  </div>
  <ClientOnly>
    <OtoBannerInit/>
  </ClientOnly>
  <Toast/>
</template>

<script setup lang="ts">
import Livechatwidget from "~/features/LiveChat/components/Livechatwidget.vue";

const {init: cartInit} = useCartStore();
const {init: cookieInit} = useCookieStore();

useBirthdayReminder();

// Значения по умолчанию: страница со своим useSeo их заменяет.
const route = useRoute();
useSeo(() => ({
  path: route.path === '/' ? '/' : route.path.replace(/\/+$/, ''),
  title: route.meta.title ? `${route.meta.title} – ${SITE_NAME}` : SITE_NAME,
  schema: {
    organization: {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      legalName: 'ООО «ЭГЕЙН»',
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
      email: 'info@again8.ru',
      sameAs: [
        'https://vk.com/again8ru',
        'https://www.instagram.com/again8.ru',
        'https://t.me/again8help_bot',
        'https://max.ru/id4707052811_1_bot',
      ],
    },
  },
}));

onMounted(() => {
  cartInit();
  cookieInit();
})
</script>