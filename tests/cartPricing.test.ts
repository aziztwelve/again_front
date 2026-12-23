import { describe, expect, it } from 'vitest';
import { buildPromoValidateQuery, cartCompositionKey, splitUnitDiscount } from '../utils/cartPricing';

describe('buildPromoValidateQuery', () => {
    it('sends one row with the total quantity when a variant lies in the cart in two colours', () => {
        const params = new URLSearchParams(buildPromoValidateQuery('SALE', [
            { id: 1, selected_variant: { id: 5 }, quantity: 2 },
            { id: 1, product_variant_id: 5, quantity: 1 },
            { id: 1, product_variant_id: 6, quantity: 1 },
            { id: 2, quantity: 4 },
        ]));

        expect(params.get('code')).toBe('SALE');
        expect(params.getAll('product_ids[1][]')).toEqual(['5', '6']);
        expect(params.get('quantities[1][5]')).toBe('3');
        expect(params.get('quantities[1][6]')).toBe('1');
        expect(params.getAll('product_ids[2]')).toEqual(['']);
        expect(params.get('quantities[2][0]')).toBe('4');
    });
});

describe('cartCompositionKey', () => {
    it('changes with the quantity but not with the price', () => {
        const line = { id: 1, product_variant_id: 5, quantity: 2, price: 100 };
        expect(cartCompositionKey([{ ...line, price: 90 } as typeof line])).toBe(cartCompositionKey([line]));
        expect(cartCompositionKey([{ ...line, quantity: 3 }])).not.toBe(cartCompositionKey([line]));
    });
});

describe('splitUnitDiscount', () => {
    it('separates the promotion from the product discount', () => {
        expect(splitUnitDiscount(280, 80)).toEqual({ tier: 80, regular: 200 });
        expect(splitUnitDiscount(200, undefined)).toEqual({ tier: 0, regular: 200 });
    });

    it('never shows more than the real discount', () => {
        expect(splitUnitDiscount(50, 80)).toEqual({ tier: 50, regular: 0 });
        expect(splitUnitDiscount(-10, 80)).toEqual({ tier: 0, regular: 0 });
    });
});
