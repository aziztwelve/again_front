/** Подписи к полоске бесплатной доставки в корзине: у пункта выдачи и курьера разные пороги. */

interface DeliveryOption {
    service?: string | null;
    delivery_type?: string | null;
}

const SERVICE_NAMES: Record<string, string> = { cdek: 'СДЭК', yandex: 'Яндекс.Доставки' };

const isPickup = (type?: string | null) => type === 'pickup' || type === 'postamat';

/** Куда считаем остаток: «До бесплатной доставки курьером осталось». */
export function freeShippingTitle(
    progress: { remaining: number } | null,
    progresses: Array<DeliveryOption & { remaining: number }>,
): string {
    const nearest = progresses.filter((item) => item.remaining === progress?.remaining);

    let target = '';
    if (nearest.length && nearest.every((item) => item.delivery_type === 'courier')) target = ' курьером';
    else if (nearest.length && nearest.every((item) => isPickup(item.delivery_type))) target = ' в пункт выдачи';

    return `До бесплатной доставки${target} осталось`;
}

/** Что уже бесплатно при этой сумме; пустая строка – порог пункта выдачи ещё не взят. */
export function freeShippingReachedText(reached: DeliveryOption[]): string {
    const pickup = reached.filter((item) => item.delivery_type === 'pickup');
    if (!pickup.length) return '';

    const names = ['cdek', 'yandex']
        .filter((service) => pickup.some((item) => !item.service || item.service === service))
        .map((service) => SERVICE_NAMES[service]);

    return `Доставка в пункт выдачи ${names.join(' и ')} уже бесплатная`;
}
