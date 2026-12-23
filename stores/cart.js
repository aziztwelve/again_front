import { defineStore, skipHydrate } from 'pinia';
import { v4 as uuidv4 } from 'uuid';
import { GIFT_CERTIFICATE } from "~/constants/index.js";
import { useGiftCardPaymentStore } from './giftCardPayment';
import { useGiftCardPurchaseStore } from './giftCardPurchase';
import { usePromotionStore } from './promotion';
import { buildPromoValidateQuery, cartCompositionKey, splitUnitDiscount } from '~/utils/cartPricing';

export const useCartStore = defineStore('cartStore', () => {
    const quantity = ref(0);
    const subtotal = ref(0);
    const total = ref(0);
    const sale = ref(0);
    const cart = useLocalStorage('cart', []);

    // Данные промокода
    const promoCode = ref('');
    const promoData = ref(null);
    const promoMessage = ref('');
    const promoClass = ref('');
    const promoType = ref('');
    const promoDiscount = ref(0);
    const regularDiscount = ref(0);

    // Ступенчатые акции («3 товара — 10%»): скидка в сумме и состояние ступеней для показа.
    const tierDiscount = ref(0);
    const tieredPromotions = ref([]);

    // ========================================
    // COMPUTED
    // ========================================

    const hasGiftCertificateInCart = computed(() => {
        return cart.value.some(item => item.name === GIFT_CERTIFICATE);
    });

    // В корзине только электронные сертификаты: везти нечего, адрес и доставка не нужны,
    // карта уходит на почту после оплаты. Пластиковая карта или любой обычный товар
    // возвращают доставку (тип карты выбирается в модалке «Данные подарочной карты»).
    const isElectronicGiftCardOnly = computed(() => {
        if (!cart.value.length) return false;
        if (!cart.value.every(item => item.name === GIFT_CERTIFICATE)) return false;

        return useGiftCardPurchaseStore().purchaseData.type === 'electronic';
    });

    const requiresDelivery = computed(() => !isElectronicGiftCardOnly.value);

    // ========================================
    // МЕТОДЫ
    // ========================================

    const init = () => {
        countInCart();
        countCartTotal();

        // Проверяем акции после пересчёта корзины
        if (cart.value.length > 0 && total.value > 0) {
            const promotionStore = usePromotionStore();
            promotionStore.checkApplicable(cart.value, total.value, !!promoCode.value);
        }

        if (cart.value.length > 0) scheduleRecalculation();
    }

    /** Состояние, для которого считались цены: по нему отбрасываем устаревшие ответы сервера. */
    const pricingKey = () => `${cartCompositionKey(cart.value)}#${promoCode.value}`;

    // useFetch переиспользует запрос с тем же адресом и телом вместе со старым заголовком авторизации:
    // после входа в аккаунт та же корзина получила бы гостевые цены. Поэтому ключ каждый раз новый.
    let pricingRequestId = 0;
    const requestPricing = (url, options = {}, method = 'GET') =>
        useApi(url, { ...options, key: `cart-pricing-${++pricingRequestId}` }, '', method);

    /** Цены корзины с промокодом: ответ передаётся в applyPromoToCart. */
    const validatePromoCode = (code) =>
        requestPricing(`/promo-codes/validate?${buildPromoValidateQuery(code, cart.value)}`);

    /** Цена выбранного варианта: её предпочитают итог корзины и заказ. */
    const setVariantPrice = (item, price, oldPrice) => {
        if (!item.selected_variant || item.product_variant_id !== item.selected_variant.id) return false;
        const changed = Math.abs((parseFloat(item.selected_variant.price) || 0) - price) > 0.01;
        if (changed) item.selected_variant.price = price;
        item.selected_variant.old_price = oldPrice;
        return changed;
    };

    const addToCart = async (product, quantity = 1, variant = null, color = null) => {
        let item = cart.value.find((item) => item.id === product.id);
        if (variant && color) {
            item = cart.value.find((item) => {
                return item.id === product.id
                    && item.product_variant_id === variant.id
                    && item.color_id === color.id;
            });
        } else {
            if (variant) {
                item = cart.value.find((item) => item.id === product.product_variant_id);
            }
            if (color) {
                item = cart.value.find((item) => item.id === product.product_variant_id);
            }
        }

        if (item) {
            if (item.quantity) {
                item.quantity += quantity;
            }
        } else {
            cart.value.push({
                ...product,
                item_key: uuidv4(),
                quantity: quantity,
                color_id: color ? color.id : null,
                product_variant_id: variant ? variant.id : null,
                selected_color: color,
                selected_variant: variant
            });
        }

        countCartTotal();
        countInCart();

        // 🔧 ОБНОВЛЕНО: Используем giftCardPaymentStore
        if (product.name === GIFT_CERTIFICATE) {
            const giftCardPaymentStore = useGiftCardPaymentStore();
            if (giftCardPaymentStore.giftCardCode) {
                giftCardPaymentStore.removeGiftCard();
                giftCardPaymentStore.giftCardMessage = 'Подарочную карту нельзя использовать для оплаты сертификатов. Карта удалена.';
                giftCardPaymentStore.giftCardClass = 'warning';

                setTimeout(() => {
                    giftCardPaymentStore.giftCardMessage = '';
                    giftCardPaymentStore.giftCardClass = '';
                }, 5000);
            }
        }
    }

    const removeFromCart = async (itemKey) => {
        const item = cart.value.find((item) => item.item_key === itemKey);

        if (item) {
            cart.value = cart.value.filter((item) => item.item_key !== itemKey);

            // 🔧 ОБНОВЛЕНО: Используем giftCardPaymentStore
            const giftCardPaymentStore = useGiftCardPaymentStore();
            if (giftCardPaymentStore.giftCardCode) {
                giftCardPaymentStore.calculateGiftCardAmount(total.value);

                const hasOnlyGiftCertificate = cart.value.length > 0 &&
                    cart.value.every(item => item.name === GIFT_CERTIFICATE);

                if (hasOnlyGiftCertificate) {
                    giftCardPaymentStore.removeGiftCard();
                    giftCardPaymentStore.giftCardMessage = 'Подарочную карту нельзя использовать для оплаты сертификатов';
                    giftCardPaymentStore.giftCardClass = 'warning';
                }
            }

            countInCart();
            countCartTotal();
        }
    }

    const getItemQuantity = (itemKey) => {
        const item = cart.value.find((item) => item.item_key === itemKey);
        return item?.quantity
    }

    const countInCart = () => {
        quantity.value = 0;
        cart.value.forEach((item) => {
            quantity.value += item.quantity ? item.quantity : 1;
        });
    }

    const countCartTotal = () => {
        total.value = 0;
        subtotal.value = 0;
        sale.value = 0;
        promoDiscount.value = 0;
        regularDiscount.value = 0;
        tierDiscount.value = 0;

        cart.value.forEach((item) => {
            const qty = item.quantity ?? 1;

            if (item.promo_code_applied && item.final_price) {
                const finalPrice = parseFloat(item.final_price);
                const originalPrice = parseFloat(item.original_price || item.old_price || item.price);
                const priceAfterDiscount = parseFloat(item.price_after_discount || item.price);

                total.value += qty * finalPrice;
                subtotal.value += qty * originalPrice;

                const unitDiscount = splitUnitDiscount(originalPrice - priceAfterDiscount, item.tier_discount);
                regularDiscount.value += qty * unitDiscount.regular;
                tierDiscount.value += qty * unitDiscount.tier;

                const itemPromoDiscount = item.savings?.promo_savings || 0;
                promoDiscount.value += qty * itemPromoDiscount;

                sale.value += qty * (originalPrice - finalPrice);
            } else {
                let unitPrice = 0;
                let unitOldPrice = 0;

                if (item.selected_variant) {
                    unitPrice = item.selected_variant.price;
                    unitOldPrice = item.selected_variant.old_price ?? item.selected_variant.price;
                } else {
                    unitPrice = item.price;
                    unitOldPrice = item.old_price ?? item.price;
                }

                total.value += qty * unitPrice;
                subtotal.value += qty * unitOldPrice;

                const itemDiscount = unitOldPrice - unitPrice;
                const unitDiscount = splitUnitDiscount(itemDiscount, item.tier_discount);
                regularDiscount.value += qty * unitDiscount.regular;
                tierDiscount.value += qty * unitDiscount.tier;
                sale.value += qty * itemDiscount;
            }
        });

        if (total.value < 0) total.value = 0;
        if (sale.value < 0) sale.value = 0;
        if (promoDiscount.value < 0) promoDiscount.value = 0;
        if (regularDiscount.value < 0) regularDiscount.value = 0;
    }

    const countCartPromocode = (code, type, amount) => {
        if (type === 'percentage') {
            subtotal.value = total.value;
            sale.value = (total.value * (parseFloat(amount) / 100));
            total.value = total.value - sale.value;
        }

        if (type === 'fixed') {
            subtotal.value = total.value;
            sale.value = parseFloat(amount);
            total.value = total.value - parseFloat(amount);
        }

        promoCode.value = code;
    }

    const setCartQuantity = (itemKey, quantity) => {
        const item = cart.value.find((item) => item.item_key === itemKey);
        if (item) {
            item.quantity = quantity;
            countInCart();
            countCartTotal();
        }
    }

    const getCartForCheckout = () => {
        const items = [];

        cart.value.forEach((item) => {
            const price = item.selected_variant?.price ?? item.price;

            items.push({
                product_id: item.id,
                product_variant_id: item.product_variant_id,
                color_id: item.color_id,
                quantity: item.quantity,
                price: price
            });
        });

        return items;
    }

    // Корзина, повторяющая только что оформленный заказ, — не «брошенная». После оплаты
    // (возврат из банка/СБП, перезагрузка страницы) браузер мог поднять прежнюю корзину,
    // и она зеркалилась на сервер как новая: клиентке слали «вы забыли оформить» (заказ 40660).
    // Запоминаем состав оформленного заказа и 3 часа не зеркалим такую корзину.
    const ORDERED_MARK_KEY = 'lastOrderedItems';
    const ORDERED_MARK_TTL_MS = 3 * 60 * 60 * 1000;
    const cartItemKey = (item) =>
        `${item?.id ?? item?.product_id}:${item?.product_variant_id ?? item?.selected_variant?.id ?? 0}`;

    const markCartOrdered = () => {
        try {
            const keys = cart.value.map(cartItemKey);
            if (keys.length) {
                localStorage.setItem(ORDERED_MARK_KEY, JSON.stringify({ at: Date.now(), keys }));
            }
        } catch { /* localStorage недоступен: страховка на бэкенде остаётся */ }
    };

    const isOrderedCart = () => {
        try {
            if (!cart.value.length) return false;
            const mark = JSON.parse(localStorage.getItem(ORDERED_MARK_KEY) || 'null');
            if (!mark || Date.now() - Number(mark.at) > ORDERED_MARK_TTL_MS) return false;
            return cart.value.every((item) => mark.keys.includes(cartItemKey(item)));
        } catch {
            return false;
        }
    };

    const setEmptyCart = async () => {
        cart.value = [];
        quantity.value = 0;
        subtotal.value = 0;
        total.value = 0;
        sale.value = 0;
        promoDiscount.value = 0;
        regularDiscount.value = 0;
        tierDiscount.value = 0;

        promoCode.value = '';
        promoData.value = null;
        promoMessage.value = '';
        promoClass.value = '';
        promoType.value = '';
        tieredPromotions.value = [];

        // 🔧 ОБНОВЛЕНО: Очищаем через stores
        const giftCardPaymentStore = useGiftCardPaymentStore();
        const giftCardPurchaseStore = useGiftCardPurchaseStore();

        giftCardPaymentStore.reset();
        giftCardPurchaseStore.reset();

        // Очищаем store акций
        const promotionStore = usePromotionStore();
        promotionStore.reset();

        localStorage.removeItem('promoCode');
    }

    const applyPromoToCart = (responseData) => {
        const { promo_code, applicable_products, not_applicable_products, message } = responseData;

        if (!promo_code || !applicable_products) {
            console.error('Invalid promo data');
            return false;
        }

        promoCode.value = promo_code.code;
        promoData.value = promo_code;
        tieredPromotions.value = responseData.tiered_promotions || [];

        switch (promo_code.discount_behavior) {
            case 'replace':
                promoMessage.value = 'Промокод заменяет текущие скидки на товарах';
                break;
            case 'stack':
                promoMessage.value = 'Промокод суммируется с другими скидками';
                break;
            case 'skip':
                promoMessage.value = 'Промокод не применяется к товарам, уже участвующим в акциях';
                break;
            default:
                promoMessage.value = message || 'Промокод применен';
        }

        if (not_applicable_products && not_applicable_products.length > 0) {
            promoType.value = 'warning';
            promoClass.value = 'warning';
        } else {
            localStorage.setItem('promoCode', promoCode.value);
            promoType.value = 'success';
            promoClass.value = 'success';
        }

        cart.value.forEach((item) => {
            const foundApplicable = applicable_products.find(
                (product) =>
                    (product.product_id === item.id && !product.variant_id && !item.product_variant_id) ||
                    (product.product_id === item.id && product.variant_id === item.product_variant_id) ||
                    (product.product_id === item.id && product.variant_id === item.selected_variant?.id)
            );

            if (foundApplicable) {
                item.price = parseFloat(foundApplicable.final_price);
                item.final_price = parseFloat(foundApplicable.final_price);
                item.original_price = parseFloat(foundApplicable.original_price);
                item.old_price = parseFloat(foundApplicable.old_price || foundApplicable.original_price);
                item.price_after_discount = parseFloat(foundApplicable.price_after_discount);
                item.savings = foundApplicable.savings;
                item.promo_code_info = foundApplicable.promo_code_info;
                item.promo_code_applied = foundApplicable.promo_code_applied;
                item.discount = foundApplicable.discount;
                item.tier_discount = foundApplicable.tier_discount;
                setVariantPrice(item, item.price_after_discount, item.old_price);
            } else {
                const foundNotApplicable = not_applicable_products?.find(
                    (product) =>
                        (product.product_id === item.id && !product.variant_id && !item.product_variant_id) ||
                        (product.product_id === item.id && product.variant_id === item.product_variant_id) ||
                        (product.product_id === item.id && product.variant_id === item.selected_variant?.id)
                );

                if (foundNotApplicable) {
                    item.final_price = parseFloat(foundNotApplicable.final_price);
                    item.original_price = parseFloat(foundNotApplicable.original_price);
                    item.old_price = parseFloat(foundNotApplicable.old_price || foundNotApplicable.original_price);
                    item.price_after_discount = parseFloat(foundNotApplicable.price_after_discount);
                    item.savings = foundNotApplicable.savings;
                    item.promo_code_applied = false;
                    item.promo_code_info = null;
                    item.discount = foundNotApplicable.discount;
                    item.tier_discount = foundNotApplicable.tier_discount;
                    item.price = item.price_after_discount;
                    setVariantPrice(item, item.price_after_discount, item.old_price);
                }
            }
        });

        countCartTotal();
        return true;
    };

    const removePromoFromCart = () => {
        localStorage.removeItem('promoCode');

        cart.value.forEach((item) => {
            if (item.promo_code_applied) {
                item.final_price = item.price_after_discount || item.price;
                item.price = item.price_after_discount || item.price;
                delete item.promo_code_info;
                delete item.promo_code_applied;
                delete item.savings;
            }
        });

        promoCode.value = '';
        promoData.value = null;
        promoMessage.value = '';
        promoClass.value = '';
        promoType.value = '';

        countCartTotal();
        // Акция, которая не суммируется с промокодом, снова начинает действовать.
        scheduleRecalculation();
    };

    /**
     * Запрашивает у бэка актуальные цены/скидки для товаров в корзине и
     * обновляет item.price/old_price/total_discount в localStorage.
     *
     * Зачем: корзина у нас сугубо локальная (см. useLocalStorage('cart')),
     * поэтому если на бэке поменялась скидка после того, как товар лежал в
     * корзине, у пользователя останется «старая» цена → бэк на чекауте
     * вернёт PRICE_MISMATCH. Вызываем этот метод на /checkout (а также
     * перед сабмитом), чтобы синхронизировать.
     *
     * Цена приходит уже со ступенчатой скидкой акции: она зависит от количества
     * товаров, поэтому метод вызывается и при каждом изменении состава корзины.
     *
     * @param {{ removeUnavailable?: boolean }} options убирать ли из корзины снятые с продажи товары
     * @returns {Promise<{ changed: boolean, removed: number }>}
     *   changed — поменялась ли цена хотя бы у одного товара;
     *   removed — сколько товаров стало недоступно и было удалено из корзины.
     */
    const refreshPrices = async ({ removeUnavailable = true } = {}) => {
        const unchanged = { changed: false, removed: 0 };
        if (!cart.value.length) {
            tieredPromotions.value = [];
            return unchanged;
        }

        const items = cart.value.map((item) => ({
            product_id: item.id,
            product_variant_id: item.product_variant_id ?? null,
            quantity: Number(item.quantity) || 1,
        }));
        const requestedFor = pricingKey();

        try {
            const { data, error } = await requestPricing('/public/cart/refresh-prices', {
                body: {
                    items,
                    has_promo_code: !!promoCode.value || cart.value.some((item) => item.promo_code_applied),
                },
            }, 'POST');

            if (error.value || !data.value?.success) {
                console.warn('[Cart] refreshPrices failed', error.value);
                return unchanged;
            }

            // Пока шёл запрос, корзина или промокод изменились: эти цены уже не про неё.
            if (requestedFor !== pricingKey()) return unchanged;

            const fresh = data.value.items || [];
            const unavailable = new Set();
            let changed = false;

            cart.value.forEach((item) => {
                const match = fresh.find(
                    (f) => f.product_id === item.id
                        && (f.product_variant_id ?? null) === (item.product_variant_id ?? null),
                );

                if (!match || match.available === false) {
                    unavailable.add(item);
                    return;
                }

                if ((item.old_price ?? null) !== match.old_price) {
                    item.old_price = match.old_price;
                    changed = true;
                }

                // Если у товара есть selected_variant — синхронизируем и там,
                // т.к. getCartForCheckout() предпочитает selected_variant.price.
                if (setVariantPrice(item, match.price, match.old_price)) changed = true;

                // Если на товаре висит применённый промокод — НЕ трогаем item.price:
                // её насчитал промокод-эндпоинт.
                if (item.promo_code_applied) return;

                if (Math.abs((parseFloat(item.price) || 0) - match.price) > 0.01) {
                    item.price = match.price;
                    changed = true;
                }

                item.discount_percentage = match.discount_percentage;
                item.total_discount = match.total_discount;
                item.tier_discount = match.tier_discount;
            });

            const removed = removeUnavailable ? unavailable.size : 0;
            if (removed) {
                cart.value = cart.value.filter((item) => !unavailable.has(item));
            }

            tieredPromotions.value = data.value.tiered_promotions || [];
            countCartTotal();
            countInCart();

            return { changed, removed };
        } catch (e) {
            console.warn('[Cart] refreshPrices threw', e);
            return unchanged;
        }
    };

    const getItemInfo = (item) => {
        return {
            hasPromo: item.promo_code_applied || false,
            hasDiscount: item.discount?.has_discount || false,
            finalPrice: item.final_price || item.price,
            originalPrice: item.original_price || item.old_price || item.price,
            savings: item.savings || null,
            promoInfo: item.promo_code_info || null
        };
    };

    // 🔧 НОВОЕ: Метод для получения итога с учётом карты
    const getFinalTotal = () => {
        const giftCardPaymentStore = useGiftCardPaymentStore();
        return giftCardPaymentStore.getFinalTotal(total.value);
    };

    // Скидка промокода зависит от состава корзины: фиксированный номинал делится на весь заказ,
    // а процент считается от цены со ступенчатой скидкой. Поэтому пересчитываем его на сервере,
    // иначе цены на витрине разойдутся с расчётом при оформлении.
    const revalidatePromo = async () => {
        if (!promoCode.value || !cart.value.length) return;

        const requestedFor = pricingKey();
        const { data, error } = await validatePromoCode(promoCode.value);
        if (requestedFor !== pricingKey()) return;

        const status = error.value?.statusCode ?? error.value?.status;
        // 429 — слишком частые запросы, к самому промокоду это не относится.
        if (error.value && status >= 400 && status < 500 && status !== 429) {
            // Промокод больше не подходит к составу корзины. Причину (например, «заказ от 3 000 ₽») показываем.
            const reason = error.value.data?.message || '';
            removePromoFromCart();
            clearTimeout(recalculateTimer);
            await refreshPrices({ removeUnavailable: false });
            if (reason) {
                promoMessage.value = reason;
                promoClass.value = 'error';
            }
            return;
        }
        if (!error.value && data.value?.success) {
            applyPromoToCart(data.value);
        }
    };

    let recalculateTimer = null;

    /** Полный пересчёт цен корзины: скидки товаров, ступенчатые акции, промокод. */
    const recalculatePrices = async (options = {}) => {
        clearTimeout(recalculateTimer);
        const result = await refreshPrices(options);
        await revalidatePromo();
        return result;
    };

    // Сам пересчёт товары из корзины не убирает: это делает только страница оформления.
    const scheduleRecalculation = () => {
        if (!import.meta.client) return;
        clearTimeout(recalculateTimer);
        recalculateTimer = setTimeout(() => recalculatePrices({ removeUnavailable: false }), 300);
    };

    if (import.meta.client) {
        // Вход и выход из аккаунта меняют доступные скидки и акции (сегменты клиентов).
        watch(() => `${cartCompositionKey(cart.value)}#${useAuthStore().token ?? ''}`, scheduleRecalculation);
    }

    return {
        cart: skipHydrate(cart),
        addToCart,
        removeFromCart,
        getItemQuantity,
        setCartQuantity,
        init,
        getCartForCheckout,
        setEmptyCart,
        markCartOrdered,
        isOrderedCart,
        countCartPromocode,
        applyPromoToCart,
        removePromoFromCart,
        refreshPrices,
        recalculatePrices,
        validatePromoCode,
        getItemInfo,
        quantity,
        subtotal,
        total,
        sale,
        promoCode,
        promoData,
        promoClass,
        promoMessage,
        promoType,
        promoDiscount,
        regularDiscount,
        tierDiscount,
        tieredPromotions,
        hasGiftCertificateInCart,
        isElectronicGiftCardOnly,
        requiresDelivery,
        getFinalTotal
    }
});
