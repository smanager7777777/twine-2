// Конструктор-06: проба — терминал и телефон рядом. Пакет — нейтральный, правила те же, что у телефонов (logic.js).
import {readFileSync} from 'fs';
import {join} from 'path';
import vm from 'vm';
import {fakeStory} from '../../../../src/test-util';
import {emptyDict} from '../names';
import {parseCond} from '../cond';
import {accOf, answersOf, chapterNumber, phoneSide, sendersOf} from '../phone-side';
import {emptySetup, eventSetups, satisfy} from '../satisfy';
import {tryStory} from '../try-story';
import {openedFiles, pastRules} from '../../try-net';
import {goodName, terminalHears, wireNames, wireText, wireWhom} from '../wire';

const game = {
	accounts: [
		{id: 'a1', name: 'Первый', num: '1', profession: 'Техник'},
		{id: 'a2', name: 'Второй', num: '2'}
	],
	blocks: [{actions: [], id: 'f1', readActions: [{name: 'read-1', type: 'event'}], title: 'Записка', who: ['a2']}],
	codes: [
		{actions: [{name: 'valve', type: 'event'}], app: 'look', code: '4711', id: 'k1', qrName: 'Вентиль', who: []},
		{actions: [{name: 'gate', op: 'add', type: 'term', value: 1}], code: '4712', id: 'k2', label: 'Черновик агента (Н1)', opens: ['f1'], variants: [{who: ['a1']}]}
	],
	rooms: [{code: '99', id: 'rm', name: 'Отсек'}],
	rules: [
		{acc: 'a2', actions: [{name: 'gate-2', type: 'event'}], id: 'r1', name: 'Ворота', on: 'var', var: 'gate'},
		{actions: [{name: 'late', type: 'event'}], id: 'r2', name: 'По времени', on: 'chapter'},
		{actions: [{title: 'ОК', to: ['a2'], type: 'notify'}], event: 'pump', id: 'r3', name: 'Насос', on: 'event'}
	],
	tasks: [{doneEvent: 'pump-2', id: 't1', title: 'Починить', who: ['a1']}]
};

describe('phoneSide', () => {
	it('кто и чем присылает событие', () => {
		expect(sendersOf(game, 'Valve')).toEqual([{app: 'look', code: '4711', id: 'k1', kind: 'code', title: 'Вентиль', who: []}]);
		expect(sendersOf(game, 'read-1')).toEqual([{id: 'f1', kind: 'file', title: 'Записка', who: ['a2']}]);
		// правило по переменной — то, что её меняет
		expect(sendersOf(game, 'gate-2')).toEqual([expect.objectContaining({code: '4712', kind: 'code', who: ['a1']})]);
		expect(sendersOf(game, 'late')).toEqual([{id: 'r2', kind: 'rule', title: 'По времени', who: []}]);
		expect(sendersOf(game, 'нет такого')).toEqual([]);
	});

	it('кому что-то даёт событие терминала', () => {
		expect(answersOf(game, 'pump')).toEqual({any: true, who: ['a2']});
		expect(answersOf(game, 'pump-2')).toEqual({any: true, who: ['a1']});
		expect(answersOf(game, 'x')).toEqual({any: false, who: []});
	});

	it('чей телефон нужен детали и чего она ждёт', () => {
		expect(phoneSide('<<sg-net notify "А" "Б" to "2">>', emptySetup(), game).acc).toBe('a2');
		expect(phoneSide('<<sg-net event "pump">>', emptySetup(), game).acc).toBe('a2');
		expect(phoneSide('<<if setup.phone("event", "read-1") gt 0>>да<</if>>', emptySetup(), game)).toEqual({acc: 'a2', waits: ['read-1']});
		expect(phoneSide('<<sg-message "1-А" to "Второй" code "4711" on "m-1" off "m-2">>', emptySetup(), game)).toEqual({acc: 'a2', waits: ['m-1']});
		expect(phoneSide('Просто текст', satisfy(parseCond('setup.phone("event", "valve", "1") gt 0'), true, emptySetup()), game)).toEqual({acc: 'a1', waits: ['valve']});
		expect(phoneSide('Просто текст', emptySetup(), game)).toEqual({acc: undefined, waits: []});
		expect(accOf(game, 'техник')).toBe('a1');
	});

	it('номер главы по её названию', () => {
		expect([chapterNumber('Глава 2', 3), chapterNumber('Финал', 3), chapterNumber('Пролог', 3), chapterNumber('Пульт', 3), chapterNumber(undefined, 3), chapterNumber('Глава 7', 3)]).toEqual([2, 3, 0, 1, 1, 3]);
	});
});

describe('satisfy', () => {
	it('личная переменная и открытый экран', () => {
		const s = satisfy(parseCond('passage() is "Насос" and sgPersonal("hacks", "2") gte 3'), true, emptySetup());

		expect(s).toMatchObject({personal: [{acc: '2', name: 'hacks', value: 3}], screen: 'Насос', unknown: []});
	});
});

describe('eventSetups', () => {
	it('до события переменная другая, событие ещё не пришло, глава уже идёт', () => {
		const {after, before} = eventSetups(parseCond('passage() is "Насос" and $fail is 0 and setup.phone("event", "x") gt 0 and setup.ch() gte 2'));

		expect(after).toMatchObject({chapter: 2, got: {'event|x|': 1}, screen: 'Насос', vars: {fail: 0}});
		expect(before).toMatchObject({chapter: 2, got: {}, vars: {fail: 1}});
		expect(eventSetups(parseCond('setup.trip("tr") is ""'))).toMatchObject({after: {trip: {id: 'tr', st: ''}}, before: {trip: {id: 'tr', st: 'wait'}}});
	});
});

describe('журнал', () => {
	const n = wireNames(game, {...emptyDict, events: {pump: 'Насос включён', valve: 'Черновик агента (Н1)'}, vars: {gate: 'Ворота'}});
	const msg = (kind: string, body: object, to: string[], from = 'phone') => wireText({body, kind, t: 'msg', to}, n, from);

	it('сообщения словами', () => {
		expect(msg('event', {name: 'pump'}, ['role:master'], 'terminal')).toEqual({text: 'событие «pump» (Насос включён)', whom: 'правилам телефонов'});
		expect(msg('event', {name: 'никому'}, ['role:master'], 'terminal')!.text).toContain('на телефонах его никто не ждёт');
		expect(msg('event', {name: 'valve'}, ['role:terminal'])).toEqual({text: 'событие «valve»', whom: 'терминалу'});
		expect(msg('open', {blocks: ['f1']}, ['num:2', 'acc:a2'])).toEqual({text: 'открыть: «Записка»', whom: 'Второй'});
		expect(msg('code', {code: '4712'}, ['role:terminal'])!.text).toBe('введён код «Записка»');
		expect(msg('code', {code: '4711'}, ['role:terminal'])!.text).toBe('введён код «Вентиль»');
		expect(msg('stand', {}, ['all'])).toBeUndefined();
	});

	it('общее состояние словами, служебное — молча', () => {
		const set = (key: string, value: unknown, more: object = {}) => wireText({key, t: 'set', value, ...more}, n, 'phone');

		expect(set('var:gate', undefined, {add: 1})).toEqual({text: '«Ворота» +1', whom: 'всем'});
		expect(set('var:gate@a2', 0)!.text).toBe('«Ворота» (Второй) = 0');
		expect(set('room:rm', {st: 'open'})!.text).toBe('отсек «Отсек» — открыт');
		expect(set('task:t1@a1', {st: 'done'})!.text).toBe('задание «Починить» — выполнено');
		expect(set('alarm@a2', {on: true, title: 'ТРЕВОГА'})).toEqual({text: 'авария «ТРЕВОГА»', whom: 'Второй'});
		expect(set('chapter', {n: 2})!.text).toBe('глава 2');
		expect([set('radio', {}), set('voxhave:x', {}), set('idle:a1', {}), wireText({t: 'stat'}, n, 'phone')]).toEqual([undefined, undefined, undefined, undefined]);
		expect(wireWhom(['all'], n)).toBe('всем');
		expect(goodName('Черновик агента (Н6)')).toBe('');
	});

	it('ждёт ли терминал событие', () => {
		expect(terminalHears(['<<sg-event setup.phone("event", "valve") gt 0>>'], 'VALVE')).toBe(true);
		expect(terminalHears(['текст valve'], 'valve')).toBe(false);
	});
});

describe('прошедшие главы', () => {
	const rules = [
		{
			emit: [
				{key: 'var:tile', t: 'set', value: 2},
				{delay: 60000, key: 'var:late', t: 'set', value: 1},
				{key: 'alarm', t: 'set', value: {on: true}},
				{body: {blocks: ['f1']}, kind: 'open', t: 'msg', to: ['acc:a1']}
			],
			id: 'c1',
			key: 'chapter',
			n: 1,
			on: 'state'
		},
		{emit: [{body: {blocks: ['f2', 'f3']}, delay: 5, kind: 'open', t: 'msg', to: ['all']}], id: 'c2', key: 'chapter', n: 2, on: 'state'},
		{emit: [{key: 'room:rm', t: 'set', value: {st: 'open'}}], id: 'v', key: 'var:tile', on: 'state', test: {}},
		{emit: [{key: 'var:x', t: 'set', value: 1}], event: 'pump', id: 'e', on: 'event'}
	];

	it('от начала глав остаются переменные и отсеки — без тревог, сообщений и сроков', () => {
		expect(pastRules(rules).map(r => [r.id, r.emit.map((e: any) => e.key)])).toEqual([['c1', ['var:tile']], ['v', ['room:rm']]]); // eslint-disable-line @typescript-eslint/no-explicit-any
	});

	it('файлы прежних глав у телефона уже открыты, нынешней — только те, что сразу', () => {
		expect(openedFiles(rules, 1)).toEqual({a1: ['f1']});
		expect(openedFiles(rules, 2)).toEqual({a1: ['f1']});
		expect(openedFiles(rules, 3)).toEqual({a1: ['f1'], all: ['f2', 'f3']});
	});
});

describe('tryStory', () => {
	const story = fakeStory(1);
	const p = (name: string, text: string, tags: string[] = []) => ({...story.passages[0], id: name, name, tags, text});

	Object.assign(story, {
		passages: [
			p('Насос', 'Вода'),
			p('Е: раз', '<<sg-event stay setup.phone("event", "valve") gt 0>>', ['sg-event']),
			p('Е: снова', '<<sg-event repeat priority 2 $a is 0 and passage() is "Насос">>\n<<goto "Дом">>', ['sg-event']),
			p('Е: долго', '<<sg-event delay 600 stay setup.phone("event", "x") gt 0>>', ['sg-event'])
		],
		script: 'var свой = 1;'
	});
	const made = tryStory(story, {event: 'Е: долго', net: {state: {'var:a': 1}, url: 'ws://proba:8790'}, screen: 'Насос', setup: emptySetup()});
	const text = (name: string) => made.passages.find(x => x.name === name)!.text;

	it('первый экран ставит значения и открывает выбранный; сама история не тронута', () => {
		expect(made.startPassage).toBe('kk-try');
		expect(made.passages[0].text).toBe('<<run setup.kkTry()>><<goto "Насос">>');
		expect(made.script.startsWith('var свой = 1;')).toBe(true);
		expect(story.passages[2].text).toContain('<<sg-event repeat priority 2 $a is 0');
	});

	it('пробуемое событие ждать не нужно, повторы не срабатывают сразу', () => {
		expect(text('Е: долго')).toBe('<<sg-event delay 1 stay setup.phone("event", "x") gt 0>>');
		expect(text('Е: снова')).toBe('<<sg-event repeat priority 2 setup.kkGate("Е: снова", ($a is 0 and passage() is "Насос"))>>\n<<goto "Дом">>');
		expect(text('Е: раз')).toBe('<<sg-event stay setup.phone("event", "valve") gt 0>>');
	});

	it('скрипт пробы — настоящий JavaScript', () => {
		expect(() => new vm.Script(made.script)).not.toThrow();
		expect(made.script).not.toContain('</script');
	});
});

describe('правила пакета', () => {
	it('те же, что у телефона: logic.js собирает их для центра', () => {
		const box: any = {}; // eslint-disable-line @typescript-eslint/no-explicit-any

		box.window = box;
		vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
		expect(typeof box.SG.centerRules).toBe('function');
		expect(typeof box.SG.taskKeysOf).toBe('function');
		expect(typeof box.SG.taskLast).toBe('function');
	});
});
