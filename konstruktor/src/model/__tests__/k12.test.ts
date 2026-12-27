// Конструктор-12: новая игра, образцы экранов, свои детали, слова без одной игры.
import {readAppearance} from '../../../../src/util/signaly/signaly-appearance';
import {storyToGame} from '../../../../src/util/signaly/signaly-app';
import {newKind, readKinds, withKinds} from '../../../../src/util/signaly/signaly-kinds';
import {engineVersionIn, signalyEngineVersion} from '../../../../src/util/signaly/signaly-appearance';
import {readVariables} from '../../../../src/util/signaly/signaly-variables';
import {storyFromTwee} from '../../../../src/util/twee';
import type {Story} from '../../../../src/store/stories';
import {baseCss, withBase} from '../base-styles';
import {checkGame, noteKey} from '../build-check';
import {chaptersOf} from '../chapters';
import {deskScreens, homeOf} from '../home';
import {newGame, newGameNames} from '../new-game';
import {freeOwnName, mergeOwn, missingFor, OwnPart, packPart, placedPassages, placePart, readOwn, writeOwn} from '../own-parts';
import {codeBits, parseParts} from '../parts';
import {sampleGroups, samples} from '../samples';
import {isScreen, writeTwee} from '../story-file';
import {addBox, ownBoxes, styleItems} from '../styles';
import {notesOf, readNotes, writeNotes} from '../take';

const story = (title = 'Старый маяк'): Story => storyFromTwee(newGame(title).text);
const start = (s: Story) => s.passages.find(p => p.id === s.startPassage)!;
const check = (s: Story, media: string[] = ['media/fonts/DSEG7Classic-Regular.woff2'], app: string[] = []) => checkGame({...s, start: start(s).name}, storyToGame(s.passages).game, media, app);
const add = (s: Story, name: string, text: string, tags: string[] = []): Story => ({...s, passages: [...s.passages, {...s.passages[0], id: name, name, tags, text}]});

describe('Новая игра', () => {
	const made = newGame('Старый маяк');
	const s = storyFromTwee(made.text);
	const {game} = storyToGame(s.passages);

	it('открывается, начинается с «Начала», экраны — по порядку в главе', () => {
		expect(s.name).toBe('Старый маяк');
		expect(start(s).name).toBe(newGameNames.start);
		expect(engineVersionIn(s.script)).toBe(signalyEngineVersion);
		expect(chaptersOf(s.passages)).toEqual([{items: ['Начало', 'Главный экран', 'Файлы для всех', 'Дверь', 'За дверью', 'Дверь открыли'], name: 'Глава 1'}]);
		expect(homeOf(s)).toBe('Главный экран');
	});
	it('«Проверка» пустая: ни ошибок, ни недоделок, ни замечаний, все файлы на месте', () => {
		expect(check(s)).toEqual({bad: [], files: [], fine: [], look: [], todo: []});
	});
	it('без единой строки кода', () => {
		s.passages.filter(isScreen).forEach(p => expect(codeBits(p.text)).toEqual([]));
	});
	it('два персонажа со своими кодами входа, файл, задание и код — связаны', () => {
		expect(game.accounts.map((a: {name: string}) => a.name)).toEqual(['Персонаж 1', 'Персонаж 2']);
		expect(new Set([...game.accounts.map((a: {login: string}) => a.login), game.masterCode, ...game.codes.map((c: {code: string}) => c.code)]).size).toBe(4);
		expect(game.blocks).toHaveLength(1);
		expect(JSON.stringify(game.blocks[0])).toContain(game.codes[0].code);
		expect(game.tasks[0].doneEvent).toBe(game.codes[0].actions[0].name);
	});
	it('первая сборка — номер 1', () => {
		expect(game.version || 0).toBe(0);
	});
	it('каждая новая — со своим номером и своими кодами', () => {
		const b = newGame('Старый маяк');

		expect(b.ifid).not.toBe(made.ifid);
		expect(b.text).not.toBe(made.text);
		expect(made.ifid).toMatch(/^[\dA-F]{8}-[\dA-F]{4}-4[\dA-F]{3}-[89AB][\dA-F]{3}-[\dA-F]{12}$/);
	});
	it('название с любыми знаками не ломает экран', () => {
		const odd = story('Д\'Арк & [[Ко]] <<1>> $x "2"');

		expect(odd.name).toBe('Д\'Арк & [[Ко]] <<1>> $x "2"');
		expect(codeBits(start(odd).text)).toEqual([]);
		expect(check(odd).bad).toEqual([]);
	});
	it('файл — буква в букву после чтения и записи', () => {
		expect(writeTwee(made.text, s.passages.map(p => ({...p, was: p.name})))).toBe(made.text);
	});
});

describe('Образцы экранов', () => {
	const s = story();
	const g = {home: homeOf(s), people: ['Первый', 'Второй']};

	it('есть главный экран, меню, файл, замок, видео, голосование, тревога; названия и номера разные', () => {
		expect(samples.map(x => x.id)).toEqual(expect.arrayContaining(['home', 'menu', 'file', 'lock', 'video', 'vote', 'alarm']));
		expect(new Set(samples.map(x => x.id)).size).toBe(samples.length);
		expect(new Set(samples.map(x => x.name)).size).toBe(samples.length);
		expect(sampleGroups.every(group => samples.some(x => x.group === group))).toBe(true);
	});
	it.each(samples.map(x => [x.name, x] as const))('«%s»: детали без кода, рамки известны, ошибок нет', (_, sample) => {
		const made = placePart(s, sample.make(g), sample.tags);
		const next = add({...s, passages: placedPassages(s, made), stylesheet: made.stylesheet}, 'Образец', made.text, sample.tags);
		const found = check(next);

		expect(codeBits(made.text)).toEqual([]);
		expect(made.stylesheet).toBe(s.stylesheet);
		expect(found.bad).toEqual([]);
		expect(found.todo).toEqual([]);
		expect(found.look.filter(n => /величина/.test(n.text))).toEqual([]);
		[...made.text.matchAll(/class="([^"]+)"/g)].forEach(m => expect(baseCss).toContain(`.${m[1]}`));
	});
	it('в чужой истории без общих рамок правила добавляются — и только нужные', () => {
		const css = withBase('body { color: red; }', '<div class="t-head">А</div>', ['t-red']);

		expect(css).toContain('.t-head {');
		expect(css).toContain('data-tags~="t-red"');
		expect(css).not.toContain('.t-box');
		expect(withBase(css, '<div class="t-head">Б</div>', ['t-red'])).toBe(css);
	});
	it('проявление приходит вместе со своим движением', () => {
		expect(withBase('', '<div class="t-in">А</div>')).toContain('@keyframes t-in');
	});
	it('голосование — с персонажами этой игры', () => {
		expect(samples.find(x => x.id === 'vote')!.make(g).text).toMatch(/"Первый"[^]*"Второй"/);
	});
});

describe('Главный экран и пульт — по тому, что на них стоит', () => {
	const screens = [
		{name: 'А', tags: [], text: '<<sg-bridge>>'},
		{name: 'Б', tags: [], text: '<<sg-systems>><</sg-systems>>'},
		{name: 'В', tags: ['sg-stay'], text: '<<link "x">><<sg-got "bell" send>><</link>>'},
		{name: 'Г', tags: [], text: '<<link "x">><<sg-got "bell" send>><</link>>'}
	];

	it('плитки мест важнее файлов, вместе — важнее всего', () => {
		expect(homeOf({passages: screens, startPassage: ''})).toBe('Б');
		expect(homeOf({passages: [...screens, {name: 'Д', tags: [], text: '<<sg-bridge>>\n<<sg-systems>><</sg-systems>>'}], startPassage: ''})).toBe('Д');
		expect(homeOf({passages: [{id: '1', name: 'Е', tags: [], text: ''}, {id: '2', name: 'Ж', tags: [], text: ''}], startPassage: '2'})).toBe('Ж');
	});
	it('пульт — экран, с которого терминал не уходит и где «делают вид, что пришло»', () => {
		expect(deskScreens(screens)).toEqual(['В']);
	});
});

describe('Свои детали', () => {
	const from = (() => {
		let s = story('Первая');
		const one = addBox(s.stylesheet, 'Табличка');
		const two = addBox(one.css, 'Записка');
		const css = withKinds(two.css, {kinds: [...readKinds(two.css)!.kinds, newKind('neon', 'Неон', '#ff00ff')], places: []});

		s = {...s, stylesheet: css, passages: s.passages.map(p => (p.name === 'StoryInit' ? {...p, text: '<<set $lamp to 2>> /* Лампа */\n<<set $other to 5>> /* Другое */'} : p))};
		return {css, one: one.cls, s, two: two.cls};
	})();
	const text = `<div class="${from.two}">Лампа: <span class="sg-value"><<= $lamp>></span> <<link "Дальше">><<goto "Чердак">><</link>><div class="${from.one}"><span class="neon">Знак</span></div></div>`;
	const kept = packPart(from.s, text, 'Записка с табличкой');

	it('запоминает рамки, виды и величины — только свои', () => {
		expect(kept.boxes).toEqual({[from.one]: 'Табличка', [from.two]: 'Записка'});
		expect(kept.kinds!.map(k => k.cls)).toEqual(['neon']);
		expect(kept.vars!.map(v => [v.name, v.value])).toEqual([['lamp', 2]]);
	});
	it('в другой игре рамки получают свободные номера, даже если такие уже заняты', () => {
		const to = story('Вторая');
		const busy = addBox(to.stylesheet, 'Совсем другая');
		const placed = placePart({...to, stylesheet: busy.css}, kept);
		const names = ownBoxes(placed.stylesheet);
		const [outer, inner] = [...placed.text.matchAll(/class="(vid-\d+)"/g)].map(m => names[m[1]]);

		expect([outer, inner]).toEqual(['Записка', 'Табличка']);
		expect(names[busy.cls]).toBe('Совсем другая');
		expect(readKinds(placed.stylesheet)!.kinds.map(k => k.cls)).toContain('neon');
		expect(readVariables(placed.init!).variables.map(v => v.name)).toEqual(['lamp']);
		expect(placed.added).toEqual(['рамка «Табличка»', 'рамка «Записка»', 'вид кнопки «Неон»', 'величина «Лампа»']);
		expect(readAppearance(placed.stylesheet)).toEqual(readAppearance(to.stylesheet));
	});
	it('второй раз и у себя дома ничего не двоится', () => {
		const again = placePart(from.s, kept);

		expect(again).toEqual({added: [], stylesheet: from.s.stylesheet, text});
		const to = story('Вторая');
		const first = placePart(to, kept);
		const next = {...to, passages: placedPassages(to, first), stylesheet: first.stylesheet};

		expect(placePart(next, kept)).toEqual({added: [], stylesheet: first.stylesheet, text: first.text});
	});
	it('чего завести нельзя — называет', () => {
		expect(missingFor(from.s, text)).toEqual(['экран «Чердак» — выберите, куда вести']);
		expect(missingFor(from.s, '<<sg-image "media/img/lamp.png">>', [])).toEqual(['файл «media/img/lamp.png» — положите его в папку игры']);
	});
	it('рамка, у которой в стилях нет названия, приезжает как есть, с движением', () => {
		const s = {...from.s, stylesheet: `${from.css}\n@keyframes shake { to { left: 1px; } }\n.wob { animation: shake 1s; }\n.wob img { width: 10px; }\n`};
		const placed = placePart(story('Вторая'), packPart(s, '<div class="wob">А</div>', 'Дрожь'));

		['@keyframes shake', '.wob {', '.wob img'].forEach(x => expect(placed.stylesheet).toContain(x));
	});
	it('файл деталей: туда и обратно; чужой — словами; битая запись пропускается', () => {
		const part: OwnPart = {...kept, art: 'data:image/jpeg;base64,AAAA', date: '2026-12-28', from: 'Первая', id: 'own1'};

		expect(readOwn(writeOwn([part]))[0]).toMatchObject(part);
		expect(() => readOwn('{"a":1}')).toThrow('Это не файл своих деталей.');
		expect(() => readOwn('нет')).toThrow('Это не файл своих деталей.');
		expect(readOwn(JSON.stringify({kind: 'konstruktor-own-parts', parts: [{id: 'x'}, null, {...part, art: 'javascript:1'}]})).map(p => [p.id, p.art])).toEqual([['own1', undefined]]);
	});
	it('из файла берётся только новое; то же имя — с номером', () => {
		const part: OwnPart = {id: 'own1', name: 'А', text: '1'};

		expect(mergeOwn([part], [part])).toEqual({parts: [part], put: 0});
		expect(mergeOwn([part], [{id: 'own1', name: 'А', text: '2'}])).toEqual({parts: [part, {id: 'own2', name: 'А 2', text: '2'}], put: 1});
		expect(freeOwnName([part], 'Б')).toBe('Б');
	});
	it('деталь остаётся деталью: разбирается без кода', () => {
		expect(parseParts(kept.text).filter(p => p.type !== 'gap')).toHaveLength(1);
		expect(codeBits(kept.text)).toEqual([]);
	});
});

it('название рамки — из её комментария в стилях, у любой рамки', () => {
	expect(styleItems('/* вид «Бегущая» */\n.zz { color: red; }', ['<div class="zz">'])[0]).toMatchObject({own: false, title: 'Бегущая'});
});

describe('«Так и задумано» в «Проверке»', () => {
	const s = add(story(), 'Чулан', '<<link "Звонок">><<sg-net event "bell">><</link>> [[Дальше|Нет такого]] <<if setup.phone("event", "nobody") gt 0>>А<</if>>');
	const {game} = storyToGame(s.passages);
	const run = (fine: string[]) => checkGame({...s, start: start(s).name}, game, [], [], undefined, fine);
	const before = run([]);

	it('недоделка уходит в свой список, ошибка — нет', () => {
		expect(before.todo.map(n => n.title)).toContain('Событие «nobody»');
		const all = [...before.bad, ...before.todo].map(noteKey);
		const after = run(all);

		expect(after.bad).toEqual(before.bad);
		expect(after.todo).toEqual([]);
		expect(after.fine).toEqual(before.todo);
	});
	it('место на экране сдвинулось — строка та же; слова поменялись — снова на виду', () => {
		const note = {place: {at: 10, kind: 'screen' as const, name: 'Чулан'}, text: 'что-то', title: 'Экран «Чулан»'};

		expect(noteKey({...note, place: {...note.place, at: 99}})).toBe(noteKey(note));
		expect(noteKey({...note, text: 'другое'})).not.toBe(noteKey(note));
	});
	it('хранится в самой истории; у кого отметок нет — экран записывается как раньше', () => {
		const empty = notesOf([]);

		expect(writeNotes(empty)).not.toContain('fine');
		expect(readNotes(writeNotes({...empty, fine: ['a|b']})).fine).toEqual(['a|b']);
	});
});
