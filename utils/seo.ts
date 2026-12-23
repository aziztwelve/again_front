export const SITE_URL = 'https://again8.ru';
export const SITE_NAME = 'AGAIN';

const ENTITIES: Record<string, string> = {
    nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', mdash: '–', ndash: '–', laquo: '«', raquo: '»', hellip: '…',
};

/** HTML в обычный текст для description и разметки. */
export const plainText = (html?: string | null): string => (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .replace(/ ([.,!?;:])/g, '$1')
    .trim();

/** Первые max знаков без обрыва слова. */
export const clipText = (text: string, max = 150): string => {
    if (text.length <= max) return text;
    const cut = text.slice(0, max + 1);
    const space = cut.lastIndexOf(' ');
    return `${cut.slice(0, space > max / 2 ? space : max).replace(/[\s.,:;–-]+$/, '')}…`;
};

type Photo = { alt?: string | null; color?: string | null };

/** Подпись к фото товара: из админки, иначе «Название, цвет, фото N». */
export const photoAlt = (name: string, photo?: Photo | null, index = 0, color?: string | null): string => {
    if (photo?.alt?.trim()) return photo.alt.trim();
    const shade = color ?? photo?.color;
    return [name, shade?.toLowerCase(), index > 0 ? `фото ${index + 1}` : null].filter(Boolean).join(', ');
};

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

/** «25 Мая 2026» → «2026-05-25». */
export const parseRussianDate = (value: string): string | null => {
    const match = value.trim().toLowerCase().match(/^(\d{1,2})\s+([а-яё]+)\s+(\d{4})$/);
    const month = match ? MONTHS.indexOf(match[2]!) + 1 : 0;
    if (!match || !month) return null;
    return `${match[3]}-${String(month).padStart(2, '0')}-${match[1]!.padStart(2, '0')}`;
};

/** JSON-LD для тега script: «<» экранируем, чтобы текст из базы не закрыл тег. */
export const jsonLd = (data: object): string =>
    JSON.stringify({'@context': 'https://schema.org', ...data}).replace(/</g, '\\u003c');

/** Абзац из одного выделенного заголовка («Что внутри») в описании товара – это подзаголовок. */
export const descriptionHeadings = (html: string): string =>
    html.replace(/<p>\s*<strong>([^<]{2,60})<\/strong>\s*<\/p>/g, '<h3>$1</h3>');
