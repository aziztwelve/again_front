import type {Conversation, Message, PendingFile} from '~/features/LiveChat/types'
import useApi from '~/composables/useApi'

/**
 * externalId — ключ чата: случайный код, который знает только этот браузер.
 * Клиента сервер определяет сам по входу (Bearer-токен).
 */
export async function useGetOrCreateConversation(externalId: string) {
    const params = new URLSearchParams()

    params.append('source', 'web_chat')
    params.append('external_id', externalId)

    const queryString = params.toString()
    const url = `/public/conversations/client${queryString ? '?' + queryString : ''}`

    return useApi<{
        data: Conversation,
        error: Error
    }>(url, {
        method: 'GET',
    })
}

// ← ОБНОВИЛИ: Добавили поддержку файлов
export async function useSendMessage(
    conversationId: number | string,
    externalId: string,
    content: string,
    files?: PendingFile[]
) {
    const url = `/public/conversations/${conversationId}/reply`

    // Если есть файлы - используем FormData
    if (files && files.length > 0) {
        const formData = new FormData()

        // Добавляем текст сообщения
        formData.append('content', content)
        formData.append('external_id', externalId)

        // Добавляем файлы
        files.forEach((pendingFile, index) => {
            formData.append(`attachments[${index}]`, pendingFile.file)
        })

        return useApi<{
            data: Message,
        }>(url, {
            method: 'POST',
            body: formData,
            // НЕ указываем Content-Type - браузер сам установит с boundary
        })
    }

    // Если нет файлов - отправляем JSON как раньше
    return useApi<{
        data: Message,
    }>(url, {
        method: 'POST',
        body: JSON.stringify({
            content: content,
            external_id: externalId,
        }),
        headers: {
            'Content-Type': 'application/json',
        }
    })
}

export async function useMarkConversationAsRead(
    conversationId: number | string,
    externalId: string
) {
    const url = `/public/conversations/${conversationId}/read`

    return useApi<{ success: boolean }>(url, {
        method: 'POST',
        body: JSON.stringify({external_id: externalId}),
    })
}

export interface MessengerLinks {
    token: string
    links: {
        telegram?: string
        max?: string
        vk?: string
    }
}

/**
 * Получить deeplink-ссылки мессенджеров с токеном привязки переписки к
 * клиенту/заказу. См. docs/tasks/messenger-deeplink-binding.md
 *
 * Использует $fetch (вызывается на клиенте в onMounted), передаёт external_id
 * веб-чата и, опционально, view_token заказа.
 */
export async function useGetMessengerLinks(
    externalId: string | number,
    orderToken?: string | null
): Promise<MessengerLinks> {
    const DEV_URI = useRuntimeConfig().public.DEV_URI
    const authStore = useAuthStore()

    const params = new URLSearchParams()
    if (externalId) params.append('external_id', String(externalId))
    if (orderToken) params.append('order_token', orderToken)

    const headers: Record<string, string> = {}
    if (authStore.token) {
        headers['Authorization'] = `Bearer ${authStore.token}`
    }

    const queryString = params.toString()
    const url = `${DEV_URI}/public/chat/messenger-links${queryString ? '?' + queryString : ''}`

    return $fetch<MessengerLinks>(url, {
        method: 'GET',
        headers,
        credentials: 'include',
    })
}