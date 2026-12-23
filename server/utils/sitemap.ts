import {SITE_URL} from '../../utils/seo';

export interface SitemapData {
    products: { slug: string; lastmod: string | null }[];
    categories: { slug: string; lastmod: string | null }[];
    pages: { path: string; lastmod: string | null }[];
}

type Entry = { path: string; lastmod?: string | null };

const escapeXml = (value: string) => value
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const latest = (dates: (string | null | undefined)[]) =>
    dates.filter((date): date is string => Boolean(date)).sort().at(-1) ?? null;

export const buildSitemap = (data: SitemapData, articles: { slug: string; date: string | null }[]): string => {
    const catalogDate = latest(data.products.map(product => product.lastmod));

    const entries: Entry[] = [
        // Статьи ниже берём из самого блога: у них есть своя дата.
        ...data.pages.filter(page => !page.path.startsWith('/articles/')).map(page => ({
            path: page.path,
            lastmod: ['/', '/catalog'].includes(page.path) ? latest([page.lastmod, catalogDate]) : page.lastmod,
        })),
        ...data.categories.map(category => ({
            path: `/catalog?category=${encodeURIComponent(category.slug)}`, lastmod: category.lastmod,
        })),
        ...data.products.map(product => ({path: `/catalog/${encodeURIComponent(product.slug)}`, lastmod: product.lastmod})),
        ...articles.map(article => ({path: `/articles/${encodeURIComponent(article.slug)}`, lastmod: article.date})),
    ];

    const urls = entries.map(({path, lastmod}) =>
        `  <url><loc>${escapeXml(SITE_URL + path)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`);

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
};
