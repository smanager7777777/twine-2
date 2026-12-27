// Конструктор СИГНАЛЫ (КН-12): образцы экранов — готовое начало для «+ экран». Слова нейтральные: их меняют на свои. Экран
// собран из тех же деталей, что в каталоге; рамки и величины, которых в игре нет, заводятся сами (placePart). Картинки
// образцов снимает tools/help-shots.mjs samples — src/samples/<id>.webp; поменяли образец — переснять.

import {newBlock, writeBlock} from '../../../src/util/signaly/signaly-screen-blocks';
import type {Placed} from './own-parts';

export interface SampleGame {
	/** Главный экран игры: туда ведёт «НАЗАД». */
	home: string;
	/** Имена персонажей. */
	people: string[];
}

export interface Sample {
	id: string;
	name: string;
	about: string;
	group: string;
	tags: string[];
	make: (g: SampleGame) => Placed;
}

const q = (s: string) => JSON.stringify(s);
const head = (s: string) => `<div class="t-head">${s}</div>`;
const box = (s: string) => `<div class="t-box">${s}</div>`;
const go = (label: string, to: string) => `<<link ${q(label)}>>${to ? `<<goto ${q(to)}>>` : ''}<</link>>`;
const foot = (g: SampleGame) => `<div class="t-foot">${go('◄ НАЗАД', g.home)}</div>`;

/** Решение — вопросы всем персонажам этой игры, а не восьми безымянным. */
export function decisionBlock(people: string[]): string {
	const b = newBlock('decision');

	return writeBlock({...b, options: (people.length ? people : ['Персонаж 1', 'Персонаж 2']).slice(0, 12).map(label => ({extra: [], values: {a: 'Ответ за исход 1', b: 'Ответ за исход 2', c: 'Ответ за исход 3', label, text: 'Вопрос'}}))});
}

const list: Array<[string, Array<Omit<Sample, 'group' | 'tags'> & {tags?: string[]}>]> = [
	[
		'Основа',
		[
			{id: 'empty', name: 'Пустой экран', about: 'Заголовок и строка текста.', make: () => ({text: `${head('ЗАГОЛОВОК')}Новый экран`})},
			{
				id: 'home',
				name: 'Главный экран',
				about: 'Плитки мест: отсюда ходят по игре, сюда возвращаются.',
				make: () => ({
					text: `${head('ГЛАВНЫЙ ЭКРАН')}<<sg-systems title "КУДА ПОЙТИ" columns 2>>\n<<sg-system "Место 1">>\n<<sg-system "Место 2">>\n<<sg-system "Место 3">>\n<<sg-system "Место 4">>\n<</sg-systems>>`
				})
			},
			{
				id: 'menu',
				name: 'Меню',
				about: 'Кнопки одна под другой: каждая ведёт на свой экран.',
				make: g => ({text: `${head('МЕНЮ')}${box(['Первый пункт', 'Второй пункт', 'Третий пункт'].map(x => go(x, '')).join('\n\n'))}${foot(g)}`})
			},
			{
				id: 'start',
				name: 'Начало игры',
				about: 'Название и кнопка: телефоны узнают, что глава началась.',
				tags: ['t-black'],
				make: g => ({text: `<div class="t-mid">НАЗВАНИЕ ИГРЫ\n\n<<link "НАЧАТЬ ИГРУ">><<sg-net chapter 1>><<goto ${q(g.home)}>><</link>></div>`})
			},
			{
				id: 'end',
				name: 'Конец игры',
				about: 'Чёрный экран без рамки и титры.',
				tags: ['t-void', 'sg-stay'],
				make: () => ({text: '<div class="t-titles">КОНЕЦ\n\nСценарий — ваше имя\nМастер — ваше имя\n\nСпасибо, что играли</div>'})
			}
		]
	],
	[
		'Рассказать и показать',
		[
			{
				id: 'file',
				name: 'Файл',
				about: 'Документ: шапка, текст в рамке, кнопка «НАЗАД».',
				make: g => ({text: `${head('ДОКУМЕНТ № 1')}От кого: —\nКому: —${box('Первый абзац: о чём этот документ.\n\nВторой абзац: что из него следует. Здесь можно спрятать подсказку.')}${foot(g)}`})
			},
			{
				id: 'files',
				name: 'Файлы для всех',
				about: 'Разделы с файлами, которые открыты всем или которыми поделились игроки.',
				make: g => ({text: `${head('ФАЙЛЫ')}<<sg-bridge title "РАЗДЕЛЫ" columns 2 empty "Здесь пока пусто">>\n${foot(g)}`})
			},
			{
				id: 'place',
				name: 'Место',
				about: 'Фото слева, описание рядом, внизу — что здесь можно сделать.',
				make: g => ({
					text: `${head('МЕСТО')}<div class="t-room"><div class="t-photo"><<sg-image "" width 480 place center>></div><div class="t-about">Что видно, когда сюда заходят. Две-три фразы: главное и странное.</div><div class="t-now">${go('Осмотреть', '')}</div></div>${foot(g)}`
				})
			},
			{
				id: 'columns',
				name: 'Два столбца',
				about: 'Два текста рядом: сравнить, выбрать, прочитать вдвоём.',
				make: g => ({text: `${head('ДВЕ ЗАПИСИ')}<div class="t-cols"><div>''Первая''\n\nТекст слева.</div><div>''Вторая''\n\nТекст справа.</div></div>${foot(g)}`})
			},
			{
				id: 'video',
				name: 'Видео',
				about: 'Ролик, текст вместо него, пока файла нет, и экран, который откроется после.',
				tags: ['t-black', 'sg-stay'],
				make: g => ({text: `<<sg-video "" width 1000 autoplay>>\n<div class="sg-video-text">Что происходит в ролике. Этот текст виден, пока файла видео нет.</div><<sg-after-video ${q(g.home)}>>`})
			},
			{
				id: 'inbox',
				name: 'Входящие записи',
				about: 'Записи появляются сами, когда приходит событие. Нажали — открылся экран.',
				make: g => ({text: `${head('ВХОДЯЩИЕ')}${box(`<<sg-inbox none "Новых записей нет.">>\n<<sg-inbox-row "Запись 1" goto ${q(g.home)}>>\n<<sg-inbox-row "Запись 2" goto ${q(g.home)}>>\n<</sg-inbox>>`)}${foot(g)}`})
			}
		]
	],
	[
		'Задания для игроков',
		[
			{
				id: 'lock',
				name: 'Замок с кодом',
				about: 'Поле для кода: верный — ответ и телефонам событие, неверный — отказ.',
				make: g => ({
					text: `${head('ЗАМОК')}${box('Введите код из четырёх цифр.\n\n<<sg-code button "ОТКРЫТЬ" digits clear>>\n<<sg-case "1234" title "Код принят">><<sg-net event "lock-open">>Открыто.\n<<sg-wrong title "Ошибка">>Неверный код\n<</sg-code>>')}${foot(g)}`
				})
			},
			{
				id: 'order',
				name: 'Замок: кнопки по порядку',
				about: 'Нажать в верном порядке. Ошиблись — сначала.',
				make: g => ({
					text: `${head('ЗАМОК')}${box(`Нажмите кнопки по порядку.\n\n<<sg-order ok "Щелчок. Дальше." bad "Не тот порядок. Начните сначала.">>\n<<sg-order-row "Левая" 2>>\n<<sg-order-row "Средняя" 3>>\n<<sg-order-row "Правая" 1>>\n<<sg-order-done>><<sg-net event "lock-open">><<goto ${q(g.home)}>>\n<</sg-order>>`)}${foot(g)}`
				})
			},
			{
				id: 'hack',
				name: 'Взлом',
				about: 'Найти слово среди мусора: попытки кончились — слово другое.',
				make: g => ({text: `${head('ДОСТУП ЗАКРЫТ')}${writeBlock(newBlock('hack')).replace('<</sg-hack>>', `<<sg-hack-win>><<sg-net event "hack-done">><<goto ${q(g.home)}>>\n<</sg-hack>>`)}${foot(g)}`})
			},
			{
				id: 'switches',
				name: 'Переключатели',
				about: 'Каждый щёлкает по кругу; все включены — появляется кнопка.',
				make: g => ({
					text: `${head('ЩИТОК')}${box(
						`${[1, 2, 3].map(i => `Рычаг ${i}: <<sg-pick var "$lever${i}" form button>>\n<<sg-opt "ВЫКЛ" 0>>\n<<sg-opt "ВКЛ" 1>>\n<</sg-pick>>`).join('\n\n')}\n\n<<if $lever1 is 1 and $lever2 is 1 and $lever3 is 1>>Всё включено. <<link "ПУСК">><<sg-net event "levers-on">><<goto ${q(g.home)}>><</link>><<else>>Питания нет.<</if>>`
					)}${foot(g)}`,
					vars: [1, 2, 3].map(i => ({label: `Рычаг ${i}`, name: `lever${i}`, value: 0}))
				})
			},
			{
				id: 'vote',
				name: 'Голосование',
				about: 'Вопросы персонажам, потом все голосуют на телефонах за один из исходов.',
				tags: ['sg-stay'],
				make: g => ({text: `${head('ОБЩЕЕ РЕШЕНИЕ')}${decisionBlock(g.people)}`})
			}
		]
	],
	[
		'Время и тревога',
		[
			{
				id: 'alarm',
				name: 'Тревога',
				about: 'Красный экран; телефонам — сообщение. Кнопка — когда справились.',
				tags: ['t-red', 'sg-stay'],
				make: g => ({text: `<<sg-net notify "ТРЕВОГА" "Все — к терминалу.">><div class="t-mid">ТРЕВОГА\n\nЧто случилось и что делать\n\n<<link "УСТРАНЕНО">><<sg-net event "alarm-over">><<goto ${q(g.home)}>><</link>></div>`})
			},
			{
				id: 'countdown',
				name: 'Отсчёт',
				about: 'Крупное табло. Время вышло — открывается другой экран.',
				tags: ['t-red', 'sg-stay'],
				make: g => ({text: `${head('ОСТАЛОСЬ')}<<sg-timer "Отсчёт" minutes 5 seconds 0 goto ${q(g.home)}>><div class="t-titles">Что нужно успеть, пока идёт время.</div>`})
			},
			{
				id: 'silence',
				name: 'Тишина',
				about: 'Отсчёт на терминале и на телефонах: две минуты никто не говорит.',
				tags: ['t-void', 'sg-stay'],
				make: g => ({text: `<<sg-silence seconds 120 phones "ТИШИНА" goto ${q(g.home)}>>`})
			}
		]
	],
	[
		'Для мастера',
		[
			{
				id: 'desk',
				name: 'Пульт мастера',
				about: 'Кнопки, которых игроки не видят: начать главу, написать всем, сделать вид, что событие пришло.',
				tags: ['sg-stay'],
				make: g => ({
					text: `${head('ПУЛЬТ МАСТЕРА')}${box('<<link "Начать главу 1">><<sg-net chapter 1>><</link>>\n\n<<link "Сообщение всем">><<sg-net notify "ВНИМАНИЕ" "Соберитесь у терминала.">><</link>>\n\n<<link "Как будто дверь открыли">><<sg-got "door-open" send>><</link>>')}${foot(g)}`
				})
			}
		]
	]
];

export const samples: Sample[] = list.flatMap(([group, items]) => items.map(x => ({tags: [], ...x, group})));
export const sampleGroups = list.map(([group]) => group);
