<template>
  <HomeHero/>
  <div class="container home-title">
    <h1 class="block__header-title">Менструальные трусы AGAIN и&nbsp;бельё для&nbsp;месячных</h1>
  </div>
  <HomeTechnology/>
  <HomeCatalog/>
  <HomeBanners/>
  <HomeRecommend/>
  <!--  <HomePayment />-->
  <HomeReviews/>
  <HomeVideos/>
  <HomeFaq/>
  <HomeNews/>
</template>

<script setup lang="ts">
usePageSeo('/', SITE_NAME, 'Менструальные трусы AGAIN на разные дни цикла. Доставка по России.');
</script>

<style scoped lang="scss">
.home-title {
  margin-top: 4rem;
  margin-bottom: 4rem;

  @media (max-width: $mobile) {
    margin-top: 2.4rem;
    margin-bottom: 2.4rem;
  }
}
</style>
