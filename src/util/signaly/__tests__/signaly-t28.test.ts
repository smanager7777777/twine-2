// Экспресс Т28 (06, 195, 196, 526, 692, 801; app/05, П-172): каналы камеры, время и помощь коллеги во взломе, счёт коротких объявлений с
// голосом, «Камеры телефонов» пакета. Умолчания сверены с логикой самого приложения.
import {readFileSync} from 'fs';
import {join} from 'path';
import * as vm from 'vm';
import {announceProblems, announceShort, newAnnounce, readAnnounceGap, readAnnounces, writeAnnounce, writeAnnounces} from '../signaly-announce';
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {appProblems, storyAppProblems} from '../signaly-app-check';
import {normTcam, terminalEventCodes} from '../signaly-app-late';
import {defaultTexts} from '../signaly-app-model';
import type {AppLogic} from '../signaly-app-run';
import {mediaPaths} from '../signaly-check';
import {signalyEngineBlock} from '../signaly-engine';
import {signalyNetModule} from '../signaly-net-module';
import {findBlocks, writeBlock} from '../signaly-screen-blocks';

let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
	SG = box.SG as AppLogic;
});

const same = (x: unknown) => JSON.parse(JSON.stringify(x));
const people = ['a', 'b'].map((id, i) => ({id, name: id.toUpperCase(), num: String(i + 1), login: `10${i}`}));
const pack = (x: AppGame = {}): AppGame => ({version: 1, title: 'П', masterCode: '99999999', accounts: people, chapters: [{id: 'c1', name: 'Первая'}], apps: [], codes: [], blocks: [], ...x});
const helpCode = {id: 'k1', code: 'ПМ-1', label: 'Помощь', who: [], answer: 'Принято', actions: [{type: 'event', name: 'hack-help'}]};
const passagesOf = (x: AppGame, screens: Array<[string, string]> = []) => {
	const story = gameToStory([], x, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		...screens.map(([name, text]) => ({name, tags: [], text}))
	] as unknown as StoryPassage[];
};
const said = (x: AppGame, text: string) => storyAppProblems(passagesOf(x, [['Экран', text]])).filter(p => p.passage === 'Экран').map(p => p.text);

it('«Камеры телефонов»: умолчания — как у приложения, туда и обратно без потерь', () => {
	[undefined, null, 'x', {}, {on: false}, {on: 0, mark: 1, who: ['a', 5]}, {who: 'a', old: 1}].forEach(v => expect(same(normTcam(v))).toEqual(same(SG.normTcam(same(v ?? null)))));
	const g = same(SG.normalize(pack({tcam: {on: true, mark: true, who: ['b']}})));
	const back = storyToGame(passagesOf(g)).game;

	expect(back.tcam).toEqual(g.tcam);
	expect(diffGames(pack(), same(SG.normalize(pack()))).filter((x: unknown) => JSON.stringify(x).includes('tcam'))).toEqual([]);
	expect(defaultTexts.tcamMark).toBe(same(SG.normalize(pack())).texts.tcamMark);
	const lost = pack({tcam: {who: ['нет']}});

	expect(appProblems(lost).some(p => /Камеры телефонов на терминале.*удалён/.test(p.text))).toBe(true);
	expect(same(SG.problems(same(SG.normalize(same(lost))))).some((p: {text: string}) => /Камеры телефонов на терминале/.test(p.text))).toBe(true);
});

it('блоки: новые слова читаются и пишутся; ролики видит «Проверка» файлов', () => {
	const camera = '<<sg-camera width 400 height 300 phones 2 clip1 "media/video/a.mp4" clip2 "media/video/b.mp4" chnoise 0.5 chsound "media/audio/s.wav">>';
	const hack = '<<sg-hack words "СТОЛ, ДОМА" time 90 timeby "7: 120" help 30 helpcode "ПМ-1" helpchance 70 helpwho "3" helpplace "left">>\n<</sg-hack>>';

	[camera, hack].forEach(text => {
		const block = findBlocks(text)[0];

		expect(block.extra).toEqual([]);
		expect(findBlocks(writeBlock(block))[0].values).toEqual(block.values);
	});
	expect(findBlocks(camera)[0].values).toMatchObject({phones: 2, clip2: 'media/video/b.mp4', chnoise: 0.5});
	expect(findBlocks(hack)[0].values).toMatchObject({time: 90, timeby: '7: 120', help: 30, helpcode: 'ПМ-1'});
	expect(mediaPaths(camera)).toEqual(['media/video/a.mp4', 'media/video/b.mp4', 'media/audio/s.wav']);
});

it('«Проверка»: камера выключена у телефонов; код помощи', () => {
	const camera = '<<sg-camera width 1 height 1 phones 1>>';
	const hack = (more: string) => `<<sg-hack words "А, Б" time 60 ${more}>><</sg-hack>>`;

	expect(said(pack(), camera)).toEqual([]);
	expect(said(pack({tcam: {on: false}}), camera).join()).toMatch(/камеру не отдают/);
	expect(said(pack({tcam: {on: false}}), '<<sg-camera width 1 height 1>>')).toEqual([]);
	expect(terminalEventCodes(pack({codes: [helpCode, {id: 'k2', code: '5', actions: [{type: 'open'}]}]}))).toEqual([{code: 'ПМ-1', event: 'hack-help', name: 'Помощь'}]);
	expect(said(pack({codes: [helpCode]}), hack('help 30 helpcode "ПМ-1"'))).toEqual([]);
	expect(said(pack(), hack(''))).toEqual([]);
	expect(said(pack(), hack('help 30')).join()).toMatch(/код не выбран/);
	expect(said(pack(), hack('help 30 helpcode "ПМ-1"')).join()).toMatch(/нет кода «ПМ-1»/);
	expect(said(pack({codes: [helpCode]}), hack('help 30 helpcode "ПМ-1" helpevent "другое"')).join()).toMatch(/«другое»/);
});

it('объявления: «важное» и «не чаще раза в N минут»', () => {
	const a = {...newAnnounce('А'), event: 'x', text: 'Т', audio: 'media/audio/a.wav'};
	const text = writeAnnounces('/* моё */', [a, {...a, name: 'Б', important: true}]);

	expect(text).not.toContain('sg-announce-gap');
	expect(readAnnounces(text).map(x => x.important)).toEqual([false, true]);
	expect(readAnnounces(writeAnnounce({...a, important: true}))[0]).toEqual({...a, important: true});
	expect(readAnnounceGap(text)).toBe(10);

	const five = writeAnnounces(text, readAnnounces(text), 5);

	expect(readAnnounceGap(five)).toBe(5);
	expect(readAnnounces(five)).toHaveLength(2);
	expect(readAnnounceGap(writeAnnounces(five, readAnnounces(five)))).toBe(5);
	expect(five.match(/sg-announce-gap/g)).toHaveLength(1);
	expect(writeAnnounces(five, readAnnounces(five), 10)).toBe(text);
	expect(readAnnounceGap(writeAnnounces(text, [], 0))).toBe(0);
	expect([a, {...a, important: true}, {...a, music: 'pause' as const}, {...a, timer: 60}, {...a, audio: ''}].map(announceShort)).toEqual([true, false, false, false, false]);
	expect(announceProblems([{...a, text: ''}]).noLine).toEqual(['А']);
	expect(announceProblems([{...a, text: ''}], 0).noLine).toEqual([]);
});

it('движок: каждая команда — один раз; модуль сети умеет камеру', () => {
	const names = [...signalyEngineBlock().matchAll(/Macro\.add\('([^']+)'/g)].map(m => m[1]);

	expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
	expect(names).toContain('sg-announce-gap');
	expect(signalyNetModule).toContain('N.camAsk');
});
