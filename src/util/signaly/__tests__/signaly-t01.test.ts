// «Twine СИГНАЛЫ», Терминал-01 (блок К0 плана claude/21; главный редактор — Twine, Т44-1 а): формы Twine
// для механик приложения П25–П31 — мини-игры (П-91), камера на QR (П-105), развилки (П-106), кнопки у
// кода (П-107), виды перехвата (П-104). Образец — test-net-pack signaly-app П31 (build после П31), game.json
// — как после «Сохранить» редактора приложения (SG.normalize); app-t01.problems.json — строки SG.problems
// редактора для образца и для варианта app-t01-bad.json (только мини-игры, кнопки, шпионаж).

import {readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {
	AppGame,
	appBlockTag,
	appSettingsName,
	appSettingsTag,
	diffGames,
	gameToStory,
	jsonText,
	readSettings,
	readSgpack,
	storyToGame,
	StoryPassage,
	writeSettings
} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {
	newBranch,
	newBtn,
	newBtnStep,
	newFork,
	newGame,
	normBranch,
	normBtn,
	normBtnStep,
	normFork,
	normGame,
	normWhen,
	spyKindsOf
} from '../signaly-app-games';
import {actionTypes, appModules, appRefs, phoneSensors} from '../signaly-app-model';
import {codesPassageName, codesTag, readCodes} from '../signaly-codes';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name));
const pack = readSgpack(new Uint8Array(fixture('app-test-net-pack-p31.sgpack')));
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const keys = (x: AppGame) => Object.keys(x).sort();

function apply(passages: StoryPassage[], game: AppGame, files: string[]) {
	const r = gameToStory(passages, game, files);
	let out = passages.filter(p => !r.removeBlocks.includes(p.name));
	const put = (name: string, tags: string[], text: string) => {
		const at = out.findIndex(p => p.name === name);

		out = at === -1 ? [...out, {name, tags, text}] : out.map((p, i) => (i === at ? {...p, text} : p));
	};

	put(appSettingsName, [appSettingsTag], r.settingsText);
	put(codesPassageName, [codesTag], r.codesText);
	r.blocks.forEach(b => put(b.name, [appBlockTag], b.text));
	if (r.initText !== undefined) {
		put('StoryInit', [], r.initText);
	}
	return {passages: out, result: r};
}

describe('те же поля, что у редактора приложения (образец П31)', () => {
	const games: AppGame[] = pack.game.games;
	const codes: AppGame[] = pack.game.codes;

	it('в образце есть все виды игр, развилки, кнопки и виды перехвата', () => {
		expect(new Set(games.map(x => x.kind))).toEqual(new Set(['voice2', 'slider', 'code', 'wires', 'qr', 'qr2']));
		expect(games.some(x => x.forks.length)).toBe(true);
		expect(codes.some(c => c.buttons.length)).toBe(true);
		expect(pack.game.accounts.some((a: AppGame) => a.spyCodes.length)).toBe(true);
	});

	it('normGame / normFork / normBranch не меняют игры редактора', () => {
		games.forEach(x => expect(normGame(copy(x))).toEqual(x));
		games.forEach(x => x.forks.forEach((f: AppGame) => expect(normFork(copy(f))).toEqual(f)));
		games.forEach(x => x.forks.forEach((f: AppGame) => f.branches.forEach((b: AppGame) => expect(normBranch(copy(b))).toEqual(b))));
	});

	it('normBtn / normBtnStep / normWhen не меняют кнопки и «когда» редактора', () => {
		codes.forEach(c => c.buttons.forEach((b: AppGame) => expect(normBtn(copy(b))).toEqual(b)));
		codes.forEach(c => c.buttons.forEach((b: AppGame) => b.steps.forEach((s: AppGame) => expect(normBtnStep(copy(s))).toEqual(s))));
		codes.forEach(c => expect(normWhen(copy(c.when))).toEqual(c.when));
	});

	it('«+ Добавить» пишет те же ключи, что редактор', () => {
		expect(keys(newGame())).toEqual(keys(games[0]));
		const fork = games.find(x => x.forks.length)!.forks[0];

		expect(keys(newFork())).toEqual(keys(fork));
		expect(keys(newBranch())).toEqual(keys(fork.branches[0]));
		expect(newFork().branches.map((b: AppGame) => b.name)).toEqual(['ИСХОД 1', 'ИСХОД 2']);
		const btn = codes.find(c => c.buttons.length)!.buttons[0];

		expect(keys(newBtn())).toEqual(keys(btn));
		expect(keys(newBtnStep())).toEqual(keys(btn.steps[0]));
		expect(newGame()).toMatchObject({kind: 'voice2', name: 'Два выбора', title: 'ВЫБЕРИТЕ ВЕРНОЕ', pairs: [{q: '', ok: '', no: ''}]});
	});

	it('пределы как в приложении', () => {
		const x = normGame({stages: 99, cuts: 9, wires: 3, coopOpts: 7, qrEvery: 0, qrList: [' A ', ''], qrBy: {aA: ' Q ', aB: ''}, kind: 'нет'});

		expect([x.stages, x.cuts, x.wires, x.coopOpts, x.qrEvery, x.kind]).toEqual([50, 3, 3, 4, 2, 'voice2']);
		expect(x.qrList).toEqual(['A']);
		expect(x.qrBy).toEqual({aA: 'Q'});
		expect(normBtnStep({afterMin: 1.256, level: 7}).afterMin).toBe(1.26);
		expect(normBtnStep({level: 7}).level).toBe(3);
		expect(normFork({after: 0, sec: 9999, var: '$v '}).after).toBe(99);
		expect(normFork({var: '$v '}).var).toBe('v');
	});

	it('виды перехвата: свои — как есть; у старого пакета — из общих настроек', () => {
		pack.game.accounts.forEach((a: AppGame) => expect(spyKindsOf(a, pack.game.spy)).toEqual(a.spyKinds));
		expect(spyKindsOf({id: 'x'}, {})).toEqual({text: 1, sound: 1, video: 0});
		expect(spyKindsOf({id: 'x'}, {sound: 'text', video: true, videoWho: 'x'})).toEqual({text: 1, sound: 0, video: 1});
		expect(spyKindsOf({id: 'y'}, {sound: 'sound', video: true, videoWho: 'x'})).toEqual({text: 0, sound: 1, video: 0});
	});

	it('действия, функции, датчики — как в редакторе', () => {
		expect(actionTypes).toEqual(expect.arrayContaining(['game', 'spykind']));
		expect(appModules).toEqual(expect.arrayContaining(['spy', 'hack']));
		expect(phoneSensors).toContain('hands');
	});
});

describe('история: туда и обратно', () => {
	const {passages, result} = apply([], pack.game, Object.keys(pack.files));
	const settings = passages.find(p => p.name === appSettingsName)!.text;
	const built = storyToGame(passages, result.files.map(f => f.path)).game;
	const nums: AppGame = {...pack.game, accounts: pack.game.accounts.map((a: AppGame) => ({...a, num: built.accounts.find((b: AppGame) => b.id === a.id).num}))};

	it('номера персонажей из пакета сохраняются (свободный номер не забирает чужой num)', () => {
		const want = pack.game.accounts.filter((a: AppGame) => a.num).map((a: AppGame) => [a.id, a.num]);

		expect(want.length).toBeGreaterThan(0);
		want.forEach(([id, num]: string[]) => expect([id, built.accounts.find((b: AppGame) => b.id === id).num]).toEqual([id, num]));
		expect(new Set(built.accounts.map((a: AppGame) => a.num)).size).toBe(built.accounts.length);
	});

	it('мини-игры — по строке <<app-game>>, не в <<app-general>>', () => {
		expect((settings.match(/<<app-game>>/g) ?? []).length).toBe(pack.game.games.length);
		expect(JSON.parse(/<<app-general>>(.*?)<<\/app-general>>/.exec(settings)![1])).not.toHaveProperty('games');
		// JSON одной строкой: ни команд SugarCube, ни ссылок карты Twine внутри.
		settings
			.split('\n')
			.filter(line => line.startsWith('<<app-game>>'))
			.map(line => line.slice('<<app-game>>'.length, -'<</app-game>>'.length))
			.forEach(json => expect(json).not.toMatch(/<<|>>|\[\[|\]\]/));
	});

	it('пакет из истории = пакет редактора: мини-игры, кнопки, шпионаж', () => {
		expect(built.games).toEqual(pack.game.games);
		expect(built.codes.filter((c: AppGame) => c.buttons?.length).map((c: AppGame) => c.buttons)).toEqual(
			pack.game.codes.filter((c: AppGame) => c.buttons.length).map((c: AppGame) => c.buttons)
		);
		const spy = (a: AppGame) => [a.id, a.spyCode, a.spyFake, a.hackFreq, a.spyKinds, a.spyCam, a.spyCodes];

		expect(built.accounts.map(spy)).toEqual(pack.game.accounts.map(spy));
		const acts = (g: AppGame) => JSON.stringify([...g.codes, ...g.rules].map(c => c.actions.filter((a: AppGame) => ['game', 'spykind'].includes(a.type))));

		expect(acts(built)).toEqual(acts(pack.game));
	});

	it('«Опубликовать пакет» и «Загрузить» не видят отличий в тех же данных', () => {
		const diff = diffGames(built, nums);

		expect(diff.filter(d => ['Мини-игры', 'Коды', 'Персонажи'].includes(d.section))).toEqual([]);
	});

	it('мини-игры — отдельным разделом отличий', () => {
		const was = {...nums, games: nums.games.slice(1)};
		const now = {...nums, games: nums.games.map((x: AppGame, i: number) => (i === 1 ? {...x, stages: x.stages + 1} : x))};
		const d = diffGames(was, now).find(s => s.section === 'Мини-игры')!;

		expect(d.added).toEqual([nums.games[0].name]);
		expect(d.changed).toEqual([nums.games[1].name]);
		expect(diffGames(was, now).find(s => s.section === 'Общие настройки')).toBeUndefined();
	});

	it('старая история: мини-игры в <<app-general>> читаются и пишутся строками', () => {
		const g = normGame({id: 'old', name: 'Старая'});
		const old = `<<app-general>>${jsonText({title: 'Т', games: [g]})}<</app-general>>`;
		const game = readSettings(old).game;

		expect(game.games).toEqual([g]);
		const text = writeSettings(game);

		expect(text).toContain('<<app-game>>');
		expect(JSON.parse(/<<app-general>>(.*?)<<\/app-general>>/.exec(text)![1])).toEqual({title: 'Т'});
		expect(readSettings(text).game.games).toEqual([g]);
	});

	it('пакет без мини-игр: пустой список — не отличие', () => {
		const g = copy(nums);

		delete g.games;
		expect(diffGames(g, {...g, games: []})).toEqual([]);
	});

	it('списки для форм: мини-игры, шпионаж, функции персонажей', () => {
		const refs = appRefs(passages, readCodes(passages.find(p => p.name === codesPassageName)!.text));

		expect(refs.games).toEqual(pack.game.games.map((x: AppGame) => ({id: x.id, name: x.name})));
		expect(refs.spy.mode).toBe(pack.game.spy.mode);
		expect(refs.accounts.find(a => a.id === 'aT')!.modules).toEqual(expect.arrayContaining(['spy', 'hack']));
	});
});

describe('проверка истории — как SG.problems редактора', () => {
	const expected: {pack: string[]; bad: string[]} = JSON.parse(fixture('app-t01.problems.json').toString('utf8'));
	const bad: AppGame = JSON.parse(fixture('app-t01-bad.json').toString('utf8'));
	const keep = (t: string) => /Мини-игра «|, кнопка |Шпионаж: у/.test(t);
	const lines = (g: AppGame) => appProblems(g).map(p => `${p.level}: ${p.text}`).filter(keep);

	it('образец — без замечаний по мини-играм, кнопкам и шпионажу', () => {
		expect(lines(pack.game)).toEqual(expected.pack);
	});

	it('ошибки и предупреждения — те же строки и порядок', () => {
		const g = copy(pack.game);

		g.games = [...g.games, ...bad.games];
		g.codes = [...g.codes, ...bad.codes];
		g.accounts.forEach((a: AppGame) => Object.assign(a, bad.accounts[a.id] ?? {}));
		expect(lines(g)).toEqual(expected.bad);
	});

	it('коды прослушки — в общей проверке повторов', () => {
		const g = copy(pack.game);

		g.accounts[1].spyCode = g.accounts[0].login;
		expect(appProblems(g).some(p => p.level === 'error' && p.text.includes('повторяется') && p.text.includes('код прослушки'))).toBe(true);
	});
});
