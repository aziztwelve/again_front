/**
 * Когда начинается новый визит на сайт (правила как в InSales и Метрике): первый заход,
 * полчаса без действий или приход с другого источника. Канал по источнику определяет сервер.
 */
export const VISIT_IDLE_MS = 30 * 60 * 1000

export interface VisitSource {
    referrer?: string
    utm_source?: string
    utm_medium?: string
    utm_campaign?: string
    utm_content?: string
    utm_term?: string
    click?: 'yclid' | 'gclid'
}

export interface SavedVisit {
    at: number
    source: string
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const

// Сюда возвращаются со страницы банка или из письма о заказе: это не новый источник.
const RETURN_PAGES = /^\/(orders|checkout)(\/|$)/

/** Источник перехода. Путь и параметры реферера не передаём: в них бывают личные ссылки. */
export function visitSource(pageUrl: string, referrer: string): VisitSource {
    const page = new URL(pageUrl)
    const source: VisitSource = {}

    for (const key of UTM_KEYS) {
        const value = page.searchParams.get(key)?.trim()
        if (value) source[key] = value.slice(0, 190)
    }
    if (page.searchParams.has('yclid')) source.click = 'yclid'
    else if (page.searchParams.has('gclid')) source.click = 'gclid'

    if (referrer && !RETURN_PAGES.test(page.pathname)) {
        try {
            const from = new URL(referrer)
            if (from.host && from.host !== page.host) source.referrer = `${from.protocol}//${from.host}/`
        } catch {
            // Браузер прислал не адрес — считаем, что источника нет.
        }
    }

    return source
}

/** Подпись источника: по ней видно, что это та же ссылка, а не новый переход. */
export function sourceKey(source: VisitSource): string {
    return Object.keys(source).length ? JSON.stringify(source) : ''
}

export function isNewVisit(last: SavedVisit | null, source: string, now: number): boolean {
    return !last || now - last.at > VISIT_IDLE_MS || (source !== '' && source !== last.source)
}
