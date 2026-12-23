import {resolveRedirect} from '../utils/redirects';

/** Старые адреса, www, слеш на конце и большие буквы: 301 в один шаг, параметры адреса сохраняются. */
export default defineEventHandler((event) => {
    if (!['GET', 'HEAD'].includes(event.method)) return;

    const result = resolveRedirect(getRequestHeader(event, 'host') ?? '', event.node.req.url ?? '/');
    if (!result) return;

    if (result.status === 410) {
        throw createError({statusCode: 410, statusMessage: 'Gone', message: 'Страница удалена'});
    }
    return sendRedirect(event, result.location, 301);
});
