import {blogQuery} from '~/stores/blog';
import {parseRussianDate} from '../../utils/seo';
import {buildSitemap, type SitemapData} from '../utils/sitemap';

export default defineEventHandler(async (event) => {
    let data: SitemapData;
    try {
        const response = await $fetch<{ data: SitemapData }>(`${useRuntimeConfig(event).public.DEV_URI}/public/seo/sitemap`, {timeout: 10000});
        data = response.data;
        if (!data?.products?.length) throw new Error('empty sitemap data');
    } catch (error) {
        console.error('sitemap.xml:', error);
        // Неполную карту не отдаём: робот решит, что страницы удалены.
        throw createError({statusCode: 503, statusMessage: 'Service Unavailable'});
    }

    setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8');
    setResponseHeader(event, 'Cache-Control', 'public, max-age=600');
    return buildSitemap(data, blogQuery().getList().map(({slug, date}) => ({slug, date: parseRussianDate(date)})));
});
