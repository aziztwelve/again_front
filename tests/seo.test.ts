import {describe, expect, it} from 'vitest';
import {resolveRedirect} from '../server/utils/redirects';
import {buildSitemap} from '../server/utils/sitemap';
import {clipText, descriptionHeadings, jsonLd, parseRussianDate, photoAlt, plainText} from '../utils/seo';
import {blogQuery} from '../stores/blog';

const to = (url: string, host = 'again8.ru') => {
    const result = resolveRedirect(host, url);
    return result?.status === 301 ? result.location : result;
};

describe('redirects', () => {
    it('moves an old product address and keeps the raw query', () => {
        expect(to('/product/love-again?utm_source=test&x=%D0%AF')).toBe('https://again8.ru/catalog/menstrualnye-trusy-love-again?utm_source=test&x=%D0%AF');
    });
    it('fixes www, slash, case and the old address in one step', () => {
        expect(to('/catalog/', 'www.again8.ru')).toBe('https://again8.ru/catalog');
        expect(to('/Catalog')).toBe('https://again8.ru/catalog');
        expect(to('/Product/Love-Again/', 'www.again8.ru')).toBe('https://again8.ru/catalog/menstrualnye-trusy-love-again');
        expect(to('/', 'www.again8.ru')).toBe('https://again8.ru/');
    });
    it('sends any old collection to the catalog, unknown old product stays 404', () => {
        expect(to('/collection/all')).toBe('https://again8.ru/catalog');
        expect(to('/collection/unknown/')).toBe('https://again8.ru/catalog');
        expect(to('/product/unknown')).toBeNull();
        expect(to('/product/constructor')).toBeNull();
    });
    it('answers 410 for deleted test posts', () => {
        expect(to('/blogs/blog/first')).toEqual({status: 410});
        expect(to('/blogs/blog')).toBe('https://again8.ru/articles');
    });
    it('leaves canonical, private and technical addresses alone', () => {
        for (const url of ['/', '/catalog', '/catalog?category=nabory-belia', '/orders/AbC123', '/cart/restore/XyZ/', '/profile/settings', '/_nuxt/A.js', '/api/public/x/', '/login?next=/X']) {
            expect(to(url)).toBeNull();
        }
    });
    it('keeps the case of tokens on www and never leaves the site', () => {
        expect(to('/orders/AbC123', 'www.again8.ru')).toBe('https://again8.ru/orders/AbC123');
        expect(to('//evil.com', 'www.again8.ru')).toBe('https://again8.ru/evil.com');
        expect(to('//catalog/', 'localhost:3000')).toBe('/catalog');
    });
});

describe('sitemap', () => {
    it('uses article dates and escapes addresses', () => {
        const xml = buildSitemap({
            products: [{slug: 'save', lastmod: '2026-12-20'}],
            categories: [{slug: 'nabory', lastmod: null}],
            pages: [{path: '/', lastmod: '2026-12-01'}, {path: '/articles/a', lastmod: '2026-12-01'}],
        }, [{slug: 'a', date: '2025-01-02'}]);
        expect(xml).toContain('<loc>https://again8.ru/</loc><lastmod>2026-12-20</lastmod>');
        expect(xml).toContain('<loc>https://again8.ru/catalog?category=nabory</loc></url>');
        expect(xml.match(/articles\/a</g)).toHaveLength(1);
        expect(xml).toContain('/articles/a</loc><lastmod>2025-01-02</lastmod>');
    });
    it('reads the date of every article', () => {
        const dates = blogQuery().getList().map(article => parseRussianDate(article.date));
        expect(dates).toHaveLength(15);
        expect(dates).not.toContain(null);
    });
});

describe('texts', () => {
    it('makes plain text and cuts it by a word', () => {
        expect(plainText('<p>Цвет:&nbsp;чёрный <br>Состав: 92% &mdash; хлопок .</p>')).toBe('Цвет: чёрный Состав: 92% – хлопок.');
        expect(clipText('один два три четыре', 12)).toBe('один два три…');
        expect(clipText('коротко')).toBe('коротко');
    });
    it('builds a photo caption', () => {
        expect(photoAlt('Save', {alt: ' Вид спереди '}, 2)).toBe('Вид спереди');
        expect(photoAlt('Save', {color: 'Чёрный'})).toBe('Save, чёрный');
        expect(photoAlt('Save', null, 1, 'Красный')).toBe('Save, красный, фото 2');
    });
    it('does not let a text close the script tag', () => {
        expect(jsonLd({name: '</script>'})).not.toContain('</script>');
    });
    it('turns a lone bold line into a heading only', () => {
        expect(descriptionHeadings('<p><strong>Что внутри</strong></p><p><strong>Важно</strong> текст</p>'))
            .toBe('<h3>Что внутри</h3><p><strong>Важно</strong> текст</p>');
    });
});
