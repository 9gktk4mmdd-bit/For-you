export const FLOWERS = [
  {
    id: 'rose',
    label: 'Роза',
    emoji: '🌹',
    file: 'rose.mp4',
    page: 'index.html',
    cycle: 15,
    blurb: 'Та, с которой всё началось. Шесть ярусов лепестков, а в золотой серединке — русские буквы.',
    aliases: ['роза', 'розу', 'розы', 'розой', 'розе', 'rose']
  },
  {
    id: 'sunflower',
    label: 'Подсолнух',
    emoji: '🌻',
    file: 'sunflower.mp4',
    page: 'garden/sunflower.html',
    cycle: 20,
    blurb: 'Вырастает из семени, поворачивает голову к свету. Внешнее кольцо — случайные латинские буквы, внутренний круг — русские.',
    aliases: ['подсолнух', 'подсолнуха', 'подсолнухи', 'подсолнушек', 'sunflower']
  },
  {
    id: 'lotus',
    label: 'Лотос',
    emoji: '🪷',
    file: 'lotus.mp4',
    page: 'garden/lotus.html',
    cycle: 21,
    blurb: 'Поднимается над тёмной водой, раскрывается кольцами. Сердцевина с русскими буквами распускается вместе с цветком.',
    aliases: ['лотос', 'лотоса', 'лотосы', 'lotus']
  },
  {
    id: 'lavender',
    label: 'Лаванда',
    emoji: '💜',
    file: 'lavender.mp4',
    page: 'garden/lavender.html',
    cycle: 20,
    blurb: 'Целое поле: волны колосков, светлячки, бабочки и тёплый сумеречный ветер.',
    aliases: ['лаванда', 'лаванду', 'лаванды', 'лаванде', 'lavender']
  },
  {
    id: 'tulip',
    label: 'Тюльпаны',
    emoji: '🌷',
    file: 'tulip.mp4',
    page: 'garden/tulip.html',
    cycle: 20,
    blurb: 'Пять чашечек на одном дыхании: раскрываются, кланяются и рассыпаются в сумерки.',
    aliases: ['тюльпан', 'тюльпаны', 'тюльпана', 'тюльпанов', 'тюльпанах', 'tulip', 'tulips']
  }
];

export const BY_ID = new Map(FLOWERS.map(flower => [flower.id, flower]));

export const WELCOME_TITLE = 'для тебя:';

export const WELCOME_TEXT =
  '<b>для тебя:</b>\n\n' +
  'Пять цветов выросли из букв, света и времени. Нажми на кнопку — и выбранный цветок распустится прямо в чате.\n\n' +
  '<i>Каждая анимация идёт по кругу: семя → рост → цветение → распад → возвращение.</i>';

export const HELP_TEXT =
  '<b>Как пользоваться садом</b>\n\n' +
  '• Нажимай кнопки под сообщением — покажу выбранный цветок.\n' +
  '• /start — открыть сад заново.\n' +
  '• /app — открыть сад как приложение.\n' +
  '• /random — один случайный цветок.\n' +
  '• /help — эта памятка.\n\n' +
  'Можно просто написать название: «роза», «подсолнух», «лотос», «лаванда», «тюльпаны».';

export function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim();
}

export function findFlowerByText(value) {
  const text = normalizeText(value);
  if (!text) return null;
  for (const flower of FLOWERS) {
    for (const alias of flower.aliases) {
      if (text === alias || text.includes(alias)) return flower;
    }
  }
  return null;
}

export function randomFlowerId(exceptId) {
  const pool = exceptId ? FLOWERS.filter(flower => flower.id !== exceptId) : FLOWERS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function flowerKeyboard(activeId) {
  const rows = [];
  for (let i = 0; i < FLOWERS.length; i += 2) {
    rows.push(FLOWERS.slice(i, i + 2).map(flower => ({
      text: (flower.id === activeId ? '• ' : '') + flower.emoji + ' ' + flower.label,
      callback_data: 'flower:' + flower.id
    })));
  }
  rows.push([{ text: '🎲 Случайный цветок', callback_data: 'flower:random' }]);
  return { inline_keyboard: rows };
}
