export interface SeoInput {
    title: string;
    description?: string | null;
    /** Основной адрес страницы без меток и фильтров. */
    path: string;
    image?: string | null;
    type?: 'website' | 'product' | 'article';
    noindex?: boolean;
    /** Разметка schema.org: ключ нужен, чтобы при переходах тег заменялся, а не копился. */
    schema?: Record<string, object | null | undefined>;
}

const absolute = (url: string) => (/^https?:\/\//.test(url) ? url : `${SITE_URL}${url}`);

export const useSeo = (input: () => SeoInput) => useHead(() => {
    const {title, description, path, image, type = 'website', noindex, schema = {}} = input();
    const url = `${SITE_URL}${path}`;

    return {
        title,
        link: [{rel: 'canonical', href: url}],
        meta: [
            ...(description ? [
                {name: 'description', content: description},
                {property: 'og:description', content: description},
            ] : []),
            {property: 'og:title', content: title},
            {property: 'og:type', content: type},
            {property: 'og:url', content: url},
            {property: 'og:image', content: absolute(image || '/img/og-image.png')},
            {name: 'twitter:card', content: 'summary_large_image'},
            ...(noindex ? [{name: 'robots', content: 'noindex, follow'}] : []),
        ],
        script: Object.entries(schema)
            .filter((entry): entry is [string, object] => Boolean(entry[1]))
            .map(([key, data]) => ({key: `ld-${key}`, type: 'application/ld+json', innerHTML: jsonLd(data)})),
    };
});

/** Тексты страницы из админки (Настройки → SEO страниц). */
export const usePageTexts = (path: string) => {
    const {data} = useFetch<{ data: { seo_title: string | null; seo_description: string | null } }>(
        `${useRuntimeConfig().public.DEV_URI}/public/seo/page`,
        {query: {path}, key: `seo:${path}`},
    );
    return computed(() => data.value?.data ?? null);
};

/** Обычная страница: тексты из админки, а если они пустые – «{Название} – AGAIN». */
export const usePageSeo = (path: string, name: string, description: string) => {
    const texts = usePageTexts(path);
    useSeo(() => ({
        path,
        title: texts.value?.seo_title || `${name} – ${SITE_NAME}`,
        description: texts.value?.seo_description || description,
    }));
};
