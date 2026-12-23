<template>
  <Breadcrumbs/>
  <section class="section news news-page">
    <div class="news__container container">
      <div class="news__header block__header @@title_class">
        <h1 class="block__header-title">Полезное о&nbsp;менструации и&nbsp;женской гигиене</h1>
      </div>
      <NewsGrid :list="list"/>
    </div>
  </section>
</template>

<script setup lang="ts">
definePageMeta({
  title: 'Полезное',
});

usePageSeo('/articles', 'Полезное', 'Статьи AGAIN о менструации, менструальном белье, уходе за ним и женском здоровье.');

const list = blogQuery().getList();
</script>

<style scoped lang="scss">
.news-page {
  padding: 0 0 7.9rem;
}

</style>