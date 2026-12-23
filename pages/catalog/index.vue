<template>
  <Breadcrumbs :parents="crumbParents" :title="category?.name"/>
  <div class="catalog-page page-padding">
    <div class="container catalog-page__container">
      <CatalogFilters
          class="catalog-page__filter"
          @filter-click="submitFilter"
          @reset-click="resetFilter"
      />

      <div class="catalog-page__body">

        <h1 class="catalog-page__title">{{ category?.name || 'Каталог менструального белья AGAIN' }}</h1>

        <p
            v-if="nProducts.meta.category?.description"
            class="catalog-page__subtitle"
        >
          {{ nProducts.meta.category.description }}
        </p>


        <template v-if="nProducts?.data?.length > 0">

          <CatalogGrid
              class="catalog-page__grid"
              :list="nProducts?.data"
              :eager-count="4"
              :is-coming-soon="route.query.category === 'skoro-v-prodaze'"
          />

          <Loadmore
              class="catalog-page__loadmore"
              v-if="nProducts?.meta?.last_page > 1 && page !== nProducts?.meta.last_page"
              @load-more="loadMore"
          />
        </template>
        <NotFound v-else/>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {Catalog} from "~/types/catalog"
import {getFilterParams} from "~/utils/getFilterParams"
import {useApi} from "~/composables/useApi"

definePageMeta({
  title: "Каталог",
})

const route = useRoute()
const filters = getFilterParams()
const page = ref(1)

const emptyCatalog: Catalog = {
  data: [],
  meta: {
    last_page: 1,
    category: undefined,
  },
}


const {data: products, refresh} = await useAsyncData(
    "products",
    async () => {
      // формируем query параметры
      const query = {
        // Все товары сразу: робот не нажимает «Показать ещё». Фото ниже экрана грузятся при прокрутке.
        per_page: 100,
        compact: 1,
        page: page.value,

        category_id: route.query.category_id || "",
        category_slug: route.query.category || "",

        absorbency_level: filters.value.absorbency_level || "",
        fit_type: filters.value.fit_type || "",
        is_new: filters.value.is_new || "",

        color_id: filters.value.color || "",
        price_before: filters.value.price.before || "",
        price_after: filters.value.price.after || "",
        // in_stock: false,
        search: filters.value.search || "",
        sort_by: 'display_order',
        sort_order: 'asc',
      }

      const {data, error} = await useApi<Catalog>("/public/catalog/products", {query})


      if (error.value) {
        console.error("Ошибка загрузки продуктов:", error.value)
        return emptyCatalog
      }

      return data.value
    },
    {
      server: true,
      immediate: true,
    }
)

const nProducts = ref<Catalog>(emptyCatalog)

watch(products, (newProducts) => {
  if (!newProducts) return

  if (page.value === 1) {
    nProducts.value = newProducts
  } else {
    nProducts.value = {
      ...newProducts,
      data: [...nProducts.value.data, ...newProducts.data],
    }
  }
}, {immediate: true})

const category = computed(() => nProducts.value.meta?.category ?? null)
const crumbParents = computed(() => category.value ? [{name: 'Каталог', to: '/catalog'}] : [])

// null приходит только в успешном ответе: при сбое API код 404 не отдаём.
const isUnknownCategory = (catalog?: Catalog | null) =>
    Boolean(route.query.category || route.query.category_id) && catalog?.meta?.category === null

const notFound = () => createError({
  statusCode: 404, statusMessage: 'Категория не найдена', message: 'Категория не найдена', fatal: true,
})

if (isUnknownCategory(products.value)) {
  throw notFound()
}
watch(products, (catalog) => {
  if (isUnknownCategory(catalog)) showError(notFound())
})

const catalogTexts = usePageTexts('/catalog')

useSeo(() => {
  if (category.value) {
    const slug = String(category.value.slug || route.query.category || '')
    return {
      path: slug ? `/catalog?category=${encodeURIComponent(slug)}` : '/catalog',
      title: category.value.seo_title || `${category.value.name} – купить в интернет-магазине AGAIN`,
      description: category.value.seo_description
          || `${category.value.name}: менструальное бельё и уход AGAIN. Цены, размеры и отзывы, доставка по России.`,
      // Пустые и служебные разделы в поиск не отдаём.
      noindex: category.value.is_public === false || nProducts.value.data.length === 0,
    }
  }
  return {
    path: '/catalog',
    title: catalogTexts.value?.seo_title || `Каталог менструального белья ${SITE_NAME}`,
    description: catalogTexts.value?.seo_description || 'Все модели менструальных трусов AGAIN, наборы, гель и мыло.',
  }
})


// Следим за изменением query параметров (категория, фильтры)
watch(() => route.query, () => {
  page.value = 1
  refresh()
}, {deep: true})

const submitFilter = (args: any) => {

  page.value = 1
  filters.value.color = args.color
  filters.value.price.after = args.price.before
  filters.value.price.before = args.price.after
  filters.value.in_stock = 1

  filters.value.absorbency_level = args.absorbency_level || ''
  filters.value.fit_type = args.fit_type || ''
  filters.value.is_new = args.is_new ? 1 : 0


  refresh()
}

const loadMore = () => {
  page.value += 1
  refresh()
}

const resetFilter = () => {
  page.value = 1
  filters.value.color = ""
  filters.value.price.after = ""
  filters.value.price.before = ""
  filters.value.search = ''
  filters.value.in_stock = 0

  filters.value.absorbency_level = ''
  filters.value.fit_type = ''
  filters.value.is_new = 0

  refresh()
}
</script>

<style scoped lang="scss">
.catalog-page__container {
  display: grid;
  grid-template-columns: 3fr 9fr;
  gap: 3.6rem;
  align-items: flex-start;

  @media (max-width: $tablet) {
    grid-template-columns: 1fr;
    gap: 0;
  }
}


.catalog-page__loadmore {
  margin-top: 4.7rem;
  display: flex;
  justify-content: center;
}


.catalog-page__title {
  font-size: 3.2rem;
  font-weight: 600; // было 500
  line-height: 1.25;
  letter-spacing: -0.02em; // делает текст «дороже»
  color: var(--fg-regular-100);
  margin-bottom: 1.2rem;

  @media (max-width: $mobile) {
    font-size: 2.2rem;
    line-height: 1.3;
  }


}


.catalog-page__subtitle {
  font-size: 1.4rem;
  line-height: 1.5;
  color: var(--fg-regular-60);
  max-width: 72rem;
  margin-bottom: 3.2rem;
}


</style>
