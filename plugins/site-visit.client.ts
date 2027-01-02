import {isNewVisit, sourceKey, visitSource, type SavedVisit, type VisitSource} from '~/utils/siteVisit'

const STORAGE_KEY = 'site_visit'

/**
 * Сообщает серверу о новом визите: источник попадёт в заказ и в раздел «Аналитика → Источники посещений».
 * Только в браузере: страницы отдаёт кэш nginx, и сервер витрины многих посетителей не видит.
 */
export default defineNuxtPlugin((nuxtApp) => {
    const api = useRuntimeConfig().public.DEV_URI as string

    const read = (): SavedVisit | null => {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
            return typeof saved?.at === 'number' ? saved : null
        } catch {
            return null
        }
    }

    const track = (source: VisitSource) => {
        const now = Date.now()
        const last = read()
        const key = sourceKey(source)
        const isNew = isNewVisit(last, key, now)

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({at: now, source: isNew ? key : last!.source}))
        } catch {
            // Хранилище закрыто (частный режим): без него каждый переход стал бы визитом.
            return
        }

        if (isNew) {
            $fetch(`${api}/public/visits`, {method: 'POST', body: source, credentials: 'include'}).catch(() => {})
        }
    }

    nuxtApp.hook('app:mounted', () => {
        track(visitSource(location.href, document.referrer))
        // Переходы внутри сайта продлевают визит; после долгого перерыва начинается новый, прямой.
        useRouter().afterEach(() => track({}))
    })
})
