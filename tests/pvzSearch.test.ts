import { describe, expect, it } from 'vitest';
import { matchesPvzSearch, normalizePvzText } from '../utils/pvzSearch';

const name = 'Пункт выдачи заказов Яндекс Маркета';
const address = 'Химки улица Бабакина 4А';

describe('поиск пункта выдачи', () => {
    it('находит адрес при любой записи запроса', () => {
        for (const query of [
            'бабакина 4а',
            'Бабакина, 4а',
            'бабакина 4a', // латинская «a»
            'БАБАКИНА 4А',
            'ул бабакина 4а',
            '4а бабакина',
            'бабакина',
            'химки бабакина',
        ]) {
            expect(matchesPvzSearch(query, name, address), query).toBe(true);
        }
    });

    it('не находит чужой адрес', () => {
        expect(matchesPvzSearch('бабакина 5', name, address)).toBe(false);
        expect(matchesPvzSearch('мцыри', name, address)).toBe(false);
        expect(matchesPvzSearch('бабакина 4б', name, address)).toBe(false);
    });

    it('ищет и по названию пункта', () => {
        expect(matchesPvzSearch('маркета', name, address)).toBe(true);
    });

    it('пустой запрос подходит всем', () => {
        expect(matchesPvzSearch('', name, address)).toBe(true);
        expect(matchesPvzSearch('  ,  ', name, address)).toBe(true);
    });

    it('«ё» и «е», латиница и кириллица считаются одинаково', () => {
        expect(normalizePvzText('Берёзовая')).toBe(normalizePvzText('березовая'));
        expect(normalizePvzText('Kaфe')).toBe(normalizePvzText('Кафе')); // латинские K, a, e
    });
});
