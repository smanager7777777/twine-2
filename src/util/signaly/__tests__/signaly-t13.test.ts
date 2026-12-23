// Терминал-13: Т87-1…7 «как рекомендовано» (цепочка — на 15 минут позже, сроки глав, сроки файлов, «Благодарность») и
// К4-а в Twine (app/05, П-133): три основных предмета ИНВ в форме кода, иконки предметов и приборов.
import {AppGame, gameToStory, readSettings, StoryPassage, storyToGame, writeSettings} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {
	appIconKey,
	baseTools,
	copyMenuIcon,
	defaultIcon,
	invertMenuIcon,
	menuIconDefaults,
	menuIconItems,
	menuIconOf,
	toolOf,
	withMenuIcon
} from '../signaly-app-model';
import {qrList} from '../signaly-app-qr';
import {readCodes} from '../signaly-codes';
import {chainStep, defaultFileMins, defaultTaskMins, fileNeedsMin, normTask, withoutTaskMins, withTaskMins} from '../signaly-app-tasks';
import {signalyEngineBlock} from '../signaly-engine';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

const accounts = [{id: 'a1', name: 'Один', num: '1'}, {id: 'a2', name: 'Два', num: '2'}];
const base = (x: AppGame): AppGame => ({version: 1, accounts, chapters: [{}, {}], codes: [], blocks: [], tasks: [], ...x});
const passagesOf = (pack: AppGame) => {
	const story = gameToStory([], pack, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		...story.blocks.map(b => ({name: b.name, tags: ['app-block'], text: b.text}))
	] as unknown as StoryPassage[];
};

describe('Т87-1 б: следующему в цепочке — на 15 минут позже', () => {
	const at = (tasks: AppGame[], more: AppGame = {}) =>
		Object.fromEntries(withTaskMins(base({tasks: tasks.map(t => normTask({who: ['a1'], ...t})), taskMins: {1: 45, 2: 20}, fileMins: {}, ...more})).tasks.map((t: AppGame) => [t.id, t.openMin]));

	it('цепочка из трёх — 45, 60, 75; порядок в списке не важен', () => {
		const chain = [{id: 'c', after: ['b']}, {id: 'a', open: 'event'}, {id: 'b', after: ['a']}];

		expect(chainStep).toBe(15);
		expect(at(chain)).toEqual({a: 45, b: 60, c: 75});
		expect(at([...chain].reverse())).toEqual({a: 45, b: 60, c: 75});
	});

	it('первое открыто с начала — второму срок главы; свой срок предыдущего — от него; самый поздний из «после»', () => {
		expect(at([{id: 'a'}, {id: 'b', after: ['a']}])).toEqual({a: 0, b: 45});
		expect(at([{id: 'a', open: 'event', openMin: 100}, {id: 'b', after: ['a']}])).toEqual({a: 100, b: 115});
		expect(at([{id: 'a', open: 'event', openMin: 5}, {id: 'b', after: ['a']}])).toEqual({a: 5, b: 45});
		expect(at([{id: 'a', open: 'event'}, {id: 'b', after: ['a']}, {id: 'c', open: 'event'}, {id: 'd', after: ['c', 'b']}])).toEqual({a: 45, b: 60, c: 45, d: 75});
	});

	it('задание другой главы и круг в «после» не мешают', () => {
		expect(at([{id: 'a', open: 'event'}, {id: 'b', after: ['a'], chapter: 2}])).toEqual({a: 45, b: 20});

		const loop = at([{id: 'a', after: ['b']}, {id: 'b', after: ['a']}]);

		expect(loop.a).toBeGreaterThanOrEqual(45);
		expect(loop.b).toBeGreaterThanOrEqual(45);
	});
});

describe('Т87-2 а, 3 б: сроки глав и файлов', () => {
	const files: AppGame[] = [
		{id: 'mine', title: 'Личный', story: true, chapter: 1, who: ['a1']},
		{id: 'all', title: 'Для всех', story: true, chapter: 1, who: []},
		{id: 'start', title: 'С начала', story: true, start: true, chapter: 1, who: ['a1']},
		{id: 'pre', title: 'До игры', story: true, chapter: 0, who: ['a1']},
		{id: 'opt', title: 'Необязательный', story: true, opt: true, chapter: 1, who: ['a1']},
		{id: 'own', title: 'Свой срок', story: true, openMin: 7, chapter: 1, who: ['a1']},
		{id: 'plain', title: 'Не сюжетный', chapter: 1, who: ['a1']},
		{id: 'm', title: 'Искажённый', story: true, mOf: 'mine', chapter: 1, who: ['a1']},
		{id: 'two', title: 'Вторая глава', story: true, chapter: 2, who: ['a2']}
	];
	const mins = (g: AppGame) => Object.fromEntries(withTaskMins(g).blocks.filter((b: AppGame) => b.openDef).map((b: AppGame) => [b.id, b.openMin]));

	it('файлы: только личные, которые открываются не сразу и своего срока не имеют', () => {
		expect(mins(base({blocks: files}))).toEqual({mine: defaultFileMins[1], two: defaultFileMins[2]});
		expect(mins(base({blocks: files, fileMins: {1: 33}}))).toEqual({mine: 33});
		expect(mins(base({blocks: files, fileMins: {}}))).toEqual({});
		// файл для всех — ошибка «Проверки» остаётся: срок решает автор
		expect(fileNeedsMin(files, files[1])).toBe(true);
		expect(fileNeedsMin(files, files[1], true)).toBe(false);
	});

	it('файлы раньше заданий; сроков не меняли — по умолчанию', () => {
		Object.keys(defaultTaskMins).forEach(n => expect(defaultFileMins[n]).toBeLessThan(defaultTaskMins[n]));

		const g = withTaskMins(base({tasks: [normTask({id: 't', who: ['a1'], open: 'event'})]}));

		expect(g.tasks[0]).toMatchObject({openMin: defaultTaskMins[1], openDef: defaultTaskMins[1]});
		expect(withoutTaskMins(g).tasks[0].openMin).toBe(0);
	});

	it('история → пакет → история: файл чистый, сроки — у глав; пакет редактора без сроков их не получает', () => {
		const pack = base({blocks: files.slice(0, 2), fileMins: {1: 33}});
		const built = storyToGame(passagesOf(pack)).game;

		expect(built.fileMins).toEqual({1: 33});
		expect(built.blocks.map((b: AppGame) => [b.id, b.openMin || 0])).toEqual([['mine', 33], ['all', 0]]);

		const again = passagesOf(built);

		expect(readSettings(again[0].text).game.fileMins).toEqual({1: 33});
		expect(again.some(p => p.text.includes('openDef') || p.text.includes('33,'))).toBe(false);

		const plain = storyToGame(passagesOf(base({blocks: files.slice(0, 1)}))).game;

		expect(plain).not.toHaveProperty('fileMins');
		expect(plain).not.toHaveProperty('taskMins');
		expect(plain.blocks[0].openDef).toBeUndefined();
	});

	it('история, которую публиковали в build-15: подставленные заданиям сроки снимаются при чтении', () => {
		const text = writeSettings(withTaskMins(base({tasks: [normTask({id: 't', who: ['a1'], open: 'event'})], taskMins: {1: 45}})));

		expect(text).toContain('openDef');
		expect(readSettings(text).game.tasks[0].openMin).toBe(0);
		expect(readSettings(text).game.tasks[0]).not.toHaveProperty('openDef');
	});

	it('в истории сроков не меняли — в пакет они идут явно, и обратная загрузка их не теряет', () => {
		const passages = passagesOf(base({blocks: files.slice(0, 1)}));

		passages[0].text = passages[0].text.replace(/"(task|file)Mins":\s*\{\},?/g, '');
		expect(readSettings(passages[0].text).game.taskMins).toBeUndefined();

		const built = storyToGame(passages).game;

		expect(built).toMatchObject({taskMins: defaultTaskMins, fileMins: defaultFileMins});
		expect(built.blocks[0].openMin).toBe(defaultFileMins[1]);
		expect(readSettings(gameToStory(passages, built, []).settingsText).game.fileMins).toEqual(defaultFileMins);
	});
});

describe('Т87-4…6: «Благодарность» — снимок и «открыть через»', () => {
	const text = '/* */\n<<sg-ticker "Start">>';

	it('слова photo и late пишутся, читаются и известны движку', () => {
		const phones = {...defaultPhones, photo: 'color' as const, late: 0};
		const args = /Macro\.add\('sg-phones'[\s\S]*?\);/.exec(signalyEngineBlock())![0];

		expect(writePhones(phones)).toBe('<<sg-phones photo color late 0>>');
		expect(writePhones(defaultPhones)).toBe('');
		expect(readTicker(writeTicker(text, {...readTicker(text, 'Start'), phones}), 'Start').phones).toEqual(phones);
		['photo', 'late'].forEach(w => expect(args).toContain(`'${w}'`));
	});
});

describe('К4-а: предметы ИНВ', () => {
	const tool = (codes: AppGame[], apps: AppGame[] = []) => passagesOf(base({masterCode: '99999999', codes, apps}));

	it('код у «осмотреть» — не «прибор удалён»; тот же код у другого предмета — не повтор', () => {
		const say = (codes: AppGame[]) => storyAppProblems(tool(codes)).map(p => p.text).join('\n');

		expect(say([{id: 'k', code: 'QR1', app: 'look', answer: 'х'}, {id: 'k2', code: 'QR1', app: 'use', answer: 'у'}, {id: 'k3', code: 'QR1', answer: 'общий'}])).not.toMatch(/прибор удалён|повторяется/);
		expect(say([{id: 'k', code: 'QR1', app: 'нет', answer: 'х'}])).toMatch(/прибор удалён/);
		expect(say([{id: 'k', code: 'QR1', app: 'look', answer: 'х'}, {id: 'k2', code: 'QR1', app: 'look', answer: 'у'}])).toMatch(/повторяется.*ОСМОТРЕТЬ/);
	});

	it('«прибор» кода: прибор пакета или основной предмет', () => {
		expect(baseTools.map(t => t.id)).toEqual(['look', 'use', 'spec']);
		expect(toolOf([{id: 'd', name: 'Д'}], 'd')?.name).toBe('Д');
		expect(toolOf([], 'spec')?.name).toBe('ОСОБОЕ');
		expect(toolOf([], '')).toBeUndefined();
		expect(toolOf([], 'x')).toBeUndefined();
	});

	it('QR для печати: код трёх предметов и общий — одна наклейка', () => {
		const passages = tool([{id: 'k', code: 'QR1', app: 'look'}, {id: 'k2', code: 'QR1', app: 'use'}, {id: 'k3', code: 'QR1'}, {id: 'k4', code: 'QR1', app: 'd'}], [{id: 'd', name: 'Датчик'}]);
		const rows = qrList(storyToGame(passages).game, readCodes(passages[1].text)).filter(r => r.code === 'QR1');

		expect(rows.map(r => r.group)).toEqual(['codes', 'devices']);
	});

	it('иконки: предметы — 9×9; у прибора своя — app-<id>, без своей — общая', () => {
		menuIconItems.forEach(k => {
			expect(menuIconDefaults[k]).toHaveLength(9);
			menuIconDefaults[k].forEach(r => expect(r).toMatch(/^[01]{9}$/));
		});

		const k = appIconKey('d');
		const own = invertMenuIcon({apps: [{id: 'd'}]}, k);

		expect(k).toBe('app-d');
		expect(menuIconOf({}, k)).toEqual(menuIconDefaults.apps);
		expect(own.menuIcons[k]).not.toEqual(menuIconDefaults.apps);
		// скопировали общую — своей нет
		expect(copyMenuIcon(own, k, 'apps').menuIcons).toBeUndefined();

		const common = withMenuIcon({}, 'apps', menuIconDefaults.look);

		expect(defaultIcon(common, k)).toEqual(menuIconDefaults.look);
		expect(menuIconOf(common, k)).toEqual(menuIconDefaults.look);
	});

	it('иконки прибора и предмета проходят историю → пакет', () => {
		const icons = {look: menuIconDefaults.use, 'app-d': menuIconDefaults.spec};

		expect(storyToGame(passagesOf(base({apps: [{id: 'd', name: 'Датчик'}], menuIcons: icons}))).game.menuIcons).toEqual(icons);
	});
});
