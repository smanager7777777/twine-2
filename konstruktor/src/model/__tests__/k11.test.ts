// Конструктор-11: «Проверка» с местами, поиск и замена, пакеты «до игры», свой размер QR, следы прогона. История — нейтральная.
import {storyFromTwee} from '../../../../src/util/twee';
import {jsonText, storyToGame} from '../../../../src/util/signaly/signaly-app';
import {wordsContext} from '../../words-context';
import {assemble} from '../assemble';
import {checkGame} from '../build-check';
import {printSheet} from '../prints';
import {badReplacement, likeWas, replaceFound, searchGame, visible} from '../search';
import {makeUses} from '../uses';

const row = (name: string, value: object) => `<<app-${name}>>${jsonText(value)}<</app-${name}>>`;
const code = (n: string, phone: object) => `<<sg-entry "${n}" "Насос" where phone>>\n<<sg-phone>>${jsonText(phone)}\n<</sg-entry>>`;
const story = storyFromTwee(`:: StoryTitle
Проба


:: StoryData
{"ifid": "11111111-1111-4111-8111-111111111112", "format": "SugarCube", "format-version": "2.37.3", "start": "Мост"}


:: StoryInit
<<set $door to "насос">>


:: Мост
<<if $door is "насос">>НАСОС ''стоит''. Насос гудит.<</if>>
[[Насос|Насос]] <<link "Включить насос">><<sg-net event "насос">><<goto "Насос">><</link>>
<<sg-image "media/img/pump.jpg">>


:: Насос
Главный нас''ос''. [[Дальше|Нигде]] <<= $nothing>>


:: Папка/Записка о насосе [app-block]
<<app-block "f1" chapter 1 more '{"comment":"про насос","story":true,"audio":"doc/a.mp3"}'>>
Насос **стоит**, насос молчит.


:: Коды [sg-codes]
<<sg-person "1" "Первый" phone '{"id":"a1","name":"Первый","login":"1111"}'>>
${code('1234567890123456', {actions: [{name: 'насос', type: 'event'}], answer: 'Это насос "А".', id: 'k1', note: 'Насос', opens: ['f9']})}


:: Объявления [sg-announce]
<<sg-announce "Насос" event "no-such" text "Насос остановлен">>


:: Приложение [app-settings]
${row('general', {masterCode: '7654321', version: 1})}
${row('chapter', {name: 'Первая'})}
${row('task', {after: ['t9'], chapter: 1, id: 't1', title: 'Насос: починить', who: ['a1']})}
${row('rule', {actions: [], event: 'насос', id: 'r1', name: 'Насос включён', on: 'event'})}
${row('rule', {actions: [{name: 'x', type: 'term'}], id: 'r2', name: 'Счётчик', on: 'var', var: 'нет'})}
${row('game', {id: 'g1', kind: 'quiz', name: 'Викторина'})}
${row('dep', {id: 'd1', name: 'Тяга'})}
${row('res', {id: 'rs1', name: 'Порошок', var: 'нет'})}
${row('psy', {id: 'p1', title: 'Опрос'})}
`);
const passages = story.passages.map(p => ({name: p.name, tags: p.tags, text: p.text}));
const {game} = storyToGame(passages);
const ix = makeUses(game, passages);

test('у каждой ошибки и недоделки — своё место', () => {
	const {bad, files, look, todo} = checkGame({passages, script: '', stylesheet: ''}, game, [], [], ix);
	const at = (list: typeof bad, text: string) => list.find(n => `${n.title}: ${n.text}`.includes(text))?.place;

	expect([...bad, ...look, ...todo].filter(n => !n.place)).toEqual([]);
	expect(at(bad, 'ведёт на экран «Нигде»')).toMatchObject({kind: 'screen', name: 'Насос'});
	expect((at(bad, 'ведёт на экран «Нигде»') as {at: number}).at).toBeGreaterThan(10);
	expect(at(bad, 'открывает удалённый блок')).toEqual({id: 'k1', kind: 'code'});
	expect(at(bad, 'удалённое задание')).toEqual({id: 't1', kind: 'task'});
	expect(at(bad, 'общей переменной «нет» нет')).toEqual({id: 'r2', kind: 'rule'});
	expect(at(bad, 'нет ни одного вопроса')).toEqual({id: 'g1', kind: 'game'});
	expect(at(bad, 'не выбран персонаж')).toEqual({id: 'd1', kind: 'dep'});
	expect(at(bad, 'не выбран ведущий')).toEqual({id: 'p1', kind: 'psy'});
	expect(at(bad, 'нужна личная переменная')).toEqual({id: 'rs1', kind: 'res'});
	expect(at(look, 'nothing')).toMatchObject({kind: 'screen', name: 'Насос'});
	expect(at(todo, 'Правило «Насос включён»')).toEqual({id: 'r1', kind: 'rule'});
	expect(at(todo, 'Объявление «Насос»')).toEqual({id: 'Насос', kind: 'announce'});
	expect(at(todo, 'Событие «no-such»')).toEqual({id: 'no-such', kind: 'event'});
	expect(files.map(f => [f.path, f.place?.kind])).toEqual([['media/app/doc/a.mp3', 'file'], ['media/img/pump.jpg', 'screen']]);
});

describe('поиск и замена', () => {
	const words = wordsContext(story, story);
	const find = (q: string, o = {}, list = passages) => searchGame(list, q, o, ix, words);
	const apply = (now: string, q = 'насос', o = {}) => {
		const changes = replaceFound(passages, find(q, o), now, q, o);

		return (name: string) => changes.find(c => c.passage.name === name);
	};

	it('находит слова везде, имена и условия не трогает', () => {
		const list = find('насос');
		const open = (area: string) => list.filter(f => f.area === area && !f.locked).map(f => `${f.label}: ${f.before}[${f.hit}]${f.after}`);

		expect(open('Экраны')).toEqual(['Текст: [НАСОС] стоит. Насос гудит.', 'Текст: НАСОС стоит. [Насос] гудит.', 'Надпись: [Насос]', expect.stringContaining('Включить [насос]')]);
		expect(open('Файлы телефонов')).toEqual(['Название: Записка о [насос]е', 'Заметка для себя: про [насос]', 'Текст: [Насос] стоит, насос молчит.', 'Текст: Насос стоит, [насос] молчит.']);
		expect(open('QR-коды').join()).toContain('Это [насос] "А".');
		expect(open('Объявления')).toEqual(['Текст: [Насос] остановлен']);
		expect(list.filter(f => f.locked).map(f => f.area)).toEqual(expect.arrayContaining(['Экраны', 'QR-коды', 'Объявления']));
		expect(list.every(f => f.place)).toBe(true);
		expect(find('door')).toEqual([]);
		expect(find('нас', {whole: true})).toEqual([]);
		expect(find('НАСОС', {exact: true})).toHaveLength(1);
		// «нас» и жирное «ос» — одно слово для глаз, но меняется начертание.
		expect(find('главный насос')[0].locked).toMatch(/начертание/);
	});

	it('меняет только слова: условия, события, ссылки — прежние; большие буквы — большими', () => {
		const change = apply('котёл "Б" <2>');
		const bridge = change('Мост')!.text!;

		expect(bridge).toContain('<<if $door is "насос">>');
		expect(bridge).toContain('<<sg-net event "насос">><<goto "Насос">>');
		expect(bridge).toContain('КОТЁЛ "Б" &lt;2>');
		expect(bridge).toContain('<<link "Включить котёл \\"Б\\" <2>">>');
		expect(bridge).toContain('|Насос]]');
		expect(change('Папка/Записка о насосе')).toMatchObject({name: expect.stringContaining('Записка о котёл')});
		expect(change('Папка/Записка о насосе')!.text).toContain('Котёл "Б" <2> **стоит**');

		const after = passages.map(p => ({...p, name: change(p.name)?.name ?? p.name, text: change(p.name)?.text ?? p.text}));
		const next = storyToGame(after);

		expect(next.problems).toEqual([]);
		expect(next.game.codes[0]).toMatchObject({actions: [{name: 'насос', type: 'event'}], answer: 'Это котёл "Б" <2> "А".', note: 'Котёл "Б" <2>'});
		expect(next.game.blocks[0].comment).toBe('про котёл "Б" <2>');
		expect(next.game.tasks[0].title).toBe('Котёл "Б" <2>: починить');
		expect(after.find(p => p.name === 'Объявления')!.text).toContain('<<sg-announce "Насос" event "no-such" text "Котёл \\"Б\\" <2> остановлен">>');
	});

	it('знаки команд в замену не пускает', () => {
		expect(badReplacement('<<goto>>')).toBeTruthy();
		expect(badReplacement('цена $x')).toBeTruthy();
		expect(badReplacement('100 % — «да»')).toBeUndefined();
		expect(likeWas('Насос', 'котёл', 'насос')).toBe('Котёл');
		expect(likeWas('НАСОС', 'котёл', 'насос')).toBe('КОТЁЛ');
		expect(visible("&lt;''а''&gt;", 'wiki').text).toBe('<а>');
	});
});

test('пакеты «до игры»: по одному на персонажа, у кого есть что читать', async () => {
	const logic = {
		introPack: (g: typeof game, id: string) => (id === 'a1' ? {...g, blocks: g.blocks.slice(0, 1), codes: []} : null),
		normalize: (g: typeof game) => g,
		usedFiles: () => ({'doc/a.mp3': 1})
	};
	const made = await assemble({appFiles: ['media/app/doc/a.mp3', 'media/app/doc/a.txt'], format: '{{STORY_DATA}}', intro: true, logic, read: async () => new Uint8Array([1]), story});

	expect(made.intro.map(x => x.name)).toEqual(['До игры/Первый — до игры.sgpack']);
	expect(made.put).toBe(1);
	expect((await assemble({format: '{{STORY_DATA}}', logic, story})).intro).toEqual([]);
});

test('лист QR: у кода свои размер и цвет', () => {
	const one = {code: '1234567890123456', group: 'codes' as const, mark: '', printed: '', skip: false, title: 'А'};
	const page = printSheet([one, {...one, scheme: 'gb', size: 12}], {bg: '#fff', caption: false, fg: '#000', size: 5}, 'Лист');

	expect(page).toContain('--s:5cm');
	expect(page.match(/style="--s:12cm"/g)).toHaveLength(1);
	expect(new Set([...page.matchAll(/<rect [^>]*fill="([^"]+)"/g)].map(m => m[1])).size).toBe(2);
});
