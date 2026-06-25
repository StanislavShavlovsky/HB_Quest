import { PORTRAITS } from './assets'

export type FriendGroup = 'family' | 'local' | 'distant'

export type Friend = {
  id: string
  name: string
  group: FriendGroup
  role: string
  rarity: string
  power: number
  speed: number
  charisma: number
  elixir: number
  ability: string
  color: string
  emoji: string
  portrait: string
  review: string
  bio: string
}

export const villain = {
  id: 'villain',
  name: 'Архивариус',
  title: 'Хранитель стёртых дат',
  portrait: PORTRAITS.villain,
  color: '#c41e3a',
}

export const hero = {
  id: 'nikita',
  name: 'Никита',
  portrait: PORTRAITS.nikita,
  color: '#8b949e',
}

export const friends: Friend[] = [
  {
    id: 'vika',
    name: 'Вика',
    group: 'family',
    role: 'Сестра · ключ к архиву',
    rarity: 'Легендарная',
    power: 72,
    speed: 88,
    charisma: 95,
    elixir: 3,
    ability: 'Восстанавливает связь и лечит базу.',
    color: '#e8a0c8',
    emoji: '🌸',
    portrait: PORTRAITS.vika,
    bio: 'Сестра Никиты. Первая увидела, что 26 июня стёрли из календаря.',
    review: 'Никита — человек, который держит семью вместе, даже когда дата исчезла.',
  },
  {
    id: 'stas',
    name: 'Стас',
    group: 'distant',
    role: 'Сигнал из другого города',
    rarity: 'Легендарная',
    power: 86,
    speed: 76,
    charisma: 91,
    elixir: 4,
    ability: 'Рывок и первый удар x2.',
    color: '#7ec8ff',
    emoji: '⚡',
    portrait: PORTRAITS.stas,
    bio: 'Друг из другого города. Ловит частоты, которые Архивариус пытается заглушить.',
    review: 'Надёжный на дистанции. Не теряет темп даже в тумане.',
  },
  {
    id: 'polina',
    name: 'Полина',
    group: 'local',
    role: 'Навигатор коридоров',
    rarity: 'Эпическая',
    power: 81,
    speed: 70,
    charisma: 89,
    elixir: 5,
    ability: 'Тяжёлый прорыв через стены.',
    color: '#d4a853',
    emoji: '🗺️',
    portrait: PORTRAITS.polina,
    bio: 'Одноклассница. Знает скрытые маршруты между зонами.',
    review: 'Умеет находить выход, когда кажется, что его нет.',
  },
  {
    id: 'egor-m',
    name: 'Егор М',
    group: 'distant',
    role: 'Тактик дальней связи',
    rarity: 'Редкая',
    power: 84,
    speed: 68,
    charisma: 80,
    elixir: 3,
    ability: 'Щит на 8 секунд.',
    color: '#7cb87c',
    emoji: '🛡️',
    portrait: PORTRAITS['egor-m'],
    bio: 'Друг из другого города. Держит оборону канала.',
    review: 'Спокойный, но в нужный момент — железный.',
  },
  {
    id: 'egor',
    name: 'Егор',
    group: 'local',
    role: 'Штурмовик арены',
    rarity: 'Редкая',
    power: 88,
    speed: 74,
    charisma: 86,
    elixir: 4,
    ability: 'Крит по башне скуки.',
    color: '#e8945a',
    emoji: '🔥',
    portrait: PORTRAITS.egor,
    bio: 'Одноклассник. Главный урон по фантомам Архивариуса.',
    review: 'Смешной, но когда надо — попадает точно в цель.',
  },
  {
    id: 'sergey',
    name: 'Сергей',
    group: 'distant',
    role: 'Инженер канала',
    rarity: 'Эпическая',
    power: 79,
    speed: 66,
    charisma: 82,
    elixir: 3,
    ability: 'Чинит базу, отражает удар.',
    color: '#9d9bff',
    emoji: '🔧',
    portrait: PORTRAITS.sergey,
    bio: 'Друг из другого города. Чинит то, что ломает Архивариус.',
    review: 'Тихий герой связи. Без него финал не случился бы.',
  },
  {
    id: 'masha',
    name: 'Маша',
    group: 'local',
    role: 'Свет в тумане',
    rarity: 'Легендарная',
    power: 78,
    speed: 90,
    charisma: 97,
    elixir: 3,
    ability: 'Зажигает свечи-путеводители.',
    color: '#ff758f',
    emoji: '✨',
    portrait: PORTRAITS.masha,
    bio: 'Одноклассница. Освещает коридоры памяти.',
    review: 'Праздник начинается с её смеха — это факт.',
  },
  {
    id: 'andrey',
    name: 'Андрей',
    group: 'local',
    role: 'Командир Object 26-06',
    rarity: 'Секретная',
    power: 93,
    speed: 62,
    charisma: 83,
    elixir: 6,
    ability: 'Открывает ангар.',
    color: '#7fffb2',
    emoji: '🎖️',
    portrait: PORTRAITS.andrey,
    bio: 'Одноклассник. Выдаёт броню перед танковым боем.',
    review: 'Тяжёлая артиллерия дружбы. Уважение.',
  },
]

export function getFriend(id: string) {
  return friends.find((f) => f.id === id)
}

export function getPortraitForSpeaker(name: string): string {
  const map: Record<string, string> = {
    Никита: PORTRAITS.nikita,
    Вика: PORTRAITS.vika,
    Стас: PORTRAITS.stas,
    Полина: PORTRAITS.polina,
    'Егор М': PORTRAITS['egor-m'],
    Егор: PORTRAITS.egor,
    Сергей: PORTRAITS.sergey,
    Маша: PORTRAITS.masha,
    Андрей: PORTRAITS.andrey,
    '???': PORTRAITS.unknown,
    Архивариус: PORTRAITS.villain,
  }
  return map[name] ?? PORTRAITS.nikita
}
