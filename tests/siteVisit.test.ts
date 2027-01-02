import {describe, expect, it} from 'vitest'
import {isNewVisit, sourceKey, VISIT_IDLE_MS, visitSource} from '../utils/siteVisit'

const site = 'https://again8.ru'

describe('источник визита', () => {
    it('сайт-источник без пути и параметров', () => {
        expect(visitSource(`${site}/catalog`, 'https://ya.ru/search?text=secret')).toEqual({referrer: 'https://ya.ru/'})
        expect(visitSource(`${site}/`, 'android-app://org.telegram.messenger/')).toEqual({referrer: 'android-app://org.telegram.messenger/'})
    })

    it('свой сайт, пустой и битый реферер — без источника', () => {
        for (const referrer of [`${site}/catalog`, '', 'not a url']) expect(visitSource(`${site}/`, referrer)).toEqual({})
    })

    it('UTM-метки и клик по рекламе', () => {
        expect(visitSource(`${site}/?utm_source=vk&utm_medium=cpc&utm_campaign=&yclid=1`, 'https://away.vk.ru/x'))
            .toEqual({utm_source: 'vk', utm_medium: 'cpc', click: 'yclid', referrer: 'https://away.vk.ru/'})
    })

    it('возврат с оплаты и ссылка на заказ источником не считаются', () => {
        expect(visitSource(`${site}/orders/0a1b`, 'https://acs.bank.ru/3ds')).toEqual({})
        expect(visitSource(`${site}/checkout`, 'https://auth.robokassa.ru/')).toEqual({})
    })
})

describe('начало нового визита', () => {
    const now = 1_800_000_000_000
    const ya = sourceKey({referrer: 'https://ya.ru/'})

    it('первый заход и перерыв больше получаса', () => {
        expect(isNewVisit(null, '', now)).toBe(true)
        expect(isNewVisit({at: now - VISIT_IDLE_MS - 1, source: ya}, '', now)).toBe(true)
    })

    it('обновление страницы и переходы по сайту визит не начинают', () => {
        expect(isNewVisit({at: now - 1000, source: ya}, ya, now)).toBe(false)
        expect(isNewVisit({at: now - VISIT_IDLE_MS, source: ya}, '', now)).toBe(false)
    })

    it('другой источник — новый визит', () => {
        expect(isNewVisit({at: now - 1000, source: ya}, sourceKey({utm_source: 'vk'}), now)).toBe(true)
    })
})
