// «Twine СИГНАЛЫ 2», Терминал-05: формы Twine для полей К3-в приложения (П40 — app/05, П-124; ответы Т61): «Общие
// правила» игры (rulesText) и «Личные правила» персонажа (a.rulesText), голос проверки звука — записи чисел 1…9
// (soundCheck), функция «Голосовой ввод» (dictate), «громко, из динамика» (loud) у «Короткого сигнала» и своего звука
// (Т61-3 в); код настроек один у всех — свои коды и «до главы N» сняты из форм (06, 791); инструменты иконок
// (Т60-5 б), без SSTV (Т60-У19). Пакет — test-net-pack.sgpack последнего релиза signaly-app (Ф-13 б): проверки —
// «туда и обратно без потерь», не по содержанию.

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appBlockTag, appSettingsName, appSettingsTag, diffGames, gameToStory, readSgpack, storyToGame, StoryPassage} from '../signaly-app';
import {netModules} from '../signaly-actions';
import {appProblems} from '../signaly-app-check';
import {
	appModules,
	clearMenuIcon,
	copyMenuIcon,
	dropOldSettingsCodes,
	invertMenuIcon,
	menuIconDefaults,
	menuIconOf,
	menuIconSections,
	oldSettingsCodes,
	parseObject,
	shiftMenuIcon,
	soundCheckMissing,
	soundCheckOf,
	soundCheckRecorded,
	soundLoud,
	withMenuIcon,
	withSoundCheck,
	withSoundLoud
} from '../signaly-app-model';
import {codesPassageName, codesTag, CodeTable, newEntry, readCodes} from '../signaly-codes';
import {newAction} from '../../../dialogs/signaly-app/signaly-app-fields';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const root = join(__dirname, '../../../..');
const packFile = join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');

if (!existsSync(packFile)) {
	execFileSync('node', [join(root, 'signaly/tools/app-pack.mjs')], {stdio: 'inherit'});
}

const pack = readSgpack(new Uint8Array(readFileSync(packFile)));

function roundTrip(game: AppGame) {
	const r = gameToStory([], game, Object.keys(pack.files));
	const passages: StoryPassage[] = [
		{name: appSettingsName, tags: [appSettingsTag], text: r.settingsText},
		{name: codesPassageName, tags: [codesTag], text: r.codesText},
		...r.blocks.map(b => ({name: b.name, tags: [appBlockTag], text: b.text}))
	];

	return storyToGame(passages, r.files.map(f => f.path)).game;
}

const person = (id: string, data?: AppGame) => ({id, pin: '', variable: '', extra: [], phone: data ? JSON.stringify(data) : undefined});
const table = (people: ReturnType<typeof person>[]): CodeTable => ({people, codes: [newEntry()], texts: readCodes('').texts});
const refs = {games: [], glitches: [], apps: [], votes: []} as never;

describe('поля К3-в в пакете (П40): правила, голос проверки звука, «Голосовой ввод», «громко»', () => {
	it('«Голосовой ввод» — функция персонажа перед «Голосом» и в действиях терминала', () => {
		expect(appModules).toEqual(['chat', 'anon', 'delay', 'photo', 'notes', 'spy', 'hack', 'dictate', 'voice']);
		expect(netModules).toContain('dictate');
	});

	it('пакет build-118: общие и личные правила, «Голосовой ввод» — туда и обратно без отличий', () => {
		expect(typeof pack.game.rulesText).toBe('string');
		expect(pack.game.accounts.some((a: AppGame) => a.rulesText && (a.modules || []).includes('dictate'))).toBe(true);

		const built = roundTrip(pack.game);
		const nums: AppGame = {
			...pack.game,
			accounts: pack.game.accounts.map((a: AppGame) => ({...a, num: built.accounts.find((b: AppGame) => b.id === a.id).num}))
		};

		expect(diffGames(built, nums).filter(d => !['Общие переменные', 'Окна терминала «за N мин»'].includes(d.section))).toEqual([]);
		expect(built.rulesText).toBe(pack.game.rulesText);
		expect(built.accounts.map((a: AppGame) => [a.rulesText, a.modules])).toEqual(pack.game.accounts.map((a: AppGame) => [a.rulesText, a.modules]));
	});

	it('голос проверки звука, «громко» у своего звука и сигнала — туда и обратно', () => {
		const game: AppGame = JSON.parse(JSON.stringify(pack.game));

		game.soundCheck = ['win.mp3', '', 'radio.mp3'];
		game.soundSet[0] = {...game.soundSet[0], loud: true};
		game.soundSet.push({id: 'snd-lose', ev: 'lose', file: 'ev.mp3', chapter: 1, who: [], loud: false});
		game.codes[0].actions = [...(game.codes[0].actions || []), {type: 'beep', to: 'self', sound: 'err', loud: true}];

		const built = roundTrip(game);

		expect(built.soundCheck).toEqual(['win.mp3', '', 'radio.mp3']);
		expect(built.soundSet.map((x: AppGame) => x.loud)).toEqual(game.soundSet.map((x: AppGame) => x.loud));
		expect(built.codes[0].actions.at(-1)).toEqual({type: 'beep', to: 'self', sound: 'err', loud: true});
	});
});

describe('голос проверки звука (soundCheck): записи чисел 1…9', () => {
	it('запись числа; пустые в конце не пишутся; все пустые — поля нет', () => {
		const one = withSoundCheck({}, 3, ' три.mp3 ');

		expect(one.soundCheck).toEqual(['', '', 'три.mp3']);
		expect(soundCheckOf(one, 3)).toBe('три.mp3');
		expect(soundCheckOf(one, 9)).toBe('');
		expect(soundCheckMissing(one)).toEqual([1, 2, 4, 5, 6, 7, 8, 9]);
		expect('soundCheck' in withSoundCheck(one, 3, '')).toBe(false);

		const all = [1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((g, d) => withSoundCheck(g, d, `${d}.mp3`), {} as AppGame);

		expect(all.soundCheck).toHaveLength(9);
		expect(soundCheckMissing(all)).toEqual([]);
		expect(withSoundCheck(all, 9, '').soundCheck).toHaveLength(8);
		expect(soundCheckRecorded(withSoundCheck(one, 7, 'семь.mp3'))).toEqual([3, 7]);
	});

	it('«Проверка»: 1–2 записи — предупреждение (приложение берёт записи от трёх), 0 и 3+ — нет', () => {
		const warns = (soundCheck: string[]) => appProblems({soundCheck}).filter(p => p.text.startsWith('Голос проверки звука')).length;

		expect([warns([]), warns(['a.mp3']), warns(['a.mp3', '', 'b.mp3']), warns(['a.mp3', 'b.mp3', 'c.mp3'])]).toEqual([0, 1, 1, 0]);
	});
});

describe('«громко, из динамика» (Т61-3 в)', () => {
	it('свой звук: без поля громко только «мини-игра: провал»; совпало с умолчанием — поля нет', () => {
		expect(soundLoud({ev: 'lose'})).toBe(true);
		expect(soundLoud({ev: 'note'})).toBe(false);
		expect(withSoundLoud({ev: 'note'}, true)).toEqual({ev: 'note', loud: true});
		expect(withSoundLoud({ev: 'note', loud: true}, false)).toEqual({ev: 'note'});
		expect(withSoundLoud({ev: 'lose'}, false)).toEqual({ev: 'lose', loud: false});
		expect(withSoundLoud({ev: 'lose', loud: false}, true)).toEqual({ev: 'lose'});
	});

	it('новый «Короткий сигнал»: в провале мини-игры и перегреве — сразу громко, в остальных — нет', () => {
		expect(newAction('beep', true, refs, true)).toEqual({type: 'beep', to: 'self', loud: true});
		expect(newAction('beep', true, refs)).toEqual({type: 'beep', to: 'self'});
		expect(newAction('notify', true, refs, true).loud).toBeUndefined();
	});
});

describe('код настроек один у всех (06, 791): старые свои коды и «до главы N»', () => {
	it('сколько осталось и «Убрать»: settingsCodeTo и settingsCode персонажей; прочее не трогается', () => {
		const t = table([person('1', {name: 'А', login: '111', settingsCode: '1111'}), person('2', {name: 'Б', login: '222'}), person('3')]);
		const game: AppGame = {settingsCode: '0000', settingsCodeTo: 2, masterCode: '12345678'};

		expect(oldSettingsCodes(game, t)).toEqual({to: 2, people: ['1']});

		const r = dropOldSettingsCodes(game, t);

		expect(r.game).toEqual({settingsCode: '0000', masterCode: '12345678'});
		expect(r.table.people.map(p => parseObject(p.phone))).toEqual([{name: 'А', login: '111'}, {name: 'Б', login: '222'}, undefined]);
		expect(r.table.people[1]).toBe(t.people[1]);
		expect(oldSettingsCodes(r.game, r.table)).toEqual({to: 0, people: []});
	});

	it('«Проверка» пакета build-118 — без предупреждения о старых кодах', () => {
		expect(appProblems(pack.game).filter(p => p.text.includes('больше не действуют'))).toEqual([]);
	});
});

describe('конструктор иконок (Т60-5 б): очистить, инвертировать, сдвинуть, скопировать', () => {
	it('разделы — без SSTV; своя иконка sstv в пакете не трогается', () => {
		expect(menuIconSections).not.toContain('sstv');
		expect(menuIconDefaults.sstv).toBeUndefined();

		const own = ['1'.repeat(9), ...Array(8).fill('0'.repeat(9))];

		expect(withMenuIcon({menuIcons: {sstv: own}}, 'spy', menuIconOf({}, 'hack')).menuIcons.sstv).toEqual(own);
	});

	it('«Очистить» — пустая своя иконка; «Инвертировать» дважды — как было, поля нет', () => {
		expect(clearMenuIcon({}, 'dok').menuIcons.dok).toEqual(Array(9).fill('0'.repeat(9)));

		const inv = invertMenuIcon({}, 'kod');

		expect(inv.menuIcons.kod[0]).toBe('000100010');
		expect(invertMenuIcon(inv, 'kod').menuIcons).toBeUndefined();
	});

	it('«Сдвинуть» — по кругу, без потерь: вправо и влево, 9 раз вниз — как было', () => {
		const right = shiftMenuIcon({}, 'zdn', 0, 1);

		expect(right.menuIcons.zdn[1]).toBe('100000000');
		expect(shiftMenuIcon(right, 'zdn', 0, -1).menuIcons).toBeUndefined();
		expect(shiftMenuIcon({}, 'dok', -1, 0).menuIcons.dok[0]).toBe(menuIconDefaults.dok[1]);

		let g: AppGame = {};

		for (let i = 0; i < 9; i++) {
			g = shiftMenuIcon(g, 'svz', 1, 0);
		}
		expect(g.menuIcons).toBeUndefined();
	});

	it('«Скопировать иконку…» — нынешняя (своя или по умолчанию) другой вкладки или раздела', () => {
		expect(copyMenuIcon({}, 'data', 'notes').menuIcons.data).toEqual(menuIconDefaults.notes);

		const own = clearMenuIcon({}, 'spy');

		expect(copyMenuIcon(own, 'hack', 'spy').menuIcons.hack).toEqual(own.menuIcons.spy);
		expect(copyMenuIcon(own, 'spy', 'spy')).toBe(own);
	});
});
