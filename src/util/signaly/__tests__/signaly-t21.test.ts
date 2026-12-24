// Экспресс Т21 (К10, К11; app/05, П-156, П-157): временный перехват, подмена, заслонка, горячая линия, чужие записи — пакет туда и
// обратно, «Проверка». Номер линии на терминале — finale-play.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {appRefs, defaultTexts} from '../signaly-app-model';
import {readCodes} from '../signaly-codes';
import {moduleOwners, normAir, normHack, normLine, normSpy, normTemp, normWave} from '../signaly-app-spyhack';
import {normStoryBlock} from '../signaly-app-story';

const passagesOf = (pack: AppGame) => {
	const story = gameToStory([], pack, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		...story.blocks.map(b => ({name: b.name, tags: ['app-block'], text: b.text}))
	] as unknown as StoryPassage[];
};
const pack = (x: AppGame): AppGame => ({
	version: 1, masterCode: '99999999', accounts: [{id: 'a1', name: 'Один', num: '1', login: '1'}], chapters: [{id: 'c1', name: 'Первая'}], apps: [], codes: [], blocks: [], ...x
});

it('умолчания: линия недоступна никому, заслонка 20 с, полоса через 3–5 минут, подмены нет', () => {
	expect(normTemp({})).toMatchObject({on: false, ch: 2, kindMin: 60, real: 5, noise: 1, noticeMin: 10, except: {}});
	expect(normLine({secs: 1})).toMatchObject({on: false, ch: 2, secs: 5, useCensor: true, denyWho: []});
	expect(normAir({n: 0})).toEqual({on: false, ch: 2, n: 3, sec: 15});
	expect(normSpy({dv: 2})).toMatchObject({fakeEvery: 0, fakeCh: 2});
	expect(normHack({dv: 3, stripFrom: 400})).toMatchObject({stripFrom: 400, stripTo: 400, beepSec: 1, turn: true, fwSec: 20});
	expect(normWave({}).musicCh).toEqual({});
	expect(normStoryBlock({}).air).toBe(false);
	['tempNew', 'spyDeny', 'fwLost', 'lineDeny', 'airNew'].forEach(k => expect(defaultTexts[k]).toBeTruthy());
});

it('пакет туда и обратно; умолчания приложения — не отличие', () => {
	const full = pack({
		accounts: [{id: 'a1', name: 'Один', num: '1', login: '1', spyDeny: ['a1'], firewall: true, firewallImg: 'к.png'}],
		blocks: [{id: 'b1', title: 'Ф', path: [], story: true, audio: 'з.mp3', air: true, text: 'т'}],
		temp: {on: true, except: {a1: ['a1']}},
		line: {on: true, code: '112', triggers: 'а', okActions: [{type: 'temp', op: 'stop'}]},
		air: {on: true, n: 2},
		spy: {dv: 2, fakeEvery: 4},
		wave: {music: ['м.mp3'], musicCh: {'м.mp3': 2}}
	});
	const back = storyToGame(passagesOf(full)).game;

	expect(diffGames(full, back, {}, {})).toEqual([]);
	['temp', 'line', 'air', 'spy', 'wave'].forEach(k => expect(back[k]).toEqual(full[k]));
	expect(back.blocks[0].air).toBe(true);
	expect(back.accounts[0]).toMatchObject({firewall: true, spyDeny: ['a1']});
	expect(diffGames(pack({}), pack({temp: normTemp({}), line: normLine({}), air: normAir({})}), {}, {})).toEqual([]);
});

it('«Проверка»: линия без номера, с чужим кодом, без поводов', () => {
	const say = (x: AppGame) => storyAppProblems(passagesOf(pack(x))).map(p => p.text).join('\n');

	expect(say({line: {on: true}})).toMatch(/нет номера[\s\S]*нет ни одного повода/);
	expect(say({line: {on: true, code: '5', triggers: 'а'}, codes: [{id: 'k', code: '5', answer: 'о'}]})).toContain('номер совпадает');
	expect(say({line: {on: true, code: '6', triggers: 'а'}})).not.toContain('Горячая линия');
});

/* eslint-disable @typescript-eslint/no-explicit-any */
/* В2: «Перехват» и «Взлом», выданные по ходу игры действием «Функция», — тоже в игре; у кого — как в приложении */
it('функция из кода, правила и мини-игры: у кого она есть — как SG.moduleOwners приложения; «Проверка» и формы её видят', () => {
	const box: Record<string, any> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);

	const SG = box.SG;
	const give = (module: string, to: unknown, on = 'on') => ({type: 'module', module, on, to});
	const full = pack({
		accounts: ['a1', 'a2', 'a3', 'a4'].map((id, i) => ({id, name: `Имя ${i}`, num: String(i + 1), login: String(i + 1), spyKinds: {text: 0, sound: 0, video: 0}, modules: id === 'a4' ? ['spy'] : []})),
		codes: [{id: 'k', code: '5', answer: 'о', who: ['a2'], actions: [give('spy', 'self'), give('hack', 'self', 'broken')]}],
		rules: [{id: 'r', name: 'П', on: 'chapter', chapter: 1, actions: [give('hack', ['a1'])]}],
		games: [{id: 'g', name: 'И', kind: 'code', okActions: [give('hack', 'self')]}]
	});
	const game = storyToGame(passagesOf(full)).game;

	['spy', 'hack'].forEach(m => {
		const app = SG.moduleOwners(SG.normalize(JSON.parse(JSON.stringify(full))), m);

		expect(moduleOwners(game, m)).toMatchObject({any: app.any});
		expect(moduleOwners(game, m).who.sort()).toEqual(Object.keys(app.who).sort());
	});
	expect(moduleOwners(game, 'spy').who.sort()).toEqual(['a2', 'a4']);
	expect(moduleOwners(game, 'hack')).toEqual({any: true, who: ['a1']});
	expect(storyAppProblems(passagesOf(full)).filter(p => /слушать нечем/.test(p.text)).map(p => /«(.*?)»/.exec(p.text)![1])).toEqual(['Имя 1', 'Имя 3']);
	expect(moduleOwners(pack({}), 'spy')).toEqual({any: false, who: []});

	const people = appRefs(passagesOf(full), readCodes(passagesOf(full)[1].text)).accounts;

	expect(people.map(a => (a.modules ?? []).join())).toEqual(['hack', 'spy', '', 'spy']);
});
