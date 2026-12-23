/**
 * Служебные страницы не должны попадать в поиск. Тег ставим на сервере: кабинет рендерится
 * только в браузере (ssr: false), и useHead внутри страницы в исходный код не попал бы.
 */
const PRIVATE_PAGE = /^\/(login|register|profile|cart|checkout|success|orders|favourites)(\/|\?|$)/i;

export default defineNitroPlugin((nitroApp) => {
    nitroApp.hooks.hook('render:html', (html, {event}) => {
        if (!PRIVATE_PAGE.test(event.path)) return;
        html.head.push('<meta name="robots" content="noindex, follow">');
        setResponseHeader(event, 'X-Robots-Tag', 'noindex, follow');
    });
});
