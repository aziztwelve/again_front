import type { Country } from '~/types/countries';
import type { CheckoutForm, CheckoutPayload, CheckoutResult } from '~/types/order';
import { POCHTA_DELIVERY_CODES } from '~/utils/checkoutDeliveryMethods';

/**
 * Композабл с логикой submit'а чекаута: клиентская валидация формы,
 * сборка payload'а и POST на `/api/public/orders` (единый endpoint и для
 * гостя, и для авторизованного клиента — см. docs/tasks/guest-checkout.md).
 *
 * Страница `pages/checkout/index.vue` отвечает только за вёрстку и связку
 * v-model'ов; сюда же вынесены сообщения об ошибках и нормализация ответа
 * от бэка.
 */
export interface CheckoutSubmitDeps {
    form: CheckoutForm;
    /** Получает текущую страну из CheckoutRecipient для проверки длины номера. */
    getSelectedCountry: () => Country | null;
    /** Сетает ошибку телефона в CheckoutRecipient. */
    setPhoneError: (msg: string) => void;
    /** DOM-узел блока «Получатель» — чтобы доскроллить к ошибке телефона. */
    getRecipientEl: () => HTMLElement | null;
    /** Сетает ошибку email в CheckoutUser (только для гостевого заказа). */
    setEmailError: (msg: string) => void;
    /** DOM-узел блока «Покупатель/гость» — чтобы доскроллить к ошибке email. */
    getUserEl: () => HTMLElement | null;
    /** Валидация модалки данных подарочной карты (если в корзине есть сертификат). */
    validateGiftCardData: () => boolean;
    /** DOM-узел блока «Подарочная карта» — для прокрутки. */
    getGiftCardDataEl: () => HTMLElement | null;
}

export function useCheckoutSubmit(deps: CheckoutSubmitDeps) {
    // cartStore.setEmptyCart() уже сбрасывает promotion и giftCard stores —
    // здесь импортируем только то, что нужно для сборки payload'а.
    const cartStore = useCartStore();
    const authStore = useAuthStore();
    const giftCardPurchaseStore = useGiftCardPurchaseStore();
    const promotionStore = usePromotionStore();

    // Локальный shape для авторизованного клиента — в `stores/auth.js` сам ref
    // объявлен без явного типа, и тут нам важны только два поля.
    type AuthUser = {
        email?: string | null;
        profile?: { phone?: string | null } | null;
    };
    const authUser = () => authStore.user as AuthUser | null | undefined;

    const isLoading = ref(false);
    const submitError = ref('');
    // Сохраняем ключ до ухода со страницы. Если ответ сервера потеряется и
    // покупатель попробует оформить заказ ещё раз, бэкенд вернёт тот же заказ.
    const checkoutIdempotencyKey = ref<string | null>(null);

    const getCheckoutIdempotencyKey = (): string => {
        if (!checkoutIdempotencyKey.value) {
            checkoutIdempotencyKey.value = crypto.randomUUID();
        }

        return checkoutIdempotencyKey.value;
    };

    const scrollTo = async (selector: string) => {
        await nextTick();
        document
            .querySelector(selector)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const showError = async (msg: string) => {
        submitError.value = msg;
        await scrollTo('.checkout__submit-error');
    };

    // Склеивает список отсутствующих полей в человеко-читаемую фразу:
    //   ['адрес доставки']                    → 'Заполните адрес доставки'
    //   ['страну', 'адрес доставки']          → 'Заполните страну и адрес доставки'
    //   ['страну', 'город', 'адрес доставки'] → 'Заполните страну, город и адрес доставки'
    const joinMissing = (parts: string[]): string => {
        if (parts.length <= 1) return `Заполните ${parts[0] ?? ''}`.trim();
        const head = parts.slice(0, -1).join(', ');
        const tail = parts[parts.length - 1];
        return `Заполните ${head} и ${tail}`;
    };

    const validatePhone = (): boolean => {
        const country = deps.getSelectedCountry();
        const { form } = deps;

        if (!country || !form.user.phone) return true;

        const { validatePhoneLength } = usePhoneMask();
        const ok = validatePhoneLength(
            form.user.phone,
            country.phone_code,
            country.phone_length,
        );
        if (!ok) {
            deps.setPhoneError(`Номер должен содержать ${country.phone_length} цифр`);
            deps.getRecipientEl()?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return false;
        }
        deps.setPhoneError('');
        return true;
    };

    const validateEmail = async (): Promise<boolean> => {
        // Email обязателен ТОЛЬКО для гостя: у авторизованного клиента он
        // берётся из профиля на бэкенде, поле в форме не показывается.
        if (authStore.isAuthenticated) {
            deps.setEmailError('');
            return true;
        }

        const email = (deps.form.user.email ?? '').trim();
        const scrollToUser = () =>
            deps.getUserEl()?.scrollIntoView({ behavior: 'smooth', block: 'center' });

        if (!email) {
            deps.setEmailError('Укажите email — на него отправим чек и ссылку на заказ');
            scrollToUser();
            return false;
        }

        // Простая, но достаточная проверка формата: один @ и точка в домене.
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRe.test(email)) {
            deps.setEmailError('Введите корректный email');
            scrollToUser();
            return false;
        }

        deps.setEmailError('');
        return true;
    };

    const validateRequired = async (): Promise<boolean> => {
        const { form } = deps;
        const missing: string[] = [];
        // Электронная подарочная карта ничего не везёт: адрес и доставку не спрашиваем.
        const needsDelivery = cartStore.requiresDelivery;
        if (needsDelivery && !form.country_name) missing.push('страну');
        if (needsDelivery && !form.city_name) missing.push('город');
        if (needsDelivery && !form.delivery_address) missing.push('адрес доставки');
        if (!form.user.first_name) missing.push('имя');
        if (!form.user.last_name) missing.push('фамилию');
        if (!form.user.phone) missing.push('телефон');
        // Почта России: без отделения (для «в отделение») и без выбранного варианта доставки
        // заказ уходил без цены и данных для отправки.
        if (needsDelivery && POCHTA_DELIVERY_CODES.includes(String(form.delivery_method_code))) {
            if (String(form.delivery_method_code) === 'russian_post_office' && !form.pochta_delivery_data?.pvz) {
                missing.push('отделение Почты России (кнопка «Выбрать отделение»)');
            }
            if (String(form.delivery_method_code) === 'russian_post_postamat' && !form.pochta_delivery_data?.pvz) {
                missing.push('постамат Почты России (кнопка «Выбрать постамат»)');
            }
            if (!form.pochta_delivery_data?.tariff_code) {
                missing.push('вариант доставки Почтой России (выберите тариф под адресом)');
            }
        }
        // Самовывоз: без выбранного пункта выдачи заказ оформить нельзя.
        if (needsDelivery && ['cdek_pickup', 'cdek_postamat', 'yandex_pickup'].includes(String(form.delivery_method_code))) {
            const hasPoint = !!(
                form.pvz_code
                || form.cdek_delivery_data?.pvz?.code
                || form.cdek_delivery_data?.pvz_code
                || form.yandex_delivery_data?.pvz
            );
            if (!hasPoint) missing.push('пункт выдачи (кнопка «Выбрать ПВЗ»)');
        }
        // СДЭК: пункт выбран, но тариф — нет. Без тарифа заказ уходил в формате Яндекса,
        // и в админке пункт СДЭК «терялся» (заказ нельзя было отправить).
        if (needsDelivery && ['cdek_pickup', 'cdek_postamat'].includes(String(form.delivery_method_code))
            && (form.pvz_code || form.cdek_delivery_data?.pvz?.code)
            && !form.cdek_delivery_data?.tariff_code) {
            missing.push('тариф СДЭК (выберите вариант доставки под пунктом выдачи)');
        }
        // СДЭК курьером: без выбранного тарифа заказ уходил без цены и данных доставки
        // (доставка получалась «бесплатной», заявка в СДЭК не создавалась — заказ 41378).
        if (needsDelivery && String(form.delivery_method_code) === 'cdek_courier' && !form.cdek_delivery_data?.tariff_code) {
            missing.push('тариф СДЭК (выберите вариант доставки курьером под адресом)');
        }
        if (missing.length) {
            await showError(joinMissing(missing));
            return false;
        }
        return true;
    };

    /** Собирает delivery_address без пустых значений. */
    const buildDeliveryAddress = (): Record<string, unknown> => {
        const { form } = deps;
        const addr: Record<string, unknown> = {
            country: form.country_name,
            city: form.city_name,
            address: form.delivery_address,
        };
        // id гео из селектов — для правил бесплатной доставки на бэкенде.
        // Проверяем на null/undefined, а не на truthy: id = 0 валиден (Россия).
        if (form.country_id !== null && form.country_id !== undefined) addr.country_id = form.country_id;
        if (form.city_id !== null && form.city_id !== undefined) addr.city_id = form.city_id;
        // «Номер квартиры» уходит в легаси-ключ entrance (order_addresses.entrance).
        if (form.entrance) addr.entrance = form.entrance;
        if (form.floor) addr.floor = form.floor;
        if (form.buyer_comment) addr.buyer_comment = form.buyer_comment;
        return addr;
    };

    /** Финальный payload для POST /public/orders. */
    const buildPayload = (): CheckoutPayload => {
        const { form } = deps;
        const payload: CheckoutPayload = {
            privacy_policy_accepted: form.privacy_policy_accepted,
            personal_data_consent: form.personal_data_consent,
            oferta_accepted: form.oferta_accepted,
            subscribed_to_newsletter: form.subscribed_to_newsletter,
            promo_code: form.promo_code || undefined,
            gift_card_code: form.gift_card_code || undefined,
            items: cartStore.getCartForCheckout(),
            // Контактные данные «заказчика» и «получателя» сейчас совпадают —
            // оставляем оба ключа, чтобы бэк собрал и order.email, и
            // order_addresses.recipient_* за один проход.
            user: { ...form.user },
            recipient: { ...form.user },
        };

        if (form.payment_method) {
            payload.payment_method = form.payment_method;
        }

        // Электронная подарочная карта ничего не везёт: адрес и данные доставки в заказ не отправляем,
        // карта уходит на почту после оплаты. Для пластика и обычных товаров всё как раньше.
        if (cartStore.requiresDelivery) {
            payload.delivery_address = buildDeliveryAddress();

            if (form.delivery_method_name) {
                payload.delivery_method = { name: form.delivery_method_name };
            }

            // Яндекс.Доставка: передаём выбранный тариф
            if (form.yandex_offer) {
                payload.yandex_offer = form.yandex_offer.offer_id;
                payload.delivery_data = form.yandex_delivery_data ?? undefined;
            }

            if (form.cdek_delivery_data) {
                payload.delivery_data = form.cdek_delivery_data;
            }

            if (form.pochta_delivery_data) {
                payload.delivery_data = form.pochta_delivery_data;
            }

            // Яндекс.Доставка (ПВЗ): передаём выбранный пункт выдачи.
            if (form.pvz_code) {
                payload.pvz_code = form.pvz_code;
                if (form.pvz_address) {
                    payload.pvz_address = form.pvz_address;
                }
            }
        }

        // Сертификат — собираем данные для отправки получателю.
        // Для гостя fallback'ом используем email/телефон из самой формы:
        // у неавторизованного покупателя нет authStore.user.
        if (cartStore.hasGiftCertificateInCart) {
            const u = authUser();
            payload.gift_card_data = giftCardPurchaseStore.getDataForAPI(
                u?.email || form.user.email,
                u?.profile?.phone || form.user.phone,
            );
        }

        // Акции (мультиакционная/стекируемая модель): в заказ уходит массив
        // promotions[] — по одному элементу на каждую применённую акцию.
        if (promotionStore.hasPromotion) {
            payload.promotions = promotionStore.getDataForOrder().promotions;

            // Промокод несовместим с набором, если хотя бы одна применённая акция
            // запрещает промокоды (агрегированный вердикт — зеркалит серверную
            // валидацию). Иначе промокод и подарки сосуществуют.
            if (!promotionStore.allowPromoCodes) {
                delete payload.promo_code;
            }
        }

        return payload;
    };

    // Бэк (Laravel) отдаёт сообщения валидации по-английски, напр.
    // «The user.email field must be a valid email address.» Переводим самые
    // частые формулировки на русский; всё незнакомое оставляем как есть.
    const translateMessage = (msg: unknown): string => {
        const value = typeof msg === 'string'
            ? msg
            : msg && typeof msg === 'object' && 'message' in msg && typeof msg.message === 'string'
                ? msg.message
                : '';
        const m = value.trim();
        if (!m) return m;
        if (/valid email address/i.test(m)) return 'Введите корректный email';
        if (/email .*(required|обязательн)/i.test(m) || /(required|обязательн).* email/i.test(m)) {
            return 'Укажите email — на него отправим чек и ссылку на заказ';
        }
        if (/\bfield is required\b/i.test(m)) return 'Заполните все обязательные поля';
        return m;
    };

    /** Есть ли в ответе бэка ошибка валидации по email-полю. */
    const hasEmailError = (errPayload: any): boolean => {
        const errs = errPayload?.errors;
        if (errs && typeof errs === 'object') {
            if (Object.keys(errs).some((k) => /(^|\.)email$/i.test(k))) return true;
        }
        return /valid email address/i.test(errPayload?.message ?? '');
    };

    /** Парсит ответ бэка в человеко-читаемое сообщение. */
    const extractErrorMessage = (errPayload: any, fallback: string): string => {
        if (errPayload?.errors && typeof errPayload.errors === 'object') {
            const messages = Object.values(errPayload.errors).flat() as string[];
            if (messages.length && messages[0]) return translateMessage(messages[0]);
        }
        if (errPayload?.message) return translateMessage(errPayload.message);
        return fallback;
    };

    /**
     * Главная функция. Возвращает результат, чтобы вызывающая сторона решила,
     * куда вести юзера (как правило — это `/orders/{view_token}`).
     */
    const submit = async (): Promise<CheckoutResult> => {
        // Блокируем повторный клик сразу, ещё до асинхронной валидации и
        // refreshPrices(). Иначе два быстрых клика успевают параллельно
        // отправить POST /public/orders и создать два одинаковых заказа.
        if (isLoading.value) return { success: false };

        isLoading.value = true;

        try {
        submitError.value = '';

        if (!deps.form.privacy_policy_accepted || !deps.form.personal_data_consent || !deps.form.oferta_accepted) {
            await showError('Подтвердите политику конфиденциальности, обработку персональных данных и оферту.');
            return { success: false };
        }

        // 1. Данные сертификата (если он в корзине)
        if (cartStore.hasGiftCertificateInCart) {
            if (!deps.validateGiftCardData()) {
                deps.getGiftCardDataEl()?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                });
                return { success: false };
            }
        }

        // 2. Телефон
        if (!validatePhone()) return { success: false };

        // 3. Email (обязателен для гостя, на него уходит чек/ссылка на заказ)
        if (!await validateEmail()) return { success: false };

        // 4. Обязательные поля
        if (!await validateRequired()) return { success: false };

        // 5. Акция: если есть подарки с вариантами — должны быть выбраны
        if (promotionStore.hasPromotion && !promotionStore.isGiftSelectionComplete) {
            await showError('Пожалуйста, выберите вариант для подарка по акции');
            await scrollTo('.cart__promotion');
            return { success: false };
        }

        // 6. Освежим цены в корзине перед оформлением — на случай если юзер
        // долго сидел на /checkout и за это время на бэке поменялась скидка.
        // Если цена реально изменилась, показываем ошибку и просим клиента
        // пересмотреть итог. Сервер также толерантен к «лишней» цене,
        // но мы хотим, чтобы юзер увидел реальную сумму ДО клика: например, акция
        // закончилась, пока покупатель заполнял форму.
        const shownTotal = cartStore.total;
        const { removed } = await cartStore.recalculatePrices();
        if (removed > 0) {
            await showError('Часть товаров закончилась, мы убрали их из корзины. Проверьте состав и сумму заказа и нажмите «Оформить» ещё раз.');
            return { success: false };
        }
        if (cartStore.total > shownTotal + 0.01) {
            await showError('Цены или скидки изменились, и сумма заказа стала больше. Проверьте новый итог и нажмите «Оформить» ещё раз.');
            return { success: false };
        }

        // 7. POST на единый публичный endpoint /public/orders.
        const body = buildPayload();
        const { data, error } = await useApi<{ success: boolean; order: { id: number; view_token: string } }>(
            '/public/orders',
            {
                body,
                headers: { 'Idempotency-Key': getCheckoutIdempotencyKey() },
            },
            '',
            'POST',
        );
        if (data.value?.success === true) {
            if (authStore.isAuthenticated) {
                // Read persisted values, including an idempotent retry of a previous order.
                await authStore.checkAuth();
            }

            // Запоминаем состав оформленного заказа: если после оплаты браузер поднимет эту же
            // корзину, она не должна уйти на сервер как «брошенная».
            cartStore.markCartOrdered();
            // setEmptyCart внутри уже чистит promotion + giftCardPayment + giftCardPurchase.
            cartStore.setEmptyCart();
            return {
                success: true,
                viewToken: data.value.order?.view_token ?? null,
                orderId: data.value.order?.id ?? null,
            };
        }

        const payload: any = (error.value as any)?.data ?? data.value;

        // Если бэк забраковал именно email — показываем ошибку прямо у поля
        // (для гостя оно видно), нормальной русской формулировкой вместо
        // «The user.email field must be a valid email address.».
        if (!authStore.isAuthenticated && hasEmailError(payload)) {
            const emailMsg = 'Введите корректный email';
            deps.setEmailError(emailMsg);
            deps.getUserEl()?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (process.dev) console.error('Order error:', error.value ?? data.value);
            return { success: false, error: emailMsg };
        }

        const message = extractErrorMessage(payload, 'Не удалось оформить заказ');
        await showError(message);
        if (process.dev) console.error('Order error:', error.value ?? data.value);
        return { success: false, error: message };
        } finally {
            isLoading.value = false;
        }
    };

    return {
        isLoading,
        submitError,
        showError,
        submit,
    };
}
