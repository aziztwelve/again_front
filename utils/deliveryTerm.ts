/** Срок доставки, выбранный в чекауте: дни у СДЭК и Почты, интервал у Яндекса. */
export interface DeliveryTerm {
  days: string | null;
  interval: { from: string; to: string } | null;
}

export const formatDeliveryDate = (date: string): string => {
  if (!date) return '';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
};

export const formatDeliveryInterval = (interval: { from: string; to: string }): string => {
  const formatTime = (date: string): string => {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  };

  return `${formatTime(interval.from)}–${formatTime(interval.to)}`;
};

/** Та же надпись, что у выбранного тарифа в чекауте: «5–6 дней» или «18 января 10:00–16:00». */
export const formatDeliveryTerm = (term?: DeliveryTerm | null): string => {
  if (term?.days) return term.days;
  return term?.interval ? `${formatDeliveryDate(term.interval.from)} ${formatDeliveryInterval(term.interval)}` : '';
};
