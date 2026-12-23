import {SITE_URL} from '../../utils/seo';

/** Адреса прежнего сайта → новые (ТЗ «SEO 1.0», приложение Б, и адреса из журнала nginx). */
const LEGACY: Record<string, string> = {
    '/product/love-again': '/catalog/menstrualnye-trusy-love-again',
    '/product/menstrualnye-trusy-body-again': '/catalog/menstrualnye-trusy-body-again-1',
    '/product/menstrualnye-trusy-sexy-again': '/catalog/menstrualnye-trusy-sexy-again-1',
    '/product/passion-again': '/catalog/menstrualnye-trusy-passion-again-5',
    '/product/good-night-again': '/catalog/menstrualnye-trusy-save-again-5',
    '/product/menstrualnye-trusy-comfort-again': '/catalog/menstrualnye-trusy-comfort-again',
    // На прежнем сайте по этому адресу был Comfort, а не Sexy.
    '/product/menstrualnye-trusy-sexy-again-2-2': '/catalog/menstrualnye-trusy-comfort-again',
    '/product/menstrualnye-trusy-light-again': '/catalog/menstrualnye-trusy-light-again',
    '/product/menstrualnye-trusy-strong-again': '/catalog/menstrualnye-trusy-strong-again',
    '/product/menstrualnye-trusy-love-again-2-2': '/catalog/menstrualnye-trusy-love-again-teens',
    '/product/menstrualnye-trusy-body-again-2-2': '/catalog/menstrualnye-trusy-body-again-teens',
    '/product/menstrualnye-trusy-body-again-teens': '/catalog/menstrualnye-trusy-body-again-teens',
    '/product/menstrualnye-trusy-save-again-teens': '/catalog/menstrualnye-trusy-save-again-teens',
    '/product/box-again': '/catalog/box-again',
    '/product/box-belya-2-2': '/catalog/box-belia-teens',
    '/product/nabor-belya-start-again': '/catalog/nabor-belia-start-again',
    '/product/nabor-belya-3-sht-daily-set-again': '/catalog/nabor-belia-3-st-daily-set-again',
    '/product/love-set': '/catalog/love-set-1',
    '/product/lyubimyy-set-ot-doktora-sadovskaya': '/catalog/lyubimyy-set-ot-doktora-sadovskaya-5',
    '/product/soft-again': '/catalog/trusy-slipy-soft-again',
    '/product/soft-set-again': '/catalog/nabor-slipov-soft-set-again',
    '/product/gel-dlya-intimnoy-gigieny-again': '/catalog/gel-dlia-intimnoi-gigieny-again',
    '/product/mylo-ugolnoe-again': '/catalog/mylo-ugolnoe-again',
    '/product/podarochnyy-sertifikat': '/catalog/podarochnyy-sertifikat-1',
    '/product/dofaminovyy-boks-again': '/catalog/dofaminovyy-boks-again',
    '/tproduct/725201826201-love-again': '/catalog/menstrualnye-trusy-love-again',
    '/page/delivery': '/delivery',
    '/page/payment': '/delivery',
    '/page/sber-bnpl-info': '/delivery',
    '/page/exchange': '/returns',
    '/page/contacts': '/contacts',
    '/page/about-us': '/',
    '/page/ispolzovanie-i-uhod-za-beliem': '/useandcare',
    '/page/sertifikaty': '/sertificates',
    '/page/oferta': '/oferta',
    '/page/agreement': '/policy',
    '/client_account': '/profile/settings',
    '/client_account/login': '/login',
    '/cart_items': '/cart',
    '/blogs/blog': '/articles',
    '/care': '/useandcare',
};

/** Тестовые записи прежнего блога: удалены навсегда. */
const GONE = new Set(['first', 'second', 'third', 'fourth'].map(slug => `/blogs/blog/${slug}`));

/**
 * Разделы, где слеш на конце и большие буквы – дубли. Остальные адреса не трогаем:
 * в ссылках на заказ, восстановление корзины и вход регистр важен.
 */
const PUBLIC_SECTIONS = new Set([
    'catalog', 'articles', 'faq', 'delivery', 'oferta', 'policy', 'returns', 'contacts', 'useandcare', 'care',
    'sertificates', 'selection', 'promo-terms', 'marketing-consent', 'personal-data-consent',
    'product', 'tproduct', 'page', 'collection', 'client_account', 'cart_items', 'blogs',
]);

export type RedirectResult = { status: 301; location: string } | { status: 410 } | null;

/** Один шаг от любого варианта адреса до основного: www, слеш, регистр и старый адрес сразу. */
export const resolveRedirect = (host: string, url: string): RedirectResult => {
    const mark = url.indexOf('?');
    const rawPath = mark === -1 ? url : url.slice(0, mark);
    const query = mark === -1 ? '' : url.slice(mark);
    const hostname = host.toLowerCase().split(':')[0];
    const isWww = hostname === 'www.again8.ru';

    if (!rawPath.startsWith('/') || rawPath.startsWith('/_nuxt') || rawPath.startsWith('/__nuxt') || rawPath.startsWith('/api/')) {
        return null;
    }

    let path = rawPath;
    const section = rawPath.split('/').find(Boolean)?.toLowerCase() ?? '';
    if (PUBLIC_SECTIONS.has(section)) {
        path = `/${rawPath.split('/').filter(Boolean).join('/')}`.toLowerCase();
        if (GONE.has(path)) return {status: 410};
        if (path === '/collection' || path.startsWith('/collection/')) path = '/catalog';
        else path = Object.hasOwn(LEGACY, path) ? LEGACY[path]! : path;
    } else if (isWww) {
        // «//host» в Location браузер прочтёт как другой сайт.
        path = rawPath.replace(/^\/+/, '/');
    }

    if (path === rawPath && !isWww) return null;

    const origin = isWww || hostname === 'again8.ru' ? SITE_URL : '';
    return {status: 301, location: `${origin}${path}${query}`};
};
