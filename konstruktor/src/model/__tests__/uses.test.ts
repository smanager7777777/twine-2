// Конструктор-07: «Где используется», карточки словами и проба задания, кода и события. Пакет — нейтральный.
import {emptyDict} from '../names';
import {codeLimits, codeTool, fileWhen, phoneNames, ruleChapter, ruleWhen, taskOpensWhen, taskWhom} from '../phone-phrases';
import {waysToTask} from '../phone-side';
import {codeTrial, eventStart, recordTrial, taskTrial} from '../try-start';
import {eventsIn, makeUses, partOf, usesOf} from '../uses';

const game = {
	accounts: [
		{badge: 'ID-1', id: 'a1', name: 'Первый', num: '1'},
		{id: 'a2', name: 'Второй', num: '2'}
	],
	apps: [{id: 'tl', name: 'Щуп', who: ['a1']}],
	blocks: [{id: 'f1', items: [{text: 'Наберите 4711221 на насосе.'}], readActions: [{name: 'read-1', type: 'event'}], title: 'Записка', who: ['a2']}],
	chapters: [{id: 'c1', name: 'Глава 1'}, {id: 'c2', name: 'Глава 2'}],
	codes: [
		{actions: [{name: 'valve', type: 'event'}, {op: 'done', task: 't1', type: 'task'}], app: 'tl', chapter: 2, code: '4711221', id: 'k1', note: 'Вентиль', room: 'rm', roomSt: 'better', when: [{op: '>=', value: '2', var: 'gate'}], who: ['a2']},
		{actions: [], app: 'look', code: '4711221', id: 'k2', note: 'Вентиль: осмотреть', who: []}
	],
	games: [{id: 'g1', name: 'Насос', okActions: [{op: 'open', task: 't2', type: 'task'}], qrList: ['4711221']}],
	rooms: [{code: '99', id: 'rm', name: 'Отсек'}],
	rules: [{actions: [{name: 'late', type: 'event'}], event: 'valve', id: 'r1', name: 'Поздно', on: 'event'}],
	shared: [{name: 'gate', value: 0}, {name: 'mine', personal: true}],
	tasks: [
		{doneEvent: 'late', id: 't1', mode: 'one', open: 'event', openEvent: 'valve', openMin: 7, title: 'Починить', who: ['a1', 'a2']},
		{after: ['t1'], chapter: 2, id: 't2', mode: 'team', open: 'manual', title: 'Проверить', who: ['a2']}
	]
};
const passages = [
	{name: 'Главный', tags: [], text: '<<sg-bridge>><<sg-system "Насос" var "$pump" goto "Насос" tasks "t1,t2">><</sg-bridge>>'},
	{name: 'Насос', tags: [], text: 'Стоит.\n<<link "Пуск">><<sg-net event "valve">><</link>>'},
	{name: 'Почта', tags: [], text: '<<sg-messages>><<sg-message "1-А" to "2" code "4711221" on "late" off "valve">><</sg-messages>>'},
	{name: 'Е: поздно', tags: ['sg-event'], text: '<<sg-event setup.phone("event", "late") gt 0>>\n<<goto "Насос">>'},
	{name: 'Объявления', tags: ['sg-announce'], text: '<<sg-announce "Гудок" event "valve" text "У-у" done "horn">>'},
	{name: 'Каскад', tags: [], text: '<<sg-cascade winevent "all-ok" var "$c">><<sg-cascade-row code "77" event "horn">><</sg-cascade>>'},
	{name: 'Коды', tags: ['sg-codes'], text: '"valve"'}
];
const ix = makeUses(game, passages);
const short = (list: ReturnType<typeof usesOf>) => list.map(u => `${u.sends ? '→ ' : ''}${u.what} «${u.title}»: ${u.how}`);

describe('«Где используется»', () => {
	it('событие: кто присылает и кто ждёт — телефоны и экраны', () => {
		expect(short(usesOf(ix, {kind: 'event', name: 'Valve'}))).toEqual([
			'→ QR-код «Вентиль»: присылает его',
			'Правило «Поздно»: срабатывает от него',
			'Задание «Починить»: открывается от него',
			'→ Экран «Насос»: присылает его',
			'Экран «Почта»: строка пропадает после него',
			'Объявление «Гудок»: звучит после него'
		]);
		expect(ix.events).toEqual(['all-ok', 'horn', 'late', 'read-1', 'valve']);
		expect(short(usesOf(ix, {kind: 'event', name: 'horn'}))).toEqual(['→ Объявление «Гудок»: присылает его, когда договорено', 'Экран «Каскад»: поломка починена, когда оно пришло']);
		expect(short(usesOf(ix, {kind: 'event', name: 'all-ok'}))).toEqual(['→ Экран «Каскад»: присылает его, когда всё починено']);
	});
	it('задание: код, игра, цепочка, плитка', () => {
		expect(short(usesOf(ix, {id: 't1', kind: 'task'}))).toEqual(['QR-код «Вентиль»: выполняет его', 'Задание «Проверить»: ждёт, пока оно не выполнено', 'Экран «Главный»: плитка системы ждёт его выполнения']);
		expect(short(usesOf(ix, {id: 't2', kind: 'task'}))[0]).toBe('Мини-игра «Насос»: открывает его — при победе');
	});
	it('код: тот же QR, игра, текст файла, экран; служебные экраны не в счёт', () => {
		const list = usesOf(ix, {code: '4711221', id: 'k1', kind: 'code'});

		expect(short(list)).toEqual([
			'QR-код «Вентиль: осмотреть»: тот же QR — другим прибором или в другой главе',
			'Мини-игра «Насос»: его сканируют в этой игре',
			'Файл «Записка»: написан в тексте',
			'Экран «Почта»: показывает этот QR-код'
		]);
		expect(list[2].place).toEqual({id: 'f1', kind: 'file'});
	});
	it('события экрана — по его нынешнему тексту; место — деталь', () => {
		expect(eventsIn(ix, passages[1])).toEqual(['valve']);
		expect(eventsIn(ix, {...passages[1], text: '<<sg-net event "new-one">>'})).toEqual(['new-one']);

		const use = usesOf(ix, {kind: 'event', name: 'valve'}).find(u => u.title === 'Насос')!;

		expect(use.place.kind === 'screen' && partOf(passages[1].text, use.place.at)).toBeTruthy();
	});
});

describe('карточки словами', () => {
	const n = phoneNames(game, {...emptyDict, vars: {gate: 'Ворота'}});

	it('действия и условия', () => {
		expect(n.action({name: 'valve', type: 'event'}, true)).toEqual({what: 'прислать событие «valve»', whom: 'терминалу и правилам'});
		expect(n.action({blocks: ['f1'], to: ['a2'], type: 'open'}, true)).toEqual({what: 'открыть файл «Записка»', whom: 'Второй'});
		expect(n.action({name: 'mine', op: 'add', type: 'term', value: -2}, true)).toEqual({what: '«mine» − 2', whom: 'тому, кто отсканировал'});
		expect(n.action({co: true, op: 'open', task: 't1', type: 'task'}, true)).toEqual({what: 'задание «Починить» — открыть', whom: '(у всех участников)'});
		expect(n.when({op: '>=', value: '2', var: 'gate', win: 5})).toBe('«Ворота» не меньше 2 за последние 5 мин');
	});
	it('задание и код', () => {
		expect(taskWhom(game.tasks[0], n)).toBe('Первый, Второй — одному из них, выбирает назначающий');
		expect(taskOpensWhen(game.tasks[0], n)).toBe('когда пришло событие «valve»; не позже 7-й минуты главы');
		expect(taskOpensWhen(game.tasks[1], n)).toBe('когда его откроет QR-код, правило или мастер и после задания «Починить»');
		expect(codeTool(game.codes[0], game)).toBe('Щуп');
		expect(codeLimits(game.codes[0], n, game)).toEqual(['с главы 2', 'отсек «Отсек» — улучшен', '«Ворота» не меньше 2']);
	});
	it('каждое действие телефона имеет фразу', () => {
		const {actionTypes} = jest.requireActual('../../../../src/util/signaly/signaly-app-model');

		actionTypes.forEach((type: string) => expect(n.action({type}, true).what).not.toMatch(/другое действие|undefined/));
	});
});

describe('проба задания, кода и события', () => {
	it('задание: прежние выполнены, событие пришло, чем выполнить', () => {
		expect(taskTrial(ix, 't2', 'Главный')).toMatchObject({screen: 'Главный', start: {acc: 'a2', chapter: 2, done: ['t1'], task: {id: 't2'}}});
		expect(taskTrial(ix, 't1', 'Главный')).toMatchObject({screen: 'Почта', setup: {got: {'event|valve|': 1}}});
		expect(waysToTask(game, 't1', 'done').map(w => [w.kind, w.id])).toEqual([['code', 'k1']]); // правило «Поздно» запускает тот же код
		expect(waysToTask(game, 't2', 'open').map(w => w.id)).toEqual(['g1']);
		expect(taskTrial(ix, 'нет', 'Главный')).toBeUndefined();
	});
	it('код: глава, отсек, условие верно, телефон того, кому он', () => {
		expect(codeTrial(ix, 'k1', 'Главный')).toMatchObject({
			screen: 'Почта',
			setup: {vars: {gate: 2}},
			start: {acc: 'a2', chapter: 2, rooms: {rm: 'better'}, ways: [{app: 'tl', code: '4711221'}]}
		});
	});
	it('событие: экран, где его ждут', () => {
		expect(eventStart(ix, 'valve', 'Главный')).toMatchObject({screen: 'Почта', start: {acc: 'a2', send: 'valve'}});
	});
});

describe('файл, предмет, отсек, правило, мини-игра, счётчик (КН-08)', () => {
	const more = {
		...game,
		apps: [{chapter: 2, id: 'tl', name: 'Щуп', start: false, who: ['a1']}],
		blocks: [...game.blocks, {chapter: 2, id: 'f2', mOf: 'f1', title: 'Записка', who: ['a1']}],
		cabinet: {stealGame: 'g1'},
		duel: {fallInfo: 'f2'},
		codes: [...game.codes, {actions: [{app: 'tl', to: 'self', type: 'app'}, {room: 'rm', st: 'open', type: 'room'}, {game: 'g1', to: 'self', type: 'game'}], code: '555', id: 'k3', note: 'Ящик', opens: ['f1'], who: ['a1']}],
		rooms: [{byCh: {2: 'open'}, code: '99', id: 'rm', name: 'Отсек', status: 'locked'}],
		rules: [
			...game.rules,
			{actions: [{blocks: ['f1'], to: ['a2'], type: 'open'}, {name: 'gate', op: 'add', type: 'term', value: 1}], chapter: 2, id: 'r2', minutes: 5, name: 'Записка сама', on: 'chapter'},
			{acc: '', actions: [{name: 'horn', type: 'event'}], chapters: [2], id: 'r3', name: 'Ворота', on: 'var', op: '>=', value: '2', var: 'gate'}
		]
	};
	const screens = [...passages, {name: 'Архив', tags: [], text: '<<link "Открыть">><<sg-record "f1" from "2">><</link>><<if $gate gte 2>>Да<</if>>'}];
	const ix2 = makeUses(more, screens);
	const n = phoneNames(more, {...emptyDict, vars: {gate: 'Ворота'}});

	it('где используется', () => {
		expect(short(usesOf(ix2, {id: 'f1', kind: 'file'}))).toEqual(['Файл «Записка»: вариант «М» этого файла', 'QR-код «Ящик»: открывает его', 'Правило «Записка сама»: открывает его', 'Экран «Архив»: открывает его на терминале']);
		expect(short(usesOf(ix2, {id: 'f2', kind: 'file'}))).toEqual(['Приложение «потасовка»: открывает его тем, кто был рядом']);
		expect(short(usesOf(ix2, {id: 'tl', kind: 'item'}))).toEqual(['QR-код «Вентиль»: код для этого предмета', 'QR-код «Ящик»: даёт этот предмет']);
		expect(short(usesOf(ix2, {id: 'look', kind: 'item'}))).toEqual(['QR-код «Вентиль: осмотреть»: код для этого предмета']);
		expect(short(usesOf(ix2, {id: 'rm', kind: 'room'}))).toEqual(['QR-код «Вентиль»: QR-код внутри этого отсека', 'QR-код «Ящик»: открывает его']);
		expect(short(usesOf(ix2, {id: 'g1', kind: 'game'}))).toEqual(['QR-код «Ящик»: запускает её', 'Приложение «медицинский шкаф»: в ней идёт эта игра']);
		expect(short(usesOf(ix2, {kind: 'var', name: 'gate'}))).toEqual([
			'QR-код «Вентиль»: смотрит на него',
			'→ Правило «Записка сама»: меняет его',
			'Правило «Ворота»: срабатывает от него',
			'Экран «Архив»: на экране'
		]);
		expect(short(usesOf(ix2, {id: 'a2', kind: 'person'}))).toEqual(['Правило «Записка сама»: действие — ему']);
	});

	it('правило и файл словами', () => {
		expect(ruleWhen(more.rules[0], n)).toBe('когда пришло событие «valve»');
		expect(ruleWhen(more.rules[1], n)).toBe('через 5 мин после начала главы 2');
		expect(ruleWhen({...more.rules[1], minutes: 0}, n)).toBe('сразу в начале главы 2');
		expect(ruleWhen(more.rules[2], n)).toBe('когда «Ворота» не меньше 2, только в главе 2');
		expect(more.rules.map(ruleChapter)).toEqual([0, 2, 2]);
		expect([{chapter: 0}, {}, {chapter: 2, start: true}].map(fileWhen)).toEqual(['выдан до игры', 'с главы 1 — когда его откроют', 'сам, в начале главы 2']);
	});

	it('проба: чей телефон, глава, что сделать самой', () => {
		expect(recordTrial(ix2, 'file', 'f2', 'Главный')).toMatchObject({start: {acc: 'a1', act: {id: 'f2', kind: 'file'}, chapter: 2}});
		expect(recordTrial(ix2, 'item', 'tl', 'Главный')).toMatchObject({start: {acc: 'a1', chapter: 2, ways: [{code: '4711221'}]}});
		expect(recordTrial(ix2, 'room', 'rm', 'Главный')).toMatchObject({start: {chapter: 2, rooms: {}, ways: [{code: '99'}, {code: '4711221'}]}});
		expect(recordTrial(ix2, 'rule', 'r3', 'Главный')).toMatchObject({screen: 'Каскад', start: {act: {kind: 'rule'}, chapter: 2}});
		expect(recordTrial(ix2, 'person', 'a1', 'Главный')).toMatchObject({start: {acc: 'a1', ways: [{code: '555'}]}});
		expect(recordTrial(ix2, 'game', 'нет', 'Главный')).toBeUndefined();
	});
});
