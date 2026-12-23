<template>
  <ClientOnly>
    <div class="product-gallery" v-if="images.length > 0">
      <!-- transition оборачивает и главный слайдер, и миниатюры -->
      <transition name="fade-slide" mode="out-in">
        <div :key="galleryKey" class="gallery-inner">
          <!-- главный слайдер -->
          <swiper-container
              ref="mainSwiperEl"
              thumbs-swiper=".my-thumbs"
              :spaceBetween="15"
              :autoHeight="true"
              :touchStartPreventDefault="false"
              :preventClicks="false"
              :preventClicksPropagation="false"
          >
            <swiper-slide v-for="(image, index) in images" :key="image.id ?? index">
              <a :href="getImage(image.path)" data-fancybox="gallery">
                <picture class="product-gallery__main-pic">
                  <img
                      :src="getImage(image.path)"
                      :srcset="getImageSrcset(image.path)"
                      :sizes="MAIN_SIZES"
                      class="product-gallery__main-img"
                      :alt="photoAlt(product.name, image, index, selectedColorName)"
                      :loading="index === 0 ? 'eager' : 'lazy'"
                  />
                </picture>
              </a>
            </swiper-slide>
          </swiper-container>

          <!-- миниатюры -->
          <div class="product-gallery__flex" v-if="images.length > 1">
            <div class="product-gallery__thumbs">
              <swiper-container
                  ref="thumbsSwiperEl"
                  class="my-thumbs"
                  :slidesPerView="4"
              >
                <swiper-slide v-for="(image, index) in images" :key="image.id ?? 't' + index">
                  <button
                      class="product-gallery__thumbs-item"
                      :class="{ '_active': activeItemIndex === index }"
                      @click="goTo(index)"
                      type="button"
                  >
                    <img
                        :src="getImage(image.path, 'md')"
                        class="product-gallery__thumbs-img"
                        :alt="photoAlt(product.name, image, index, selectedColorName)"
                    />
                  </button>
                </swiper-slide>
              </swiper-container>
            </div>
          </div>
        </div>
      </transition>
    </div>

    <!-- До запуска скриптов и для поисковых роботов: первое фото каждого цвета -->
    <template #fallback>
      <div class="product-gallery" v-if="images.length > 0">
        <picture class="product-gallery__main-pic">
          <img
              :src="getImage(images[0].path)"
              :srcset="getImageSrcset(images[0].path)"
              :sizes="MAIN_SIZES"
              class="product-gallery__main-img"
              :alt="photoAlt(product.name, images[0], 0, selectedColorName)"
              fetchpriority="high"
          >
        </picture>
        <div hidden>
          <img
              v-for="photo in otherColorPhotos"
              :key="photo.image.path"
              :src="getImage(photo.image.path)"
              :alt="photoAlt(product.name, photo.image, 0, photo.color)"
              loading="lazy"
          >
        </div>
      </div>
    </template>
  </ClientOnly>
</template>

<script setup lang="ts">
import {ref, computed, watch, nextTick, onMounted, onBeforeUnmount} from 'vue';
import type {Product} from '~/types/catalog';
import {Fancybox as NativeFancybox} from '@fancyapps/ui';
import '@fancyapps/ui/dist/fancybox/fancybox.css';
import {register} from 'swiper/element/bundle';

register();

const props = defineProps<{
  product: Product,
  selectedSize: any,
}>();

const activeItemIndex = ref(0);

const mainSwiperEl = ref<HTMLElement | null>(null);
const thumbsSwiperEl = ref<HTMLElement | null>(null);

const images = computed(() => {
  const sel = props.selectedSize;
  const productImages = Array.isArray(props.product?.images) ? props.product.images : [];

  // Изображения варианта всегда имеют приоритет: покупатель выбрал именно
  // этот цвет/размер и должен увидеть его, даже если у варианта одно фото.
  if (sel && Array.isArray(sel.images) && sel.images.length > 0) {
    return sel.images;
  }
  if (productImages.length > 0) {
    return productImages;
  }
  if (props.product?.main_image) {
    return [props.product.main_image];
  }
  return [];
});

const MAIN_SIZES = '(max-width: 991px) 100vw, 50vw';

const colorName = (id?: number | null) =>
    props.product?.colors?.find(color => Number(color.id) === Number(id))?.name ?? null;

const selectedColorName = computed(() => colorName(props.selectedSize?.color_id));

const otherColorPhotos = computed(() => (props.product?.colors ?? [])
    .filter(color => Number(color.id) !== Number(props.selectedSize?.color_id))
    .flatMap((color) => {
      const variant = props.product.available_variants
          ?.find(item => Number(item.color_id) === Number(color.id) && item.images?.length);
      return variant?.images?.[0] ? [{image: variant.images[0], color: color.name}] : [];
    }));

const galleryKey = computed(() => {
  return 'g-' + images.value.map((i: any) => i?.id ?? i?.path ?? '').join('-');
});

function goTo(index: number) {
  activeItemIndex.value = index;
  const mainEl: any = mainSwiperEl.value;
  if (mainEl?.swiper && typeof mainEl.swiper.slideTo === 'function') {
    mainEl.swiper.slideTo(index);
  } else {
    nextTick().then(() => {
      const m: any = mainSwiperEl.value;
      if (m?.swiper && typeof m.swiper.slideTo === 'function') {
        m.swiper.slideTo(index);
      }
    });
  }
}

watch(images, async () => {
  activeItemIndex.value = 0;

  await nextTick();

  try {
    NativeFancybox.bind('[data-fancybox]', {});
  } catch (e) {
    // ignore
  }

  const mainEl: any = mainSwiperEl.value;
  if (mainEl?.swiper && typeof mainEl.swiper.slideTo === 'function') {
    mainEl.swiper.slideTo(0);
  } else {
    setTimeout(() => {
      const m: any = mainSwiperEl.value;
      if (m?.swiper && typeof m.swiper.slideTo === 'function') {
        m.swiper.slideTo(0);
      }
    }, 50);
  }
}, {immediate: true});

onMounted(() => {
  NativeFancybox.bind('[data-fancybox]', {});
});

onBeforeUnmount(() => {
  try {
    NativeFancybox.destroy();
  } catch (e) {
    // ignore
  }
});
</script>

<style scoped lang="scss">
swiper-container,
swiper-container::part(container) {
  touch-action: pan-y;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 300ms cubic-bezier(.2,.9,.2,1), transform 320ms cubic-bezier(.2,.9,.2,1);
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.fade-slide-enter-to {
  opacity: 1;
  transform: translateX(0);
}

.fade-slide-leave-from {
  opacity: 1;
  transform: translateX(0);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

.product-gallery__main-img {
  transition: opacity 260ms ease, transform 260ms ease;
  will-change: opacity, transform;
}

</style>
