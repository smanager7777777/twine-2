// «Twine СИГНАЛЫ 2», Терминал-04: формы Twine для новых полей приложения (П38, П39 — app/05, П-122, П-123):
// свои звуки «напоминание о непрочитанном файле» и «Прочтено» (Т58-7 а), свой код настроек персонажа и
// «Раздать 1111…8888 по порядку» (Т59-2 б), «общий код до главы N» (Т59-1 а), название кода «в Функциях»,
// иконки меню 9×9 (Т56-7 а). Пакет — test-net-pack.sgpack из последнего релиза signaly-app (Ф-13 б):
// проверки — «туда и обратно без потерь», не по содержанию. Иконки по умолчанию и проверка повторов
// сверены с SG.MENU_ICONS, SG.SEC_ICONS и SG.problems приложения build-117 вне репозитория (twine2/00, раздел 5).

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appBlockTag, appSettingsName, appSettingsTag, gameToStory, readSgpack, storyToGame, StoryPassage} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {
	iconRowsOk,
	menuIconDefaults,
	menuIconOf,
	menuIconDocs,
	menuIconItems,
	menuIconSections,
	menuIconTabs,
	toggleMenuIcon,
	withMenuIcon
} from '../signaly-app-model';
import {qrList} from '../signaly-app-qr';
import {codesPassageName, codesTag, CodeTable, newEntry, readCodes} from '../signaly-codes';
import {soundEvents} from '../../../dialogs/signaly-app/signaly-app-sounds';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const root = join(__dirname, '../../../..');
const packFile = join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');

if (!existsSync(packFile)) {
	execFileSync('node', [join(root, 'signaly/tools/app-pack.mjs')], {stdio: 'inherit'});
}

const pack = readSgpack(new Uint8Array(readFileSync(packFile)));

function toStory(game: AppGame, files: string[]) {
	const r = gameToStory([], game, files);
	const passages: StoryPassage[] = [
		{name: appSettingsName, tags: [appSettingsTag], text: r.settingsText},
		{name: codesPassageName, tags: [codesTag], text: r.codesText},
		...r.blocks.map(b => ({name: b.name, tags: [appBlockTag], text: b.text}))
	];

	return {passages, files: r.files.map(f => f.path)};
}

const person = (id: string, data?: AppGame) => ({id, pin: '', variable: '', extra: [], phone: data ? JSON.stringify(data) : undefined});
const table = (people: ReturnType<typeof person>[], codes: string[] = []): CodeTable => ({
	people,
	codes: codes.map(code => ({...newEntry(), code})),
	texts: readCodes('').texts
});

describe('свои звуки: два новых события (Т58-7 а)', () => {
	it('в списке событий — remind и read, как в SOUND_EVENTS приложения', () => {
		expect(soundEvents).toEqual(['note', 'msg', 'ok', 'err', 'scan', 'glitch', 'win', 'lose', 'remind', 'read']);
	});

	it('звуки пакета на remind и read — туда и обратно без потерь', () => {
		const own = (pack.game.soundSet as AppGame[]).filter(s => ['remind', 'read'].includes(s.ev));

		expect(own.length).toBeGreaterThan(0);

		const s = toStory(pack.game, Object.keys(pack.files));

		expect(storyToGame(s.passages, s.files).game.soundSet).toEqual(pack.game.soundSet);
	});
});

// Терминал-05 (06, 791): «Раздать 1111…8888» снято — код настроек у всех 0000 (signaly-t05.test.ts).

describe('коды настроек, «до главы N», «в Функциях» — в пакете и «Проверке»', () => {
	it('туда и обратно: свой код персонажа, settingsCodeTo, funcTitle, иконки', () => {
		const game: AppGame = JSON.parse(JSON.stringify(pack.game));

		game.settingsCodeTo = 1;
		game.accounts.forEach((a: AppGame, i: number) => (a.settingsCode = String(i + 1).repeat(4)));
		game.codes[0].funcTitle = 'Открыть шлюз';
		game.menuIcons = {data: menuIconOf({}, 'notes'), dok: menuIconOf({}, 'kod')};

		const s = toStory(game, Object.keys(pack.files));
		const built = storyToGame(s.passages, s.files).game;

		expect(built.settingsCodeTo).toBe(1);
		expect(built.accounts.map((a: AppGame) => a.settingsCode)).toEqual(game.accounts.map((a: AppGame) => a.settingsCode));
		expect(built.codes.find((c: AppGame) => c.funcTitle)?.funcTitle).toBe('Открыть шлюз');
		expect(built.menuIcons).toEqual(game.menuIcons);
	});

	// Терминал-05 (06, 791): свои коды настроек не действуют — не ошибка повтора, а предупреждение (как SG.problems build-118).
	it('свой код настроек и «до главы N» — предупреждение «Проверки», не ошибка', () => {
		const lines = (g: AppGame, level: string) => appProblems(g).filter(p => p.level === level).map(p => p.text);
		const base: AppGame = {masterCode: '12345678', chapters: [{name: 'Глава 1'}], accounts: [{id: 'a1', name: 'А', login: '111'}, {id: 'a2', name: 'Б', login: '222'}], codes: [{code: '7777'}]};
		const old = {...base, accounts: [{...base.accounts[0], settingsCode: '7777'}, base.accounts[1]]};

		expect(lines(old, 'error')).toEqual([]);
		expect(lines(old, 'warn')).toEqual(expect.arrayContaining([expect.stringContaining('больше не действуют')]));
		expect(lines({...base, settingsCodeTo: 2}, 'warn')).toEqual(expect.arrayContaining([expect.stringContaining('больше не действуют')]));
		expect(lines(base, 'warn').filter(t => t.includes('больше не действуют'))).toEqual([]);
	});

	it('QR: один код настроек; свои коды персонажей и «до главы N» — нет', () => {
		const t = table([person('1', {name: 'А', login: '111', settingsCode: '1111'}), person('2', {name: 'Б', login: '222'})]);
		const rows = qrList({settingsCode: '0000', settingsCodeTo: 1}, t).filter(r => r.group === 'master');

		expect(rows.map(r => [r.code, r.label])).toEqual([['0000', 'код настроек']]);
	});
});

describe('иконки меню 9×9 (Т56-7 а)', () => {
	it('ключи — вкладки и разделы; по умолчанию — квадраты 9×9', () => {
		expect([...menuIconTabs, ...menuIconSections, ...menuIconDocs, ...menuIconItems].sort()).toEqual(Object.keys(menuIconDefaults).sort());
		Object.values(menuIconDefaults).forEach(rows => expect([rows.length, iconRowsOk(rows)?.length]).toEqual([9, 9]));
	});

	it('нажатие переключает пиксель; вернули как было — поля нет', () => {
		const one = toggleMenuIcon({}, 'spy', 0, 1);

		expect(one.menuIcons.spy[0]).toBe('110000001');
		expect(menuIconOf(one, 'spy')[0]).toBe('110000001');
		expect(toggleMenuIcon(one, 'spy', 0, 1).menuIcons).toBeUndefined();
	});

	it('«По умолчанию» убирает только свою иконку; чужие строки (не квадрат) — как по умолчанию', () => {
		const two = toggleMenuIcon(toggleMenuIcon({}, 'data', 2, 2), 'dok', 4, 4);

		expect(Object.keys(withMenuIcon(two, 'data', undefined).menuIcons)).toEqual(['dok']);
		expect(menuIconOf({menuIcons: {data: ['101', '010']}}, 'data')).toEqual(menuIconDefaults.data);
		expect(iconRowsOk(['10', '01'])).toBeUndefined();
		expect(iconRowsOk(Array(16).fill('0'.repeat(16)))?.length).toBe(16);
	});
});
