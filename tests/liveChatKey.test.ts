import {beforeEach, describe, expect, it, vi} from 'vitest'
import {getExternalIdClient} from '../features/LiveChat/composables/useChatFunctions'

describe('ключ чата в браузере', () => {
    let saved: Record<string, string>
    beforeEach(() => {
        saved = {}
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => saved[k] ?? null,
            setItem: (k: string, v: string) => { saved[k] = v },
        })
    })

    it('сохранённый ключ не меняется — переписка не теряется', async () => {
        saved.externalId = 'k3v9x1abc27dq0zz81mnp'
        expect(await getExternalIdClient()).toBe('k3v9x1abc27dq0zz81mnp')
    })

    it('новый ключ подходит серверу, запоминается и не повторяется', async () => {
        const key = await getExternalIdClient()
        expect(key).toMatch(/^[0-9a-f]{32}$/)
        expect(await getExternalIdClient()).toBe(key)
        saved = {}
        expect(await getExternalIdClient()).not.toBe(key)
    })
})
