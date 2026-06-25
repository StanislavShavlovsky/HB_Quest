import { PORTRAITS } from './assets'



export type SceneKind = 'menu' | 'cutscene' | 'dialogue' | 'game' | 'boss' | 'gallery' | 'congratulations'



export type ChatMessage = {

  speaker: string

  text: string

  portrait?: string

  mood?: 'normal' | 'shock' | 'whisper' | 'urgent' | 'warm'

  time?: string

  isSystem?: boolean

  isVillain?: boolean

  miniGame?: 'glitch'

}



export type GameId =

  | 'archive_hack'

  | 'date_steal'

  | 'escape'

  | 'signal'

  | 'clash'

  | 'tanks'

  | 'platformer'

  | 'memory'

  | 'rhythm'



export type Scene = {

  id: string

  act: number

  actTitle: string

  kind: SceneKind

  title: string

  subtitle?: string

  chatTitle?: string

  lines?: ChatMessage[]

  game?: GameId

  next: string | null

}



function msg(speaker: string, text: string, mood?: ChatMessage['mood'], time?: string): ChatMessage {

  return { speaker, text, portrait: speaker === 'Система' ? undefined : getPortrait(speaker), mood, time }

}



function villainMsg(
  text: string,
  mood: ChatMessage['mood'] = 'urgent',
  time?: string,
  glitch = false,
): ChatMessage {

  return {
    speaker: 'Архивариус',
    text,
    portrait: PORTRAITS.villain,
    mood,
    time,
    isVillain: true,
    miniGame: glitch ? 'glitch' : undefined,
  }

}



function getPortrait(speaker: string) {

  const m: Record<string, string> = {

    Никита: PORTRAITS.nikita,

    Вика: PORTRAITS.vika,

    Стас: PORTRAITS.stas,

    Полина: PORTRAITS.polina,

    'Егор М': PORTRAITS['egor-m'],

    Егор: PORTRAITS.egor,

    Сергей: PORTRAITS.sergey,

    Маша: PORTRAITS.masha,

    Андрей: PORTRAITS.andrey,

    '???': PORTRAITS.villain,

    Архивариус: PORTRAITS.villain,

  }

  return m[speaker]

}



export const scenes: Record<string, Scene> = {

  menu: { id: 'menu', act: 0, actTitle: '', kind: 'menu', title: 'Дело 26.06', next: 'prelude_intro' },



  prelude_intro: {

    id: 'prelude_intro',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'cutscene',

    title: 'Архив личных дат',

    subtitle: '03:00 · за три дня до пробуждения',

    lines: [

      msg('Система', 'Сектор «Личные календари». Уровень доступа: ЗАПРЕТ.', 'whisper'),

      msg('Архивариус', 'Праздники, которые не успели отметить, — самое слабое место памяти.', 'urgent'),

      msg('Архивариус', '26 июня 2006. Запись ещё цела. Пока.', 'whisper'),

      msg('Система', 'Журнал доступа: попытка №7 за ночь. Следующий шаг — календарное ядро.', 'whisper'),

      msg('Архивариус', 'Сначала сейф. Потом экран. Потом — тишина вместо праздника.', 'urgent'),

    ],

    next: 'prelude_log',

  },



  prelude_log: {

    id: 'prelude_log',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'dialogue',

    chatTitle: 'Архивариус · закрытый канал',

    title: 'Ночной доступ',

    lines: [

      villainMsg('Никита даже не подозревает, что его день рождения — просто строка в архиве.', 'whisper'),

      villainMsg('Сначала взломаю хранилище. Потом выдерну дату из календаря.', 'urgent'),

      villainMsg('Когда 26 июня исчезнет — праздник перестанет существовать.', 'whisper'),

      villainMsg('Начинаю с сейфа. Три уровня защиты. Для меня — формальность.', 'urgent'),

      villainMsg('Узлы, код, сифон — стандартный протокол «Стена». Я проходил его сотни раз.', 'whisper'),

      villainMsg('Перехват частоты, роторный замок, выгрузка ядра — три шага до сейфа.', 'whisper'),

      villainMsg('Никита спит. Друзья не пишут. Идеальный момент, чтобы дата исчезла без свидетелей.', 'urgent'),

    ],

    next: 'vault_intro',

  },



  vault_intro: {

    id: 'vault_intro',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'cutscene',

    title: 'Сейф календаря',

    subtitle: 'Уровень 1 · файрвол',

    lines: [

      msg('Система', 'Обнаружена несанкционированная сессия. Инициализация протокола «Стена».', 'urgent'),

      msg('Архивариус', 'Стена старая. Частоту канала я уже знаю.', 'whisper'),

      msg('Система', 'Фаза 1: перехват сигнала. Фаза 2: роторный замок. Фаза 3: выгрузка ядра.', 'whisper'),

      msg('Архивариус', 'Три минуты — и сейф откроется, как будто его никто не закрывал.', 'urgent'),

    ],

    next: 'vault_hack',

  },



  vault_hack: {

    id: 'vault_hack',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'game',

    title: 'Взлом хранилища',

    game: 'archive_hack',

    next: 'vault_after',

  },



  vault_after: {

    id: 'vault_after',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'cutscene',

    title: 'Сейф открыт',

    lines: [

      msg('Система', 'Критический сбой. Календарное ядро извлечено из защищённого сектора.', 'urgent'),

      msg('Архивариус', 'Первая часть готова. Теперь — сама дата на экране.', 'whisper'),

      msg('Система', 'Внимание: запись «26 июня» всё ещё отображается в пользовательском календаре.', 'urgent'),

      msg('Архивариус', 'Сейчас исправлю. Перехват, досье, протокол удаления.', 'whisper'),

    ],

    next: 'calendar_intro',

  },



  calendar_intro: {

    id: 'calendar_intro',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'cutscene',

    title: 'Экран календаря',

    subtitle: 'Уровень 2 · запись 26.06.2006',

    lines: [

      msg('Система', 'Запись «День рождения · Никита» активна. Статус: сохранена.', 'whisper'),

      msg('Архивариус', 'Осколки, выбор, стирание. Три шага — и июня не будет.', 'urgent'),

      msg('Система', 'Резервная копия синхронизируется каждые 30 секунд. Окно операции сужается.', 'whisper'),

    ],

    next: 'date_steal',

  },



  date_steal: {

    id: 'date_steal',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'game',

    title: 'Кража даты',

    game: 'date_steal',

    next: 'theft_echo',

  },



  theft_echo: {

    id: 'theft_echo',

    act: 0,

    actTitle: 'Пролог — Кража 26.06',

    kind: 'dialogue',

    chatTitle: 'Архивариус · закрытый канал',

    title: 'Операция завершена',

    lines: [

      msg('Система', 'ОШИБКА: запись «26 июня» не найдена в личном архиве.', 'urgent', '03:17'),

      villainMsg('Готово. Красиво. Чисто. Без единого следа в календаре.', 'whisper'),

      villainMsg('26 июня больше не существует — и Никита даже не знает, что его день украли.', 'urgent'),

      villainMsg('Когда он проснётся — пустой слот и «???». Идеальный финал операции.', 'whisper'),

      msg('Система', 'Аномальное сообщение получателю поставлено в очередь: «???»', 'whisper'),

    ],

    next: 'prologue',

  },



  prologue: {

    id: 'prologue',

    act: 1,

    actTitle: 'Глава I — Пустая дата',

    kind: 'cutscene',

    title: '03:17. Календарь мигнул.',

    subtitle: '26 июня 2026 · Никита просыпается',

    lines: [

      msg('Система', 'Обнаружен сбой в личном архиве. Запись «26 июня» отсутствует.', 'whisper', '03:17'),

      msg('Никита', 'Что?.. Вчера день рождения ещё был в телефоне.', 'shock'),

      msg('???', 'Даты стираются, когда о них забывают слишком долго.', 'urgent'),

      msg('Никита', 'Кто это?.. Ладно. Если дату украли — я её верну.', 'normal', '03:19'),

      msg('Система', 'Протокол «Возврат записи» активирован. Нужны ключи воспоминаний.', 'whisper'),

      msg('Никита', 'Тогда соберу их. По одному.', 'urgent'),

    ],

    next: 'vika_chat',

  },



  vika_chat: {

    id: 'vika_chat',

    act: 1,

    actTitle: 'Глава I — Пустая дата',

    kind: 'dialogue',

    title: 'Чат с Викой',

    chatTitle: 'Вика · семейный канал',

    lines: [

      msg('Вика', 'Никита, ты тоже видишь пустой слот 26 июня?', 'urgent', '03:22'),

      msg('Никита', 'Да. И странное сообщение от «???»', 'normal'),

      msg('Вика', 'Это Архивариус. Он не монстр из фильма — он стирает даты, которые люди не успели отпраздновать.', 'whisper'),

      msg('Вика', 'Он разбросал твой день рождения по зонам. Первый коридор — «Бегство». Там стены сжимаются.', 'urgent'),

      villainMsg('Не называй это «бегством». Это мой коридор. Беги — если успеешь.', 'whisper'),

      msg('Вика', 'Не слушай его. Переключай полосы, не врезайся. Я буду на связи.', 'warm'),

      msg('Никита', 'Понял. Иду.', 'normal', '03:24'),

    ],

    next: 'escape_intro',

  },



  escape_intro: {

    id: 'escape_intro',

    act: 2,

    actTitle: 'Глава II — Бегство от реальности',

    kind: 'cutscene',

    title: 'Коридор сжимается',

    lines: [

      msg('Система', 'Зона «Бегство» активирована. Три полосы. Ошибка = потеря фрагмента памяти.', 'urgent'),

      msg('Никита', 'Стены... двигаются. Нужно держать темп.', 'shock'),

    ],

    next: 'escape_game',

  },



  escape_game: {

    id: 'escape_game',

    act: 2,

    actTitle: 'Глава II — Бегство от реальности',

    kind: 'game',

    title: 'Коридор трёх полос',

    game: 'escape',

    next: 'escape_after_chat',

  },



  escape_after_chat: {

    id: 'escape_after_chat',

    act: 2,

    actTitle: 'Глава II — Бегство от реальности',

    kind: 'dialogue',

    chatTitle: 'Вика · семейный канал',

    title: 'После коридора',

    lines: [

      msg('Никита', 'Вышел. На стене — частота 26.06 и шесть имён.', 'normal'),

      msg('Вика', 'Это сигнал от друзей. Архивариус перемешал порядок — придётся восстановить цепочку вручную.', 'whisper'),

      villainMsg('Частота 26.06… смешно. Сигнал всё равно мой.', 'urgent', undefined, true),

      msg('Вика', 'Не торопись, но и не зевай. Таймер уже идёт.', 'urgent'),

      msg('Никита', 'Сейчас разберусь.', 'warm', '03:41'),

    ],

    next: 'signal_intro',

  },



  signal_intro: {

    id: 'signal_intro',

    act: 3,

    actTitle: 'Глава III — След сигнала',

    kind: 'cutscene',

    title: 'Частота 26.06',

    lines: [

      msg('Система', 'Обнаружен зашифрованный сигнал. Узлы перемешаны.', 'whisper'),

      msg('Никита', 'Восемь друзей... сначала запомню комбинацию, потом найду их в перемешанной сетке.', 'normal'),

    ],

    next: 'signal_game',

  },



  signal_game: {

    id: 'signal_game',

    act: 3,

    actTitle: 'Глава III — След сигнала',

    kind: 'game',

    title: 'Расшифровка сигнала',

    game: 'signal',

    next: 'signal_after_chat',

  },



  signal_after_chat: {

    id: 'signal_after_chat',

    act: 3,

    actTitle: 'Глава III — След сигнала',

    kind: 'dialogue',

    chatTitle: 'Гении Сухого',

    title: 'Канал открыт',

    lines: [

      msg('Полина', 'Слышишь нас? Сигнал прошёл!', 'urgent'),

      msg('Егор', 'На арене Архивариус поставил башню из чужих воспоминаний.', 'normal'),

      villainMsg('Башня скуки ждёт. Друзья на поле — а ты без эликсира?', 'whisper'),

      msg('Маша', 'Мы уже на связи. Не дай им добраться до твоей базы — это же ТВОЙ день.', 'warm'),

      msg('Никита', 'Clash of Friends. Вы на поле — я прикрываю.', 'normal'),

    ],

    next: 'local_chat',

  },



  local_chat: {

    id: 'local_chat',

    act: 4,

    actTitle: 'Глава IV — Арена памяти',

    kind: 'dialogue',

    chatTitle: 'Гении Сухого',

    title: 'Перед ареной',

    lines: [

      msg('Полина', 'Карты — это мы. Эликсир копится сам, главное — не паникуй.', 'whisper'),

      msg('Егор', 'Выставляй нас на мост — мы сами знаем, как выглядим 😄', 'warm'),

      msg('Маша', 'Если башня скуки упадёт — откроется следующий сектор.', 'normal'),

      villainMsg('Копи эликсир. Паника — мой лучший союзник.', 'urgent'),

      msg('Никита', 'Поехали.', 'normal'),

    ],

    next: 'clash_game',

  },



  clash_game: {

    id: 'clash_game',

    act: 4,

    actTitle: 'Глава IV — Арена памяти',

    kind: 'game',

    title: 'Clash of Friends',

    game: 'clash',

    next: 'clash_after_chat',

  },



  clash_after_chat: {

    id: 'clash_after_chat',

    act: 4,

    actTitle: 'Глава IV — Арена памяти',

    kind: 'dialogue',

    chatTitle: 'Андрей · личные',

    title: 'После арены',

    lines: [

      msg('Андрей', 'Вижу дым на радаре. Ты пробился — уважаю.', 'normal'),

      villainMsg('Башня пала? В тумане я сильнее.', 'whisper'),

      msg('Никита', 'Башня скуки легла. Что дальше?', 'normal'),

      msg('Андрей', 'Туман. Только тяжёлая техника. Object 26-06.', 'urgent'),

      msg('Андрей', 'Три танка-охранника. Сбей всех — получишь ключ к коридорам.', 'whisper'),

      msg('Никита', 'Принял, командир.', 'warm'),

    ],

    next: 'andrey_chat',

  },



  andrey_chat: {

    id: 'andrey_chat',

    act: 5,

    actTitle: 'Глава V — Туман и сталь',

    kind: 'dialogue',

    chatTitle: 'Андрей · личные',

    title: 'Object 26-06',

    lines: [

      msg('Андрей', 'Броня из поздравлений, которых ещё не успели сказать.', 'whisper'),

      villainMsg('Object 26-06… старый металл. Не спасёт.', 'urgent'),

      msg('Андрей', 'WASD — движение, мышь — прицел, ЛКМ — выстрел. Фокус на канвас.', 'normal'),

      msg('Никита', 'Уже в ангаре.', 'normal'),

    ],

    next: 'tank_game',

  },



  tank_game: {

    id: 'tank_game',

    act: 5,

    actTitle: 'Глава V — Туман и сталь',

    kind: 'game',

    title: 'Бой в тумане',

    game: 'tanks',

    next: 'tank_after_chat',

  },



  tank_after_chat: {

    id: 'tank_after_chat',

    act: 5,

    actTitle: 'Глава V — Туман и сталь',

    kind: 'dialogue',

    chatTitle: 'Гении Сухого',

    title: 'После боя',

    lines: [

      msg('Маша', 'Туман рассеялся! В коридорах памяти зажглись свечи — но они разлетелись.', 'warm'),

      villainMsg('Свечи снова разлетелись. Коридор не прощает ошибок.', 'whisper', undefined, true),

      msg('Полина', 'Там платформы, как в старых играх. Только прыжок — бег сам.', 'whisper'),

      msg('Егор', 'Собери четыре свечи и доберись до двери. На шипах не прощают — откат и минус свеча.', 'normal'),

      msg('Никита', 'Иду в коридор.', 'normal'),

    ],

    next: 'corridor_intro',

  },



  corridor_intro: {

    id: 'corridor_intro',

    act: 6,

    actTitle: 'Глава VI — Коридоры памяти',

    kind: 'cutscene',

    title: 'Свечи в темноте',

    lines: [

      msg('Система', 'Сектор «Коридор». Авто-бег. Space — прыжок.', 'urgent'),

      msg('Никита', 'Похоже на Geometry Dash... только мрачнее. Ладно.', 'normal'),

    ],

    next: 'platformer_game',

  },



  platformer_game: {

    id: 'platformer_game',

    act: 6,

    actTitle: 'Глава VI — Коридоры памяти',

    kind: 'game',

    title: 'Коридор платформ',

    game: 'platformer',

    next: 'platformer_after_chat',

  },



  platformer_after_chat: {

    id: 'platformer_after_chat',

    act: 6,

    actTitle: 'Глава VI — Коридоры памяти',

    kind: 'dialogue',

    chatTitle: 'Вика · семейный канал',

    title: 'После коридора',

    lines: [

      msg('Никита', 'Дверь открылась. Дальше — карта воспоминаний.', 'normal'),

      villainMsg('Карта воспоминаний — последняя ловушка перед архивом.', 'urgent'),

      msg('Вика', 'Архивариус перемешал все 8 пар. Каждый раз новая раскладка.', 'warm'),

      msg('Никита', 'Понял.', 'normal'),

    ],

    next: 'memory_game',

  },



  memory_game: {

    id: 'memory_game',

    act: 6,

    actTitle: 'Глава VI — Коридоры памяти',

    kind: 'game',

    title: 'Карта воспоминаний',

    game: 'memory',

    next: 'memory_after_chat',

  },



  memory_after_chat: {

    id: 'memory_after_chat',

    act: 7,

    actTitle: 'Глава VII — Архив Никиты',

    kind: 'dialogue',

    chatTitle: 'Гении Сухого',

    title: 'Архив открыт',

    lines: [

      msg('Маша', 'Смотри — фото, которые он не смог стереть!', 'warm'),

      villainMsg('Фото стирать поздно. Но галерею я ещё искажу.', 'whisper'),

      msg('Полина', 'Там же видео. Архивариус злился, что галерея жива.', 'whisper'),

      msg('Никита', 'Сейчас посмотрю. Это... мы.', 'normal'),

    ],

    next: 'gallery',

  },



  gallery: {

    id: 'gallery',

    act: 7,

    actTitle: 'Глава VII — Архив Никиты',

    kind: 'gallery',

    title: 'Галерея воспоминаний',

    subtitle: 'Фото и видео, которые Архивариус не смог стереть',

    next: 'gallery_after_chat',

  },



  gallery_after_chat: {

    id: 'gallery_after_chat',

    act: 7,

    actTitle: 'Глава VII — Архив Никиты',

    kind: 'dialogue',

    chatTitle: 'Канал · друзья на связи',

    title: 'После галереи',

    lines: [

      msg('Стас', 'Мы видели свет от галереи. Канал почти восстановлен.', 'warm'),

      villainMsg('Свет виден… значит, вы близко. Значит, я бью сильнее.', 'urgent', undefined, true),

      msg('Сергей', 'Ещё один рывок — и Архивариус останется без сил.', 'normal'),

      msg('Егор М', 'Держим линию с тобой. Не отпускай.', 'urgent'),

      msg('Никита', 'Финал близко.', 'normal'),

    ],

    next: 'distant_chat',

  },



  distant_chat: {

    id: 'distant_chat',

    act: 8,

    actTitle: 'Глава VIII — Голоса издалека',

    kind: 'dialogue',

    chatTitle: 'Канал · друзья на связи',

    title: 'Канал восстановлен',

    lines: [

      msg('Стас', 'Стас, Сергей, Егор М — на связи. Все осколки собраны.', 'warm'),

      msg('Сергей', 'Архивариус не ждал, что нас так много и мы держимся вместе.', 'normal'),

      msg('Егор М', 'Жми каждого друга в финале — это и есть твоё оружие.', 'urgent'),

      villainMsg('Восьмеро против одного? Несправедливо. Идеально для меня.', 'whisper'),

      msg('Никита', 'Архивариус, держись.', 'normal'),

    ],

    next: 'final_boss',

  },



  final_boss: {

    id: 'final_boss',

    act: 9,

    actTitle: 'Глава IX — Архивариус',

    kind: 'boss',

    title: 'Финал: Архивариус',

    next: 'boss_victory_chat',

  },



  boss_victory_chat: {

    id: 'boss_victory_chat',

    act: 9,

    actTitle: 'Глава IX — Архивариус',

    kind: 'dialogue',

    chatTitle: 'Все · общий канал',

    title: 'Победа',

    lines: [

      msg('Система', 'Запись «26 июня» восстановлена в архиве.', 'whisper'),

      msg('Вика', 'Никита!!! Ты сделал это!!!', 'warm'),

      msg('Стас', 'Осталось отметить — как положено. Включай музыку.', 'warm'),

      msg('Маша', 'Финальный salute — наш общий ритм. Не промахнись!', 'warm'),

      msg('Никита', 'Сейчас. Для всех вас.', 'normal'),

    ],

    next: 'rhythm_intro',

  },



  rhythm_intro: {

    id: 'rhythm_intro',

    act: 10,

    actTitle: 'Глава X — Праздник возвращён',

    kind: 'cutscene',

    title: 'Финальный ритм',

    lines: [

      msg('Система', 'Зона «Празднование» активирована. Синхронизируй ритм.', 'whisper'),

      msg('Никита', 'Круги падают — жму в такт. Последний экзамен.', 'warm'),

    ],

    next: 'rhythm_game',

  },



  rhythm_game: {

    id: 'rhythm_game',

    act: 10,

    actTitle: 'Глава X — Праздник возвращён',

    kind: 'game',

    title: 'Ритм 26.06',

    game: 'rhythm',

    next: 'congratulations',

  },



  congratulations: {

    id: 'congratulations',

    act: 10,

    actTitle: 'Epilogue — 26 июня возвращено',

    kind: 'congratulations',

    title: 'Поздравления',

    next: null,

  },

}



const LEGACY_SCENE: Record<string, string> = {
  prelude_coda: 'prologue',
}

export function getScene(id: string) {
  const resolved = LEGACY_SCENE[id] ?? id
  return scenes[resolved] ?? scenes.menu
}

