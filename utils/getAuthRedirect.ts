/**
 * Куда вести после входа. Принимаем только страницы кабинета: ссылка с ?redirect=
 * не должна уводить на другой сайт.
 */
export const getAuthRedirect = (redirect: unknown): string => {
    return typeof redirect === 'string' && redirect.startsWith('/profile/')
        ? redirect
        : '/profile/settings';
}
