import { describe, expect, it } from 'vitest';
import { canAddToCartWithoutVariant } from '../utils/productVariants';

// Заказ 42099: набор с размерами попал в корзину без размера через кнопку «в корзину» в «Избранном».
describe('canAddToCartWithoutVariant', () => {
    it('lets a product without variants go straight to the cart', () => {
        expect(canAddToCartWithoutVariant({ has_variants: false })).toBe(true);
    });

    it('sends a product with sizes to its page to pick one', () => {
        expect(canAddToCartWithoutVariant({ has_variants: true })).toBe(false);
    });

    it('does not guess for an old saved favourite that has no variants information', () => {
        expect(canAddToCartWithoutVariant({})).toBe(false);
        expect(canAddToCartWithoutVariant({ has_variants: null })).toBe(false);
        expect(canAddToCartWithoutVariant(null)).toBe(false);
        expect(canAddToCartWithoutVariant(undefined)).toBe(false);
    });
});
