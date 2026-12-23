// Экспресс Т19 (К9, К8; app/05, П-153…П-155): вещества, зависимости, фильтр, особые задания — пакет туда и обратно, «Проверка»; команда
// фильтра и слова строки событий. Проверка в игре — finale-play, test-terminal-play.
import {parseAction, writeAction} from '../signaly-actions';
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {defaultTexts} from '../signaly-app-model';
import {censorFind, depNums, normCabinet, normCensor, normDep, normPerf, normRes, voiceStrict} from '../signaly-app-needs';
import {normTask} from '../signaly-app-tasks';
import {signalyEngineBlock} from '../signaly-engine';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

const passagesOf = (pack: AppGame) => {
	const story = gameToStory([], pack, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		{name: 'StoryInit', tags: [], text: story.initText ?? ''}
	] as unknown as StoryPassage[];
};
const pack = (x: AppGame): AppGame => ({
	version: 1, masterCode: '99999999', accounts: [{id: 'a1', name: 'Один', num: '1', login: '1'}], chapters: [{id: 'c1', name: 'Первая'}], apps: [], codes: [], blocks: [], ...x
});
const full = pack({
	shared: [{name: 'x', personal: true}, {name: 'y'}],
	glitches: [{id: 'g1', name: 'С', fix: 'say', say: 'фраза'}],
	res: [{id: 'r1', name: 'В', var: 'x', any: true, denyCh: 3}],
	boxes: [{id: 'b1', name: 'Я', code: '777'}],
	cabinet: {on: true, name: 'Ш', code: '888', res: 'r1', var: 'y', medic: 'a1'},
	deps: [{id: 'd1', name: 'Т', acc: 'a1', res: ['r1'], lines1: 'а | б\nв', gap: [60], whisper: ''}],
	depFade: 'y',
	censor: {on: true, pairs: 'раз два | нет · да', neg: 'плохо', keys: 'дом, дома | хорошо'},
	voice: {strict: 80},
	tasks: [normTask({id: 't1', title: 'Т', perf: 'speech', perfText: 'три', examApp: 'look', examWho: ['a1']})]
});

it('умолчания полей', () => {
	expect(normRes({id: 'r'})).toMatchObject({name: 'Вещество', denyMin: 2, calmMin: 0, any: false, takeActions: []});
	expect(normDep({id: 'd'})).toMatchObject({fromCh: 1, fromMin: 120, gap: [90, 60], steps: [10, 5, 5, 5, 5, 2], lateCh: 3, lateFrom: 20, lateTo: 80, voices: []});
	expect(normDep({lateFrom: 90, lateTo: 10}).lateTo).toBe(90);
	expect(depNums('90; 60, х', [1])).toEqual([90, 60]);
	expect(normCabinet(undefined)).toMatchObject({on: false, name: 'Шкафчик', breakActions: []});
	expect(normPerf({perf: 'нет такого'})).toMatchObject({perf: '', perfTail: 5, perfMin: 2, perfStrict: 0});
	expect([voiceStrict({}), voiceStrict({voice: {strict: 5}}), voiceStrict({voice: {strict: 90}})]).toEqual([70, 30, 90]);
	['doseTake', 'cabList', 'sayTitle', 'sloganFail', 'depSay', 'examCount'].forEach(k => expect(defaultTexts[k]).toBeTruthy());
});

it('пакет туда и обратно; умолчания приложения — не отличие', () => {
	const passages = passagesOf(full);
	const back = storyToGame(passages).game;

	expect(diffGames(full, back, {}, {})).toEqual([]);
	['res', 'boxes', 'deps', 'cabinet', 'censor', 'depFade'].forEach(k => expect(back[k]).toEqual(full[k]));
	expect(back.tasks[0]).toMatchObject({perf: 'speech', perfText: 'три', examApp: 'look', examWho: ['a1']});
	['<<app-res>>', '<<app-box>>', '<<app-dep>>'].forEach(x => expect(passages[0].text).toContain(x));
	expect(diffGames(pack({}), pack({res: [], boxes: [], deps: [], cabinet: normCabinet({}), censor: normCensor({}), depFade: '', voice: {strict: 70}}), {}, {})).toEqual([]);
});

it('фильтр: фраза, ключевое рядом с негативным, «не», исключения', () => {
	const c = {pairs: 'раз два | а · б', keys: 'дом, дома | к', neg: 'плохо', notNeg: 'не рад', curse: 'бам*, *зум*', except: 'бамбук', curseText: 'с'};
	const why = (text: string) => censorFind(c, text)?.why;

	expect(censorFind(c, 'Ну, раз — два!')).toEqual({hit: 'раз два', answers: ['а', 'б'], why: 'pair'});
	expect(['дом это плохо', 'плохо дома', 'дом совсем это плохо', 'дом не плохо', 'дом не рад', 'дом'].map(why)).toEqual(['key', 'key', undefined, undefined, 'key', undefined]);
	expect(['бамс', 'бамбук', 'азумб', 'зу'].map(why)).toEqual(['curse', undefined, 'curse', undefined]);
	expect(censorFind({...c, curseText: ''}, 'бамс')).toBeUndefined();
});

it('«Проверка» — как у приложения', () => {
	const say = (x: AppGame) => storyAppProblems(passagesOf(pack(x))).map(p => p.text).join('\n');

	expect(say(full)).not.toMatch(/Фильтр|Зависимость|Вещество|Шкафчик|Ящик|произнести/);
	expect(say({censor: {on: true}})).toContain('списки пусты');
	expect(say({censor: {on: true, pairs: 'раз два | раз два'}})).toContain('будет по кругу');
	expect(say({res: [{id: 'r', name: 'В'}], cabinet: {on: true}, boxes: [{id: 'b', name: 'Я'}]})).toMatch(/Вещество «В»[\s\S]*Шкафчик: нет QR[\s\S]*не выбран медик[\s\S]*Ящик «Я»/);
	expect(say({deps: [{id: 'd', name: 'Т', say: true}]})).toMatch(/не выбран персонаж[\s\S]*нет ни одной фразы[\s\S]*что высказать/);
	expect(say({tasks: [normTask({id: 't', title: 'Т', perf: 'debate'})]})).toMatch(/нет текста[\s\S]*второго участника/);
	expect(storyAppProblems(passagesOf(pack({deps: [{id: 'd', name: 'Т', acc: 'a1', any: true, lines1: 'а', whisper: 'ш.mp3', voices: ['г.mp3']}]})), ['media/app/ш.mp3']).map(p => p.text).join('\n')).toMatch(/нет файла г\.mp3/);
});

it('терминал: команда фильтра туда и обратно; строка «ВЫДАНО»', () => {
	['<<sg-net censor off>>', '<<sg-net censor on>>', '<<sg-net censor 90>>'].forEach(text => {
		expect(parseAction(text).type).toBe('net');
		expect(writeAction({...parseAction(text), raw: undefined} as ReturnType<typeof parseAction>)).toBe(text);
	});
	expect(parseAction('<<sg-net censor вдруг>>').type).toBe('code');

	const phones = {...defaultPhones, issue: 'ОТДАНО', issueOn: false};
	const base = '/* */\n<<sg-ticker "Start">>';

	expect(writePhones(defaultPhones)).toBe('');
	expect(readTicker(writeTicker(base, {...readTicker(base, 'Start'), phones}), 'Start').phones).toEqual(phones);
	["'noissue'", 'speakHold('].forEach(x => expect(signalyEngineBlock()).toContain(x));
});
