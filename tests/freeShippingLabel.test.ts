import { describe, expect, it } from 'vitest';
import { freeShippingReachedText, freeShippingTitle } from '../utils/freeShippingLabel';

const option = (service: string, delivery_type: string, remaining = 0) => ({ service, delivery_type, remaining });

describe('подписи бесплатной доставки в корзине', () => {
    it('до первого порога считает до пункта выдачи', () => {
        const list = [option('yandex', 'pickup', 500), option('cdek', 'pickup', 500), option('cdek', 'courier', 3900)];
        expect(freeShippingTitle({ remaining: 500 }, list)).toBe('До бесплатной доставки в пункт выдачи осталось');
        expect(freeShippingReachedText([])).toBe('');
    });

    it('после порога пункта выдачи считает до курьера и говорит, что пункт уже бесплатный', () => {
        const list = [option('yandex', 'courier', 2000), option('cdek', 'courier', 2000)];
        expect(freeShippingTitle({ remaining: 2000 }, list)).toBe('До бесплатной доставки курьером осталось');
        expect(freeShippingReachedText([option('yandex', 'pickup'), option('cdek', 'pickup')]))
            .toBe('Доставка в пункт выдачи СДЭК и Яндекс.Доставки уже бесплатная');
        expect(freeShippingReachedText([option('yandex', 'pickup')]))
            .toBe('Доставка в пункт выдачи Яндекс.Доставки уже бесплатная');
    });

    it('без вида доставки оставляет общую подпись', () => {
        expect(freeShippingTitle({ remaining: 100 }, [])).toBe('До бесплатной доставки осталось');
        expect(freeShippingTitle({ remaining: 100 }, [option('cdek', 'pickup', 100), option('cdek', 'courier', 100)]))
            .toBe('До бесплатной доставки осталось');
    });
});
