import {useLiveChatStore} from "~/features/LiveChat/stores/useLiveChatStore";

/**
 * Подписка посетителя на ответы оператора в его чате.
 * Имя канала выдаёт сервер вместе с чатом: по номеру чата подписаться нельзя.
 */
export function usePublicConversationEvents() {
    const {$echo} = useNuxtApp() as any
    const store = useLiveChatStore()
    let current: string | null = null

    const leave = () => {
        if (!current) return
        try {
            $echo.leaveChannel(current)
        } catch (error) {
            console.error('Error unsubscribing from conversation events:', error)
        }
        current = null
    }

    /** Слушать этот канал вместо прежнего. */
    const listen = (channelName: string | null) => {
        leave()
        if (!channelName || !$echo) return

        try {
            $echo.channel(channelName).listen('.MessageCreated', (event: any) => {
                // Ответ оператора — добавляем в окно чата
                if (event.direction !== 'outgoing') return

                store.incrementUnreadCount()
                store.addMessage({
                    id: event.id,
                    conversation_id: event.conversation_id,
                    content: event.content,
                    direction: event.direction,
                    status: event.status,
                    created_at: event.created_at,
                    attachments: event.attachments || [],
                })
            })
            current = channelName
        } catch (error) {
            console.error('Error subscribing to conversation events:', error)
        }
    }

    return {listen, leave}
}
