// Конструктор-09: общие списки терминала, реклама «по очереди», стили словами, глава события.

import {readAnnounces} from '../../../../src/util/signaly/signaly-announce';
import {newNews, readTicker} from '../../../../src/util/signaly/signaly-ticker';
import {announceChapter, eventChapter, exprChapter} from '../event-chapter';
import {announceService, eventsOf, musicService, retune, rowKeys, tickerService, turnOf, withoutTurn, withTurn, writeService} from '../services';
import {addBox, addStyle, canAdd, dropStyle, ownBoxes, removeBox, renameBox, ruleOf, ruleView, setStyle, StyleField, styleItems} from '../styles';
import {makeUses, usesOf} from '../uses';
import {serviceTrial} from '../try-start';

const announces = `<<sg-announce "Шлюз" event "gate-on" text "Шлюз открыт." audio "media/audio/a.mp3" view line>>
<<sg-announce "Отбой" manual text "Отбой.">>`;

describe('Списки терминала: записать, не трогая остального', () => {
	test('ничего не поменяли — буква в букву, порядок слов тоже', () => {
		expect(writeService(announceService, announces, announceService.read(announces))).toBe(announces);
	});
	test('поменяли одно — остальные строки прежние', () => {
		const v = announceService.read(announces);
		const next = writeService(announceService, announces, {...v, list: v.list.map((a, i) => (i ? {...a, text: 'Всем спать.'} : a))});

		expect(next.split('\n')[0]).toBe(announces.split('\n')[0]);
		expect(readAnnounces(next)[1].text).toBe('Всем спать.');
		expect(next).not.toContain('/*');
	});
	test('пустая история — с пояснением для обычного Twine', () => {
		expect(writeService(announceService, '', {gap: 10, list: []})).toContain('/*');
	});
	test('музыка: переставили трек', () => {
		const old = '<<sg-music volume 30 spin 0.8 auto vote 4 votesec 30>>\n<<sg-folder "А" section radio>>\n<<sg-track "Один" "1.mp3">><</sg-track>>\n<<sg-track "Два" "2.mp3">><</sg-track>>';
		const v = musicService.read(old);

		expect(writeService(musicService, old, {...v, folders: [{...v.folders[0], tracks: [...v.folders[0].tracks].reverse()}]})).toBe(
			'<<sg-music volume 30 spin 0.8 auto vote 4 votesec 30>>\n<<sg-folder "А" section radio>>\n<<sg-track "Два" "2.mp3">><</sg-track>>\n<<sg-track "Один" "1.mp3">><</sg-track>>'
		);
	});
	test('ключи строк: второе такое же имя — с номером', () => {
		expect(new Set(rowKeys(['а', 'б', 'а'])).size).toBe(3);
	});
});

describe('Реклама по очереди', () => {
	const ad = (name: string, expr: string) => ({...newNews([]), expr, name});
	const line = 'setup.ch() is 1 and $cyc gt 0 and setup.turn(1, 2)';

	test('разобрать и собрать — то же', () => {
		expect(turnOf(line)).toEqual({minutes: 6, n: 1, of: 2});
		expect(withoutTurn(line)).toBe('setup.ch() is 1 and $cyc gt 0');
		expect(withTurn(withoutTurn(line), turnOf(line)!)).toBe(line);
		expect(withTurn('', {minutes: 10, n: 1, of: 1})).toBe('setup.turn(1, 1, 10)');
		expect(withTurn('$a is 1 or $b is 1', {minutes: 6, n: 1, of: 1})).toBe('($a is 1 or $b is 1) and setup.turn(1, 1)');
	});
	test('добавили — пересчитались все этой главы и только они', () => {
		const list = [ad('1', line), ad('2', line.replace('(1, 2)', '(2, 2)')), ad('3', 'setup.ch() is 2 and setup.turn(1, 1)'), ad('новая', line), ad('не реклама', '$x is 1')];
		const next = retune(list);

		expect(next.map(n => turnOf(n.expr) && `${turnOf(n.expr)!.n}/${turnOf(n.expr)!.of}`)).toEqual(['1/3', '2/3', '1/1', '3/3', undefined]);
		expect(next[2]).toBe(list[2]);
		expect(next[4]).toBe(list[4]);
		expect(retune(next)).toEqual(next);
	});
	test('другая частота смены — другая очередь; «или» — не реклама', () => {
		expect(retune([ad('1', 'setup.turn(1, 2)'), ad('2', 'setup.turn(2, 2, 10)')]).map(n => n.expr)).toEqual(['setup.turn(1, 1)', 'setup.turn(1, 1, 10)']);
		expect(turnOf('$x is 1 or setup.turn(1, 2)')).toBeUndefined();
	});
});

const game = {
	accounts: [{id: 'a1', name: 'Первый', num: '1'}],
	alarms: [{id: 'al-1', name: 'Дым'}],
	chapters: [{name: 'Глава 1'}, {name: 'Глава 2'}],
	codes: [{actions: [{name: 'gate-on', type: 'event'}, {alarm: 'al-1', on: true, type: 'alarm'}], chapter: 2, code: '123456', id: 'c1'}],
	rules: [{actions: [{name: 'late-on', type: 'event'}], chapters: [], event: 'gate-on', id: 'e1', on: 'event'}]
};
const passages = [
	{name: 'Объявления', tags: ['sg-announce'], text: announces},
	{name: 'Музыка', tags: ['sg-music'], text: '<<sg-music volume 30 spin 0.8 auto>>\n<<sg-folder "А" section radio>>\n<<sg-track "Один" "1.mp3">>setup.phone("event", "gate-on") gt 0<</sg-track>>'},
	{name: 'Радио', tags: ['sg-radio'], text: '<<sg-radio-view "Новое" type fixed>>'},
	{name: 'Строка событий', tags: ['sg-ticker'], text: '<<sg-ticker screen "Мостик">>\n<<sg-news "Дым">>setup.phone("event", "late-on") gt 0<<sg-text>>ДЫМ<</sg-news>>\n<<sg-news "Другая">><<sg-text>>ДРУГАЯ<</sg-news>>'},
	{name: 'Мостик', tags: [], text: '<<if $sys is 1>><<sg-radio "Новое">><</if>><<link "Музыка">><<sg-mus play folder "А">><</link>><<link "Отбой">><<sg-say "Отбой">><</link>>'}
];
const ix = makeUses(game, passages);

describe('Где используется и глава', () => {
	test('события объявления и музыки ведут в свои окна', () => {
		const uses = usesOf(ix, {kind: 'event', name: 'gate-on'});

		expect(uses.find(u => u.what === 'Объявление')?.place).toEqual({id: 'Шлюз', kind: 'announce'});
		expect(uses.find(u => u.what === 'Музыка')?.place).toEqual({id: 'А/Один', kind: 'music'});
	});
	test('кто запускает объявление, папку, радио, аварию', () => {
		expect(usesOf(ix, {kind: 'announce', name: 'Отбой'}).map(u => u.title)).toEqual(['Мостик']);
		expect(usesOf(ix, {folder: 'А', kind: 'music'}).map(u => u.title)).toEqual(['Мостик']);
		expect(usesOf(ix, {kind: 'radio', name: 'Новое'}).map(u => u.title)).toEqual(['Мостик']);
		expect(usesOf(ix, {id: 'al-1', kind: 'alarm'}).map(u => u.how)).toEqual(['включает её']);
	});
	test('глава события — по тому, кто его присылает, и через правило', () => {
		expect(eventChapter(ix, 'gate-on')).toBe(2);
		expect(eventChapter(ix, 'late-on')).toBe(2);
		expect(exprChapter(ix, 'setup.ch() is 1 and setup.phone("event", "gate-on") gt 0')).toBe(1);
		expect(eventsOf('setup.phone("event", "gate-on") gt 0 and setup.phoneNew("event", "x")')).toEqual(['gate-on', 'x']);
		expect(eventsOf('setup.phone("event", "msg-1") gt 0 and not (setup.phone("event", "read-1") gt 0)')).toEqual(['msg-1']);
		expect(announceChapter(ix, readAnnounces(announces)[0])).toBe(2);
	});
});

describe('Проба', () => {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const story = {id: 's', passages: passages.map((p, i) => ({...p, id: `p${i}`})), startPassage: 'p4'} as any;

	test('объявление звучит само, радио — на своём экране в нужной ветке', () => {
		expect(serviceTrial(ix, 'announce', 'Отбой', 'Мостик', story)?.start.act?.run).toBe('<<sg-say "Отбой">>');
		expect(serviceTrial(ix, 'radio', 'Новое', 'Старт', story)).toMatchObject({screen: 'Мостик', setup: {vars: {sys: 1}}});
	});
	test('в строке событий — только пробуемое, условие верно', () => {
		const made = serviceTrial(ix, 'news', 'Дым', 'Мостик', story)!;

		expect(made.setup.got).toEqual({'event|late-on|': 1});
		expect(made.start.chapter).toBe(2);
		expect(readTicker(made.terminal!.passages[3].text, '').news.map(n => n.name)).toEqual(['Дым']);
	});
	test('трек включается сам, когда его условие верно', () => {
		expect(serviceTrial(ix, 'music', 'А/Один', 'Мостик', story)).toMatchObject({screen: 'Мостик', start: {act: {run: '<<sg-mus play track "А/Один">>'}}});
	});
});

describe('Стили словами', () => {
	const css = `.t-box { border: 1px solid; padding: 0.8em 1em; }
.t-photo { float: left; width: 480px; }
.t-photo img { max-width: 100%; }
html[data-tags~="t-red"] #passages { --t-bg: #2a0000; background: #2a0000; box-shadow: 0 0 20px #ff3030; }
#passages a:hover { background: #00cc00; color: #000; }
.old { color: red; }
`;
	const texts = ['<div class="t-room t-photo">а</div><div class="t-box">б</div>'];
	const field = (key: string, label: string) => ruleView(css, ruleOf(css, key)!).fields.find(f => f.label === label) as StyleField & {value: unknown; write: (v: unknown) => string};
	const change = (key: string, label: string, value: unknown) => setStyle(css, key, field(key, label).at, field(key, label).write(value));

	test('группы: рамки, экраны, места игры, лишнее', () => {
		expect(styleItems(css, texts).map(x => [x.group, x.title, x.parts.length])).toEqual([
			['boxes', 'Рамка с текстом', 1],
			['boxes', 'Место для фото', 2],
			['screens', 'Красный экран', 1],
			['game', 'Кнопки-ссылки на всех экранах', 1],
			['old', 'Вид «old»', 1]
		]);
	});
	test('правка меняет одно значение', () => {
		expect(change('.t-box', 'Рамка: толщина', 3)).toBe(css.replace('1px solid', '3px solid'));
		expect(change('.t-box', 'Рамка: цвет', '#ff0000')).toBe(css.replace('1px solid', '1px solid #ff0000'));
		expect(change('.t-box', 'Поля внутри — по бокам', 2)).toBe(css.replace('0.8em 1em', '0.8em 2em'));
		expect(change('.t-photo img', 'Ширина — не больше', 80)).toBe(css.replace('100%', '80%'));
	});
	test('фон красного экрана меняется и у низа экрана', () => {
		expect(change('html[data-tags~="t-red"] #passages', 'Фон', '#330000')).toBe(css.replace(/#2a0000/g, '#330000'));
	});
	test('каждое поле пишет то же, что прочло', () => {
		styleItems(css, texts).forEach(x =>
			x.parts.forEach(p =>
				ruleView(css, p.rule).fields.forEach(f => {
					const same = setStyle(css, p.key, f.at, (f as unknown as {write: (v: unknown) => string}).write((f as unknown as {value: unknown}).value));

					expect(same.replace('#000000', '#000')).toBe(css);
				})
			)
		);
	});
	test('добавить и убрать настройку', () => {
		const more = addStyle(css, '.t-box', 'color', '#00cc00');

		expect(more).toContain('padding: 0.8em 1em; color: #00cc00; }');
		expect(canAdd(ruleView(more, ruleOf(more, '.t-box')!).has).some(([p]) => p === 'color')).toBe(false);
		expect(ruleView(dropStyle(more, '.t-box', 2), ruleOf(dropStyle(more, '.t-box', 2), '.t-box')!).has.has('color')).toBe(false);
	});
	test('своя рамка: завести, назвать, удалить', () => {
		const made = addBox(css, 'Записка');

		expect(ownBoxes(made.css)).toEqual({[made.cls]: 'Записка'});
		expect(styleItems(made.css, texts).find(x => x.own)?.title).toBe('Записка');
		expect(ownBoxes(renameBox(made.css, made.cls, 'Письмо'))).toEqual({[made.cls]: 'Письмо'});
		expect(removeBox(made.css, made.cls).trim()).toBe(css.trim());
		expect(tickerService('x').read('').line.screen).toBe('x');
	});
});
