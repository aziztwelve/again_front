<template>
  <div class="fixed bottom-[60px] right-3 z-50 font-sans">

    <SelectChat
        v-if="!isOpen"
        @open-chat="handleToggle"
    />

    <Transition name="slide-fade">

      <div
          v-if="isOpen"
          class="absolute bottom-0 right-0  rounded-lg flex flex-col overflow-hidden shadow-md
             min-w-[340px] max-h-[500px] min-h-[450px] max-w-[450px]"
      >

        <!-- Loading state -->
        <div v-if="isLoading" class="flex-1 flex items-center justify-center bg-gray-50">
          <div class="text-center">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
            <p class="text-gray-600">Загрузка...</p>
          </div>
        </div>

        <!-- Error state -->
        <div v-else-if="inputError" class="flex-1 flex items-center justify-center bg-red-50 px-4">
          <div class="text-center">
            <p class="text-red-600 text-sm">{{ inputError }}</p>
            <button
                @click="handleRetry"
                class="mt-4 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition text-sm"
            >
              Повторить
            </button>
          </div>
        </div>

        <!-- Chat loaded state -->
        <template v-else>

          <ChatHeader
              :conversation="conversation"
              @close="handleClose"
              @minimize="handleMinimize"
          />
          <ChatMessages :messages="messages"/>
          <ChatInput
              @send="handleSendMessage"
              :disabled="isSending"
              :loading="isSending"
          />
        </template>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useLiveChatStore } from '~/features/LiveChat/stores/useLiveChatStore'
import ChatHeader from './ChatHeader.vue'
import ChatMessages from './ChatMessages.vue'
import ChatInput from './ChatInput.vue'
import { getExternalIdClient } from "~/features/LiveChat/composables/useChatFunctions"
import { usePublicConversationEvents } from "~/features/LiveChat/composables/usePublicConversationEvents"
import SelectChat from "~/features/LiveChat/components/SelectChat.vue"
import type { PendingFile } from '~/features/LiveChat/types'

const store = useLiveChatStore()
const authUser = useAuthStore()

const isOpen = computed(() => store.isOpen)
const isLoading = computed(() => store.isLoading)
const isSending = computed(() => store.isSending)
const inputError = computed(() => store.inputError)
const conversation = computed(() => store.conversation)
const messages = computed(() => store.messages)

// Загружает диалог этого браузера. Сервер (PublicConversationController::getOrCreateForClient)
// найдёт его по externalId и, если посетитель вошёл, сам привяжет к клиенту.
// При logout-е auth-стор удаляет externalId из localStorage — getExternalIdClient
// сгенерирует новый, и виджет получит чистый диалог (чтобы переписка не «текла»
// между разными аккаунтами на одном браузере).
const linkConversationToCurrentUser = async () => {
  store.setExternalId(await getExternalIdClient())
  await store.fetchOrCreateConversation()
}

// Подписка на ответы оператора. После выхода или входа диалог может смениться —
// тогда переходим на его канал и перестаём слушать прежний.
const {listen, leave} = usePublicConversationEvents()
watch(
    // Пока сервер старой версии не присылает имя канала, слушаем прежний.
    () => conversation.value ? conversation.value.channel ?? `public.conversation.${conversation.value.id}` : null,
    (channel) => listen(channel),
)
onBeforeUnmount(leave)

// Инициализация при монтировании
onMounted(async () => {
  await linkConversationToCurrentUser()

  // Отмечаем как прочитанный при открытии
  if (conversation.value) {
    store.setUnreadCountFronLS()
  }
})

// Когда пользователь логинится (или checkAuth завершается уже после монтирования
// виджета), `authUser.user.id` появляется — догоняем привязку, чтобы анонимный
// chat с этого браузера получил `client_id` на бэке.
watch(
    () => authUser.user?.id,
    async (newId, oldId) => {
      if (newId === oldId) return
      await linkConversationToCurrentUser()
    },
)

// Отмечаем как прочитанное при открытии
watch(isOpen, async (newVal) => {
  if (newVal && conversation.value) {
    await store.markAsRead()
    store.resetUnreadCount()
  }
})

const handleToggle = () => {
  store.toggleChat()
}

const handleClose = () => {
  store.closeChat()
}

const handleMinimize = () => {
  store.closeChat()
}

// ← ОБНОВИЛИ: Добавили файлы
const handleSendMessage = async (content: string, files: PendingFile[]) => {
  await store.sendMessage(content, files)
}

const handleRetry = async () => {
  if (!isLoading.value && !isSending.value) {
    await store.fetchOrCreateConversation()
  }
}
</script>

<style scoped>
.slide-fade-enter-active {
  animation: slide-in-right 0.3s ease-out;
}

.slide-fade-leave-active {
  animation: slide-out-right 0.2s ease-in;
}

@keyframes slide-in-right {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes slide-out-right {
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(100%);
    opacity: 0;
  }
}
</style>