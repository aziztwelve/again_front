/** Общие расчёты корзины. Правила ступенчатой акции — lara_admin/docs/tasks/promotions-tiered-discount.md */

interface CartLine {
    id: number;
    product_variant_id?: number | null;
    selected_variant?: { id: number } | null;
    quantity?: number | null;
}

const variantIdOf = (line: CartLine): number | null => line.selected_variant?.id ?? line.product_variant_id ?? null;
const quantityOf = (line: CartLine): number => Math.max(1, Number(line.quantity) || 1);

/** Состав корзины одной строкой: меняется только вместе с товарами, вариантами и количествами. */
export const cartCompositionKey = (lines: CartLine[]): string =>
    lines.map((line) => `${line.id}:${variantIdOf(line) ?? 0}:${line.quantity ?? 1}`).join('|');

/**
 * Параметры /promo-codes/validate. Один товар может лежать в корзине несколькими строками
 * (разные цвета) — отправляем его один раз с общим количеством.
 */
export const buildPromoValidateQuery = (code: string, lines: CartLine[]): string => {
    const grouped = new Map<string, { id: number; variantId: number | null; quantity: number }>();
    lines.forEach((line) => {
        const variantId = variantIdOf(line);
        const key = `${line.id}:${variantId ?? 0}`;
        const row = grouped.get(key);
        if (row) row.quantity += quantityOf(line);
        else grouped.set(key, { id: line.id, variantId, quantity: quantityOf(line) });
    });

    const params = new URLSearchParams();
    params.append('code', code);
    grouped.forEach(({ id, variantId, quantity }) => {
        if (variantId) params.append(`product_ids[${id}][]`, String(variantId));
        else params.append(`product_ids[${id}]`, '');
        // Количества нужны фиксированному промокоду (номинал делится на заказ) и ступенчатой акции.
        params.append(`quantities[${id}][${variantId ?? 0}]`, String(quantity));
    });
    return params.toString();
};

/** Делит скидку за штуку на скидку по ступенчатой акции и обычную скидку товара. */
export const splitUnitDiscount = (unitDiscount: number, tierDiscount?: number | null) => {
    const total = Math.max(0, unitDiscount);
    const tier = Math.min(total, Math.max(0, Number(tierDiscount) || 0));
    return { tier, regular: total - tier };
};
