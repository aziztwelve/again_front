<template>
  <Breadcrumbs />

  <div class="faq-page page-padding">
    <HomeFaq heading="h1" />
  </div>
</template>

<script setup lang="ts">
definePageMeta( {
  title: 'FAQ',
} )

usePageSeo('/faq', 'Вопросы и ответы', 'Ответы на частые вопросы о менструальном белье AGAIN: как работает, как выбрать размер и впитываемость, как стирать.');
</script>

<style scoped lang="scss">
.faq-page {
  :deep(.faq) {
    border-radius: 0;
  }
}
</style>