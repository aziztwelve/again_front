  <template>
    <Breadcrumbs :parents="[{name: 'Каталог', to: '/catalog'}]" :title="product?.name"/>
    <div class="product" v-if="product">
      <div
          class="product__added"
          :class="{ 'product__added--active': isAddedMessageActive }"
      >
        Товар добавлен в корзину
      </div>


      <div class="product__container container">
        <div class="product__top">
          <ProductGallery
              class="product__gallery"
              :product="product"
              :selected-color="selectedColor"
              :selected-size="selectedSize"
          />

          <div class="product__main">
            <ProductHeader
                :sku="product.code"
                :rating="product.avg_rating"
            />
            <h1 class="product__title">{{ product.name }}</h1>
            <div v-if="isComingSoonView" class="product__stock-status">Нет в наличии</div>


            <ProductPrice
                v-if="getCurrentPrice()"
                :price="getCurrentPrice()"
                :old-price="getCurrentOldPrice()"
            />

            <div class="product__drops" v-if="product.absorbency_level > 0">
              <div class="product__drops-title">Кол-во каплей:</div>
              <div class="product__drops-list">

                <svg width="35" height="53" viewBox="0 0 35 53" fill="none" xmlns="http://www.w3.org/2000/svg"
                     v-for="() in product.absorbency_level" aria-hidden="true">
                  <path
                      d="M17.5 2.44238C17.9642 3.22192 18.5965 4.2922 19.3438 5.5791C20.9647 8.37082 23.1253 12.1781 25.2842 16.2441C27.4447 20.3133 29.5956 24.6268 31.2041 28.4336C32.0084 30.3371 32.6709 32.0998 33.1309 33.6328C33.5953 35.181 33.8339 36.4317 33.834 37.333C33.834 45.0358 26.6503 51.5 17.5 51.5C8.3499 51.4998 1.16699 45.0357 1.16699 37.333C1.16705 36.4317 1.40466 35.181 1.86914 33.6328C2.3291 32.0997 2.99251 30.3372 3.79688 28.4336C5.40542 24.6268 7.55625 20.3133 9.7168 16.2441C11.8757 12.1782 14.0363 8.37079 15.6572 5.5791C16.4043 4.29242 17.0359 3.22186 17.5 2.44238Z"
                      stroke="#CB0B13" stroke-width="2" fill="#CB0B13"/>
                </svg>

                <svg width="35" height="53" viewBox="0 0 35 53" fill="none" xmlns="http://www.w3.org/2000/svg"
                     v-for="() in (6 - product.absorbency_level)" aria-hidden="true"
                >
                  <path
                      d="M17.5 2.44238C17.9642 3.22192 18.5965 4.2922 19.3438 5.5791C20.9647 8.37082 23.1253 12.1781 25.2842 16.2441C27.4447 20.3133 29.5956 24.6268 31.2041 28.4336C32.0084 30.3371 32.6709 32.0998 33.1309 33.6328C33.5953 35.181 33.8339 36.4317 33.834 37.333C33.834 45.0358 26.6503 51.5 17.5 51.5C8.3499 51.4998 1.16699 45.0357 1.16699 37.333C1.16705 36.4317 1.40466 35.181 1.86914 33.6328C2.3291 32.0997 2.99251 30.3372 3.79688 28.4336C5.40542 24.6268 7.55625 20.3133 9.7168 16.2441C11.8757 12.1782 14.0363 8.37079 15.6572 5.5791C16.4043 4.29242 17.0359 3.22186 17.5 2.44238Z"
                      stroke="#CB0B13" stroke-width="2"/>
                </svg>

                <span class="product__drops-text">{{ product.absorbency_level }} из 6</span>
              </div>
            </div>

            <ProductVariations
                v-if="product.available_variants?.length || product.colors?.length"
                :product="product"
                :variations="displayedVariations"
                :colors="displayedColors"
                @get-color="getColor"
                @get-size="getSize"
            />

            <div>
              <Quantity
                  class="product__quantity"
                  v-if="(getCurrentPrice() && canPurchaseSelectedOption) || product.name == GIFT_CERTIFICATE"
                  @get-quantity="getQuantity"
              />

              <div class="product__actions" v-if="canPurchaseSelectedOption && getCurrentPrice()">
                <div class="product__actions-buttons">
                  <ProductActionsAddToCart
                      v-if="getCurrentPrice() || product.name == GIFT_CERTIFICATE"
                      :quantity="quantity"
                      :product="product"
                      :variation="selectedSize"
                      :color="selectedColor"
                      @add-to-cart="addToCart"
                  />

                </div>
                <ProductActionsAddToFav :quantity="quantity" :product="product"/>
              </div>


              <div class="product__stock--not" v-else>
                <ProductActionsNotifyRestock
                    :product="product"
                    :variation="selectedSize"
                    :color="selectedColor"
                />
              </div>


              <MarketplaceLinksButtons
                  class="product__marketplace-buttons pt-2"
                  v-if="!isComingSoonView && checkLinkMarketplace(product.marketplace_links)"
                  :marketplace-links="product.marketplace_links"
                  :show-foreign-card="true"
              />


              <div class="product__actions-back">
                <NuxtLink to="/catalog">Вернуться в каталог</NuxtLink>
              </div>

            </div>

          </div>
        </div>

        <ProductDescription v-if="product.description" :text="product.description"/>
        <ProductReviews
            :product-id="product.id"
        />
        <ProductRelated/>
      </div>


    </div>
  </template>

  <script setup lang="ts">
  import type {Product} from '~/types/catalog';
  import MarketplaceLinksButtons from "~/components/Catalog/MarketplaceLinksButtons.vue";
  import {GIFT_CERTIFICATE} from "~/constants";
  import {pickDefaultVariant, variantInStock, variantPriced} from '~/utils/productVariants';

  const route = useRoute();
  const {data: product, error: productError} = await useApi<Product>(`/public/catalog/products/${route.params.slug}`)

  // Товара нет (или он скрыт): отдаём настоящий 404, а не пустую страницу с кодом 200 —
  // иначе поисковики индексируют несуществующие адреса, а кэш копит их. Сбой API (5xx)
  // под 404 не маскируем.
  if (!product.value && (productError.value as any)?.statusCode === 404) {
    throw createError({statusCode: 404, statusMessage: 'Товар не найден', message: 'Товар не найден', fatal: true});
  }

  if (product.value?.slug && product.value.slug !== String(route.params.slug)) {
    await navigateTo({
      path: `/catalog/${product.value.slug}`,
      query: route.query,
    }, {redirectCode: 301});
  }


  function checkLinkMarketplace(links: Record<string, any>): boolean {
    if (!links || typeof links !== 'object') return false;
    return Object.values(links).some(link => link !== null && link !== '');
  }

  const isAddedMessageActive = ref(false);

  const quantity = ref(1);
  const getQuantity = (value: number) => {
    quantity.value = value;
  }

  // Значения нужны уже при SSR: иначе кнопка покупки появляется только после
  // гидратации, а у товаров с размерами без цвета не появляется вовсе.
  // Вариант по умолчанию — первый в наличии и с ценой по сортировке по
  // умолчанию (цвета в порядке карточки, размеры XS→XXXL): если покупаемы
  // все варианты — это просто первый по сортировке; если цена в МС задана
  // не у всех — первый покупаемый.
  const defaultVariant = pickDefaultVariant(
      product.value?.available_variants ?? [],
      product.value?.colors ?? [],
  );
  const selectedColor: Ref = ref(
    product.value?.colors?.find((color) => Number(color.id) === Number(defaultVariant?.color_id))
    ?? product.value?.colors?.[0]
    ?? null
  );
  const selectedSize: Ref = ref(defaultVariant);
  const isComingSoonView = computed(() => route.query.availability === 'coming-soon');

  // В режиме «Скоро в продаже» показываем только те цвета, у которых нет
  // ни одного доступного размера. В обычной карточке набор цветов полный.
  const unavailableColorIds = computed(() => {
    const variants = product.value?.available_variants ?? [];
    const colorIds = new Set(
        variants
            .map(variant => Number(variant.color_id))
            .filter(colorId => Number.isFinite(colorId) && colorId > 0)
    );

    return new Set(
        [...colorIds].filter(colorId => !variants.some(variant =>
            Number(variant.color_id) === colorId
            && variant.in_stock !== false
            && Number(variant.quantity ?? 0) > 0
        ))
    );
  });

  const displayedColors = computed(() => {
    const colors = product.value?.colors ?? [];
    return isComingSoonView.value
        ? colors.filter(color => unavailableColorIds.value.has(Number(color.id)))
        : colors;
  });

  const displayedVariations = computed(() => {
    const variants = product.value?.available_variants ?? [];
    return isComingSoonView.value
        ? variants.filter(variant => unavailableColorIds.value.has(Number(variant.color_id)))
        : variants;
  });

  // Покупаем только вариант в наличии и с ценой (цена продажи бывает задана
  // в МС не у всех вариантов). Иначе нельзя добавить в корзину — предлагаем
  // подписку на остатки, чтобы на странице всегда была хоть одна кнопка.
  const canPurchaseSelectedOption = computed(() => {
    if (isComingSoonView.value) return false;
    if (product.value?.name === GIFT_CERTIFICATE) return true;
    if (!product.value?.has_variants) {
      return Number(product.value?.stock_quantity ?? 0) > 0
          && Number(product.value?.price ?? 0) > 0;
    }

    // У наборов без цветовых вариантов (например, BOX белья) доступность
    // определяется выбранным размером, а не отсутствующим цветом.
    if (!(product.value?.colors?.length ?? 0)) {
      return (product.value?.available_variants ?? []).some((variant) =>
        Number(variant.id) === Number(selectedSize.value?.id)
        && variantInStock(variant)
        && variantPriced(variant)
      );
    }

    if (!selectedColor.value) return false;

    return (product.value?.available_variants ?? []).some((variant) =>
      Number(variant.color_id) === Number(selectedColor.value.id)
      && variantInStock(variant)
      && variantPriced(variant)
    );
  });

  const getColor = (value: object) => {
    selectedColor.value = value;
  }

  const getSize = (value: object) => {
    selectedSize.value = value;

  }

  const addToCart = () => {
    isAddedMessageActive.value = true;

    setTimeout(() => {
      isAddedMessageActive.value = false;
    }, 1500);
  }


  const getCurrentPrice = () => {
    // Если выбран размер - берём его цену
    if (selectedSize.value?.price) {
      return selectedSize.value.price;
    }
    // Иначе цену продукта
    return product.value?.price;
  }

  const getCurrentOldPrice = () => {
    // Если выбран размер и у него есть old_price - берём его
    if (selectedSize.value?.old_price) {
      return selectedSize.value.old_price;
    }
    // Иначе old_price продукта
    return product.value?.old_price;
  }

  // Разметка и превью описывают вариант, который открыт по умолчанию.
  const seoImages = (() => {
    const photos = defaultVariant?.images?.length ? defaultVariant.images : (product.value?.images ?? []);
    return photos.length ? photos : [product.value?.main_image].filter(Boolean);
  })().map((photo: any) => getImage(photo.path));
  const isPurchasable = product.value?.name === GIFT_CERTIFICATE
      || (product.value?.has_variants
          ? Boolean(defaultVariant && variantInStock(defaultVariant) && variantPriced(defaultVariant))
          : Number(product.value?.stock_quantity ?? 0) > 0);
  const seoPrice = Number(defaultVariant?.price || product.value?.price || 0);
  const seoDescription = clipText(plainText(product.value?.description), 150);

  useSeo(() => {
    const item = product.value;
    if (!item) return {title: SITE_NAME, path: route.path};

    const path = `/catalog/${item.slug}`;
    return {
      path,
      type: 'product',
      title: item.seo_title || `${item.name} – купить в интернет-магазине AGAIN`,
      description: item.seo_description || seoDescription || `${item.name}: цена, размеры, цвета и отзывы. Доставка по России.`,
      image: seoImages[0],
      schema: {
        // Без цены разметка товара считается ошибочной.
        product: seoPrice > 0 ? {
          '@type': 'Product',
          name: item.name,
          image: seoImages,
          description: clipText(plainText(item.description), 1000) || item.name,
          ...(item.code ? {sku: item.code} : {}),
          brand: {'@type': 'Brand', name: SITE_NAME},
          offers: {
            '@type': 'Offer',
            url: `${SITE_URL}${path}`,
            price: String(seoPrice),
            priceCurrency: 'RUB',
            availability: `https://schema.org/${isPurchasable ? 'InStock' : 'OutOfStock'}`,
          },
          ...(item.rating?.count ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: String(item.rating.value),
              reviewCount: item.rating.count,
              bestRating: '5',
            },
          } : {}),
        } : null,
      },
    };
  });

  </script>

  <style scoped lang="scss">
  .product__stock--not {
    margin-top: 1.5rem;
  }

  .product__stock-status {
    margin-top: .8rem;
    color: var(--fg-red);
    font-size: 1.4rem;
  }

  .cart_marketplace_links__btn {
    margin-top: 1rem;
  }


  .product {
    position: relative;

    &__added {
      position: absolute;
      right: 0;
      top: 0;
      background: #4CAF50;
      padding: .8rem 1rem;
      font-size: 1.2rem;
      color: var(--fg-white);
      opacity: 0;
      pointer-events: none;
      transition: var(--tr-regular);

      @media (max-width: $mobile) {
        position: fixed;
        top: auto;
        right: auto;
        left: 0;
        bottom: .5rem;
        width: 100%;
        font-size: 1rem;
      }

      &--active {
        opacity: 1;
      }
    }

    &__drops {
      margin-bottom: 2rem;

      &-title {
        color: #616161;
        opacity: 0.5;
        margin-bottom: .8rem;
      }

      &-list {
        display: flex;
        align-items: center;

        & svg {
          width: 1.5rem;
          height: auto;
          margin-right: .5rem;

          &:last-child {
            margin-right: 0;
          }
        }
      }

      &-text {
        align-self: center;
        color: #616161;
      }
    }
  }
  </style>
