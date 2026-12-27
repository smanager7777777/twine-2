// Конструктор СИГНАЛЫ: каталог деталей — что можно поставить на экран, с картинкой и готовым началом.
// make() даёт текст новой детали; дальше она правится справа, как любая другая.

import * as React from 'react';
import {BlockType, newBlock, writeBlock} from '../../src/util/signaly/signaly-screen-blocks';
import {blockNames} from './model/names';
import {decisionBlock} from './model/samples';

export interface CatalogItem {
	id: string;
	name: string;
	/** Одной фразой: что это даёт игре. */
	about: string;
	group: string;
	art: React.ReactNode;
	/** game — чтобы в новой детали сразу были персонажи этой игры. */
	make: (game?: {people: string[]}) => string;
}

/* ----- Картинки: терминал в миниатюре, 96×60 ----- */

const G = '#3ddc68';
const D = '#1d6b35';
const A = '#ffb000';
const line = (x: number, y: number, w: number, color = D, h = 3) => <rect fill={color} height={h} key={`${x}-${y}-${w}`} rx={1} width={w} x={x} y={y} />;
const frame = (x: number, y: number, w: number, h: number, color = G) => (
	<rect fill="none" height={h} key={`f${x}-${y}`} rx={1.5} stroke={color} strokeWidth={1.5} width={w} x={x} y={y} />
);
const word = (x: number, y: number, text: string, color = G, size = 10, anchor: 'middle' | 'start' = 'middle') => (
	<text fill={color} fontFamily="Consolas, monospace" fontSize={size} fontWeight="bold" key={`${x}-${y}-${text}`} textAnchor={anchor} x={x} y={y}>
		{text}
	</text>
);
const Art: React.FC = ({children}) => (
	<svg aria-hidden="true" className="kk-art" viewBox="0 0 96 60">
		<rect fill="#050b07" height="60" rx="3" width="96" />
		{children}
	</svg>
);

const blockArt: Partial<Record<BlockType, React.ReactNode>> = {
	image: [frame(20, 10, 56, 40), <path d="M22 46 38 28l10 10 8-7 18 15" fill="none" key="p" stroke={G} strokeWidth={1.5} />, <circle cx={62} cy={20} fill={A} key="c" r={4} />],
	video: [frame(16, 10, 64, 40), <path d="M42 21v18l16-9z" fill={G} key="p" />],
	code: [line(16, 14, 40), frame(16, 24, 40, 14), word(24, 35, '4815', G, 9, 'start'), <rect fill={A} height={14} key="b" rx={1.5} width={20} x={60} y={24} />],
	order: [word(20, 20, '1', A, 9), line(30, 14, 44, G, 5), word(20, 34, '2', A, 9), line(30, 28, 36, G, 5), word(20, 48, '3', A, 9), line(30, 42, 40, G, 5)],
	messages: [line(14, 12, 44, A, 4), line(14, 22, 26, G), line(14, 30, 30, G), line(14, 38, 24, G), frame(58, 20, 24, 24), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => <rect fill={i % 2 ? D : G} height={4} key={`q${i}`} width={4} x={61.5 + (i % 3) * 6.5} y={23.5 + Math.floor(i / 3) * 6.5} />)],
	scale: [word(48, 26, '37 %', G, 15), frame(14, 34, 68, 12), <rect fill={A} height={12} key="b" width={26} x={14} y={34} />],
	names: [0, 1, 2].flatMap(c => [0, 1, 2, 3, 4].map(r => line(14 + c * 24, 10 + r * 9, 12 + ((c * 5 + r * 7) % 8), r ? D : G))),
	pulse: [<path d="M8 32h20l4-4 4 8 5-24 6 38 5-22 4 4h32" fill="none" key="p" stroke="#ff3030" strokeWidth={2} />],
	silence: [frame(10, 10, 76, 40, D), word(48, 39, '1:59', G, 24)],
	inbox: [line(14, 12, 44, A, 4), ...[0, 1, 2].flatMap(i => [<path d={`M14 ${21 + i * 10}v7l6-3.5z`} fill={G} key={`p${i}`} />, line(24, 23 + i * 10, [52, 40, 46][i], i === 2 ? D : G)])],
	nth: [word(26, 36, '2', A, 20), word(46, 35, '→', G, 12), line(58, 18, 24), line(58, 28, 24, G, 5), line(58, 40, 24)],
	hack: [word(48, 20, 'Б7#КОД%4', D, 9), word(48, 33, '%А#СЕТЬ1', D, 9), word(48, 46, '9ПУЛЬТ#Ж', G, 9), frame(28, 38, 36, 10, A)],
	pick: [frame(18, 22, 28, 16), word(32, 33, 'ВКЛ', G, 9), word(64, 33, '⟳', A, 16)],
	camera: [frame(14, 8, 68, 44), <path d="M48 30a8 8 0 1 0 .01 0" fill="none" key="p" stroke={G} strokeWidth={1.5} />, <circle cx={76} cy={14} fill="#e33" key="c" r={2.5} />],
	timer: [word(48, 38, '04:59', '#ff4a3d', 20)],
	chain: [frame(12, 18, 26, 22), <path d="M21 24v10l9-5z" fill={G} key="p" />, word(48, 33, '→', A, 14), frame(58, 18, 26, 22), <path d="M67 24v10l9-5z" fill={G} key="q" />],
	alarm: [<rect fill="#a10f0f" height={44} key="r" width={80} x={8} y={8} />, word(48, 35, 'ТРЕВОГА', '#000', 14)],
	place: [frame(10, 8, 76, 44, D), <rect fill={G} height={9} key="b" rx={1.5} width={20} x={62} y={12} />],
	roomcode: [frame(33, 14, 30, 30), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => <rect fill={i % 2 ? D : G} height={6} key={i} width={6} x={38 + (i % 3) * 8} y={19 + Math.floor(i / 3) * 8} />)],
	rooms: [line(16, 14, 46), word(76, 18, '●', G, 8), line(16, 27, 38), word(76, 31, '●', A, 8), line(16, 40, 50), word(76, 44, '●', '#e33', 8)],
	systems: [frame(12, 10, 33, 18), frame(51, 10, 33, 18, A), frame(12, 33, 33, 18), frame(51, 33, 33, 18, '#e33')],
	heaps: [frame(12, 14, 22, 32), frame(37, 14, 22, 32, D), frame(62, 14, 22, 32, D), word(23, 34, '?', A, 14)],
	bridge: [line(12, 12, 30, G, 4), line(16, 21, 50), line(16, 28, 44), line(12, 37, 24, G, 4), line(16, 46, 52)],
	list: [word(16, 19, '1.', A, 8), line(26, 14, 48), word(16, 33, '2.', A, 8), line(26, 28, 40, '#7a1c1c'), word(16, 47, '3.', A, 8), line(26, 42, 52)],
	articles: [line(12, 14, 32), line(52, 14, 32), line(12, 26, 28), line(52, 26, 30), line(12, 38, 32), line(52, 38, 24)],
	radio: [frame(12, 14, 72, 32), <path d="M20 36h56" key="p" stroke={D} strokeWidth={1.5} />, <path d="M50 22v18" key="n" stroke={A} strokeWidth={2} />, line(20, 22, 20, G)],
	ambient: [word(30, 36, '☁', G, 20), word(64, 36, '☂', G, 20)],
	volume: [word(22, 35, '−', A, 16), word(48, 36, '40', G, 16), word(74, 35, '+', A, 16)],
	synth: [frame(14, 10, 40, 40), line(20, 18, 28), <rect fill={G} height={18} key="b" width={10} x={62} y={28} />, frame(62, 14, 10, 32, D)],
	letters: [frame(20, 14, 56, 34), <path d="m20 14 28 20 28-20" fill="none" key="p" stroke={G} strokeWidth={1.5} />],
	ink: [word(48, 36, 'СИНИЙ', '#ff5a4a', 18)],
	cascade: [line(14, 14, 50, '#e33', 5), line(14, 26, 40, '#e33', 5), line(14, 38, 56, A, 5)],
	finale: [line(14, 12, 68), line(14, 24, 60), line(14, 36, 66), word(76, 52, '✓', G, 12)],
	decision: [frame(14, 18, 30, 22), word(29, 33, 'ДА', G, 10), frame(52, 18, 30, 22, '#e33'), word(67, 33, 'НЕТ', '#e33', 10)],
	published: [line(16, 14, 60, G), line(16, 24, 54), line(16, 34, 60), line(16, 44, 40)],
	include: [frame(10, 8, 76, 44, D), frame(26, 18, 44, 26)]
};

const about: Partial<Record<BlockType, string>> = {
	image: 'Картинка из папки игры. Может переключаться по щелчку.',
	video: 'Ролик из папки игры: сам, по кругу, с кнопками или без.',
	code: 'Игроки вводят код: на каждый верный — свой ответ и действия.',
	order: 'Кнопки, которые надо нажать в верном порядке. Ошибка — сначала.',
	messages: 'Появляются сами по событию. Нажали — QR-код для того, кому пишут.',
	scale: 'Число и полоса, которые растут или убывают со временем: от события или от начала главы.',
	names: 'Имена быстро бегут одно за другим — перечень, поиск совпадений.',
	pulse: 'Линия сердцебиения бежит по экрану.',
	silence: 'Крупный отсчёт на экране и на телефонах; кончился — следующий экран.',
	inbox: 'Записи появляются сами по событию. Нажали — запись или другой экран.',
	nth: 'В переменной 1 — первое слово, 2 — второе. Например, какая система сломалась.',
	hack: 'Терминал взлома: найти слово среди мусора, попытки и время.',
	pick: 'Кнопка, которая по кругу меняет значение: ВЫКЛ → ВКЛ.',
	camera: 'Камера ноутбука, камеры телефонов и ролики — каналами.',
	timer: 'Табло обратного отсчёта и что случится, когда время выйдет.',
	chain: 'Несколько роликов подряд: по щелчку или сами.',
	alarm: 'Экран тревоги поверх всего.',
	place: 'Кнопка в углу или в точном месте экрана.',
	roomcode: 'Код отсека: его сканируют телефоном.',
	rooms: 'Список отсеков: закрыт, открыт, что известно.',
	systems: 'Плитки мест и систем: работает, сломано, срочно.',
	heaps: 'Плитки находок, которые открываются по ходу игры.',
	bridge: 'Файлы по разделам — то, что раскрыто для всех.',
	list: 'Список, где каждая строка меняет вид: повреждено, пароль, открыто.',
	articles: 'Ссылки на статьи по разделам.',
	radio: 'Радио со шкалой, помехами и передачами.',
	ambient: 'Каталог фоновой атмосферы.',
	volume: 'Громкость музыки: − 40 +.',
	synth: 'Синтезатор: собрать вещество из запасов.',
	letters: 'Письма, которые игроки написали на телефонах.',
	ink: 'Слово одного цвета, голос говорит другой — кто не ошибётся.',
	cascade: 'Поломки сыплются одна за другой, пока их не устранят.',
	finale: 'Итог игры: кто что нашёл.',
	decision: 'Общее решение с голосованием на телефонах.',
	published: 'Файлы персонажей, раскрытые для всех.',
	include: 'Содержимое другого экрана внутри этого.'
};

const groups: Array<[string, BlockType[]]> = [
	['Картинки и видео', ['image', 'video', 'chain', 'camera']],
	['Задания для игроков', ['code', 'order', 'hack', 'pick', 'timer', 'synth', 'ink', 'decision']],
	['Места, файлы и записи', ['systems', 'rooms', 'roomcode', 'heaps', 'bridge', 'published', 'messages', 'inbox', 'list', 'articles', 'letters', 'finale']],
	['Меняется само', ['scale', 'names', 'nth', 'silence', 'pulse']],
	['Звук', ['radio', 'ambient', 'volume']],
	['Поверх экрана', ['alarm', 'cascade', 'place', 'include']]
];

const box = (cls: string, inner: string) => `<div class="${cls}">${inner}</div>`;

/** С чего деталь начинается: персонажи — этой игры, строк — столько, чтобы было видно, как она работает. */
const start = (type: BlockType, people: string[]) => {
	const made = newBlock(type);

	return type === 'decision' ? decisionBlock(people) : writeBlock(type === 'cascade' ? {...made, options: made.options?.slice(0, 3)} : made);
};

export const catalog: CatalogItem[] = [
	{id: 'text', name: 'Текст', about: 'Обычный текст: жирный, курсив, мельче, другим цветом.', group: 'Текст и кнопки', art: [line(14, 14, 68, G), line(14, 24, 60, G), line(14, 34, 64, G), line(14, 44, 30, G)], make: () => 'Новый текст'},
	{id: 'head', name: 'Заголовок', about: 'Название экрана вверху.', group: 'Текст и кнопки', art: [word(48, 27, 'ЭКРАН', G, 16), line(14, 40, 68), line(14, 48, 50)], make: () => box('t-head', 'ЗАГОЛОВОК')},
	{id: 'mid', name: 'Крупно по центру', about: 'Одна мысль на весь экран.', group: 'Текст и кнопки', art: [word(48, 35, 'ВНИМАНИЕ', G, 14)], make: () => box('t-mid', 'ТЕКСТ ПО ЦЕНТРУ')},
	{id: 'link', name: 'Кнопка', about: 'Нажали — выполняются действия: звук, код, событие телефонам, переход.', group: 'Текст и кнопки', art: [<rect fill={G} height={18} key="b" rx={2} width={56} x={20} y={21} />, word(48, 34, 'НАЖАТЬ', '#050b07', 11)], make: () => '<<link "Новая кнопка">><</link>>'},
	{id: 'foot', name: 'Низ экрана', about: 'Кнопки «НАЗАД» и «ДАЛЬШЕ» внизу.', group: 'Текст и кнопки', art: [frame(8, 6, 80, 48, D), word(16, 49, '◄ НАЗАД', A, 8, 'start')], make: () => box('t-foot', '<<link "◄ НАЗАД">><</link>>')},
	{id: 'room', name: 'Карточка места', about: 'Фото слева, описание рядом, состояние — под фото.', group: 'Текст и кнопки', art: [frame(10, 10, 34, 26), line(50, 12, 36, G), line(50, 20, 32), line(50, 28, 36), line(10, 44, 50, A)], make: () => box('t-room', box('t-photo', '<<sg-image "" width 480 place center>>') + box('t-about', 'Что здесь видно.') + box('t-now', 'Состояние'))},
	{id: 'frame', name: 'Рамка с текстом', about: 'Текст в рамке — отдельным блоком.', group: 'Текст и кнопки', art: [frame(12, 10, 72, 40), line(20, 20, 52, G), line(20, 30, 44), line(20, 40, 50)], make: () => box('t-box', 'Текст в рамке')},
	{id: 'variants', name: 'Показывать по условию', about: 'Видно только тогда, когда условие верно; иначе — другое или ничего.', group: 'Логика', art: [word(20, 34, '?', A, 22), <path d="M34 24h16l8-8M34 34h16l8 8" fill="none" key="p" stroke={G} strokeWidth={1.5} />, line(62, 14, 22, G), line(62, 42, 22, D)], make: () => '<<if setup.ch() gte 1>>Видно, когда условие верно.<<else>>Видно, когда нет.<</if>>'},
	{id: 'value', name: 'Значение', about: 'Число или слово из игры: меняется на экране само.', group: 'Логика', art: [line(14, 28, 34), word(66, 38, '3', A, 24)], make: () => '<span class="sg-value"><<= $chapter>></span>'},
	{id: 'do', name: 'Когда экран показан', about: 'Действия сразу при входе на экран: звук, событие, переменная.', group: 'Логика', art: [frame(12, 14, 34, 30), word(58, 36, '→', A, 18), word(78, 36, '♪', G, 18)], make: () => '<<sg-net event "">>'},
	{id: 'aftervideo', name: 'После видео — экран', about: 'Ролик кончился — открывается другой экран, телефонам уходит событие.', group: 'Картинки и видео', art: [frame(10, 16, 34, 28), <path d="M22 23v14l11-7z" fill={G} key="p" />, word(56, 36, '→', A, 18), frame(66, 16, 22, 28, A)], make: () => '<<sg-after-video "">>'},
	{id: 'videotext', name: 'Текст вместо видео', about: 'Виден, только если файла видео ещё нет: столько, сколько его читать.', group: 'Картинки и видео', art: [frame(12, 10, 72, 40, D), line(20, 20, 52, G), line(20, 30, 44), line(20, 40, 50)], make: () => box('sg-video-text', 'Что происходит в видео.')},
	{id: 'marked', name: 'Сколько отмечено', about: 'Число отметок в списке: «нашли 3 из 8». Отмечает действие «Отметить в списке».', group: 'Логика', art: [word(26, 24, '✓', A, 14), word(26, 40, '✓', A, 14), line(40, 18, 16), line(40, 34, 16), word(74, 38, '2', G, 24)], make: () => '<span class="sg-value"><<= setup.marked("Нашли")>></span>'},
	...groups.flatMap(([group, types]) =>
		types.map((type): CatalogItem => ({id: type, name: blockNames[type], about: about[type] ?? '', group, art: blockArt[type] ?? [word(48, 36, '?', D, 18)], make: game => start(type, game?.people ?? [])}))
	)
].map(item => ({...item, art: <Art>{item.art}</Art>}));

export const catalogGroups = [...new Set(catalog.map(c => c.group))];
