import { expect, it } from 'vitest';
import { formatDeliveryTerm } from '../utils/deliveryTerm';

it('days are shown as they are, without an interval', () => {
  expect(formatDeliveryTerm({ days: '5–6 дней', interval: null })).toBe('5–6 дней');
});

it('a Yandex interval reads like the tariff chosen at checkout', () => {
  expect(formatDeliveryTerm({ days: null, interval: { from: '2027-01-18T10:00:00', to: '2027-01-18T16:00:00' } })).toBe('18 января 10:00–16:00');
});

it('no term gives an empty line', () => {
  expect(formatDeliveryTerm({ days: null, interval: null })).toBe('');
  expect(formatDeliveryTerm(null)).toBe('');
});
