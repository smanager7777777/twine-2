// Экспресс Т25 (app/05, П-163…П-166; docs/06 приложения, «Сверка-1»): планшеты, каскад, «круг», предмет на бейдж другого, запреты,
// ознакомительный пакет, подсказки названий событий. Умолчания и «Проверка» сверены с логикой самого приложения.
import {readFileSync} from 'fs';
import {join} from 'path';
import * as vm from 'vm';
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {appProblems, storyAppProblems} from '../signaly-app-check';
import {normGame} from '../signaly-app-games';
import {cascadeMismatch, cascadeRowsOf, eventHints, normCascade, normFlowers, normTablet, normTablets, phoneEventNames} from '../signaly-app-late';
import {appRefs, defaultTexts} from '../signaly-app-model';
import type {AppLogic} from '../signaly-app-run';
import {parseAction, writeNetAction, NetAction} from '../signaly-actions';
import {readCodes} from '../signaly-codes';
import {musicDefaults, readMusic, writeMusic} from '../signaly-music';
import {readTicker, writeTicker} from '../signaly-ticker';
import {normTask} from '../signaly-app-tasks';

let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
	SG = box.SG as AppLogic;
});

const same = (x: unknown) => JSON.parse(JSON.stringify(x));
const people = ['a', 'b', 'c'].map((id, i) => ({id, name: id.toUpperCase(), num: String(i + 1), login: `10${i}`}));
const pack = (x: AppGame): AppGame => ({version: 1, title: 'П', masterCode: '99999999', accounts: people, chapters: [{id: 'c1', name: 'Первая'}], apps: [], codes: [], blocks: [], ...x});
const file = (id: string, x: AppGame = {}) => ({id, title: id, who: ['a'], chapter: 1, story: true, items: [{type: 'text', text: 'т'}], ...x});
const passagesOf = (x: AppGame) => {
	const story = gameToStory([], x, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		...story.blocks.map(b => ({name: b.name, tags: ['app-block'], text: b.text}))
	] as unknown as StoryPassage[];
};

it('умолчания и пределы — как у приложения', () => {
	const odd = ['', null, undefined, 'x', -5, 0, 0.4, 7, '12', 1e6];

	odd.forEach(v => {
		const tablets = {coolMin: v, autoMin: v, talkN: v, talkSec: v, talkGap: v, againSec: v, phrases: v || '', sounds: [v, 'a.mp3'], fixers: [{acc: 'a', way: v, n: v}, null]};
		const cascade = {who: v, rows: [{id: 'r', name: v, code: v}], game: v, miss: v, screams: ['', 'x', 3], from: v, minVol: v, delay: v, cut: v};
		const flowers = {app: v, min: v, music: v, color: v};
		const ring = {id: 'g', kind: 'circle', name: 'К', zone: v, zoneCut: v, zoneUp: v, turnSec: v, maxErr: v, ease: v};

		expect(same(normTablets(same(tablets)))).toEqual(same(SG.normTablets(same(tablets))));
		expect(same(normCascade(same(cascade)))).toEqual(same(SG.normCascade(same(cascade))));
		expect(same(normFlowers(same(flowers)))).toEqual(same(SG.normFlowers(same(flowers))));
		// crewColor — только у «камер вместе» (Т27)
		expect({...same(normGame(same(ring))), crewColor: ''}).toEqual(same(SG.normGame(same(ring))));
		expect(same(normTablet({at: v, steps: [{file: 'f', task: 't', min: v}, {task: 't'}]}))).toEqual(same(SG.normTablet({at: v, steps: [{file: 'f', task: 't', min: v}, {task: 't'}]})));
	});
	expect(normTablet(null)).toBeNull();
	expect(normTablet({on: false})).toBeNull();
	Object.entries(same(SG.normalize(pack({}))).texts as Record<string, string>).forEach(([k, v]) => expect([k, defaultTexts[k]]).toEqual([k, v]));
});

const full = () =>
	pack({
		apps: [{id: 'p1', name: 'Букет'}],
		tasks: [{id: 't1', title: 'Клапан', openEvent: 'valve', doneEvent: 'valve-ok'}],
		games: [{id: 'g1', kind: 'circle', name: 'Круг', zone: 60, turnSec: 1.5, ease: false}],
		blocks: [file('Ф1'), file('Ф2', {tablet: {on: true, fix: ['b'], steps: [{file: 'Ф1', task: '', min: 0}], at: 40, fixActions: [{type: 'event', name: 'fixed'}]}})],
		tablets: {fixers: [{acc: 'b', way: 'solder', n: 2}], coolMin: 5},
		cascade: {who: ['c'], rows: [{id: 'r1', name: 'Насос', code: 'Q1', event: 'fix-1'}], game: 'g1', screams: ['s.mp3'], last: 'l.mp3'},
		flowers: {app: 'p1', music: 'm.mp3', color: '#112233'},
		protect: {shots: false},
		rooms: [{id: 'r7', name: 'Шлюз'}],
		rules: [{id: 'q', name: 'После', on: 'event', event: 'x', actions: [{type: 'lock', on: true}, {type: 'ask', title: 'Пустить?', evYes: 'let-in', evNo: ''}]}]
	});

it('пакет через историю и обратно — без потерь; «круг» не становится другой игрой; умолчания — не отличие', () => {
	const back = storyToGame(passagesOf(full())).game;

	expect(diffGames(full(), back, {}, {})).toEqual([]);
	expect(back.games[0]).toMatchObject({kind: 'circle', zone: 60, turnSec: 1.5, ease: false});
	expect(back.blocks[1].tablet).toEqual(full().blocks[1].tablet);

	const app = pack({blocks: [file('Ф')]});
	const changed = diffGames(app, same(SG.normalize(same(app))), {}, {});

	expect(changed.find(d => d.section === 'Блоки')).toBeUndefined();
	expect(changed.flatMap(d => d.changed).filter(k => ['story', 'tablets', 'cascade', 'flowers', 'protect'].includes(k))).toEqual([]);
});

it('«Проверка» планшетов, каскада и предмета — те же строки, что у приложения', () => {
	const bad = full();

	bad.blocks.push(file('Ф3', {who: ['a'], items: [], garble: 2, tablet: {fix: ['a'], steps: [{task: 'нет'}, {task: 't1'}]}}), file('Ф0', {who: [], tablet: {}}));
	bad.blocks.unshift(file('Ф00', {who: ['b'], tablet: {}}));
	bad.tablets.fixers.push({acc: 'zz', way: 'talk'});
	bad.cascade = {who: ['zz'], game: 'нет', miss: ' ', rows: [{name: 'А', code: 'Q'}, {name: 'а', code: 'q'}, {}]};
	bad.flowers.app = 'нет';

	const about = /Планшет|планшет|Каскад|бейдж другого/;
	const mine = appProblems(same(bad), new Set()).filter(p => about.test(p.text)).map(p => p.text).sort();
	const game = SG.normalize(same(bad));
	const theirs = (SG.problems(game, {}) as AppGame[]).map(p => String(p.text ?? p)).filter(t => about.test(t)).sort();

	expect(theirs.length).toBeGreaterThan(14);
	expect(mine).toEqual(theirs);
});

it('каскад: строки терминала и телефонов сверяются', () => {
	const text = '<<sg-cascade every 60>>\n<<sg-cascade-row "Насос \\"А\\"" event "fix-1" code "Q9">>\n<<sg-cascade-row "Реле">>\n<</sg-cascade>>';
	const rows = cascadeRowsOf(text);

	expect(rows).toEqual([{name: 'Насос "А"', event: 'fix-1', code: 'Q9'}, {name: 'Реле', event: '', code: ''}]);
	expect(cascadeMismatch(full(), rows)).toHaveLength(2);
	expect(cascadeMismatch(full(), [{name: 'Насос', event: 'FIX-1', code: 'sg:q1'}])).toEqual([]);
	expect(cascadeMismatch(pack({}), rows)).toEqual([]);
	expect(storyAppProblems([...passagesOf(full()), {name: 'Экран', tags: [], text} as unknown as StoryPassage]).filter(p => p.passage === 'Экран')).toHaveLength(2);
});

it('подсказки событий: стандартные, отсеки, каскад, задания, свои — без повторов', () => {
	const hints = eventHints(full());
	const key = (name: string) => hints.find(h => h.name === name)?.key;

	expect([key('cabin:r7'), key('fix-1'), key('cascade-miss'), key('valve'), key('valve-ok'), key('fixed'), key('let-in'), key('shot')]).toEqual(['cabin', 'repair', 'cascadeMiss', 'taskOpen', 'taskDone', 'own', 'yes', 'shot']);
	expect(new Set(hints.map(h => h.name.toLowerCase())).size).toBe(hints.length);

	const p = passagesOf(full());

	expect(appRefs(p, readCodes(p[1].text)).events!.map(h => h.name)).toEqual(expect.arrayContaining([...phoneEventNames, 'fixed']));

	const ru = JSON.parse(readFileSync(join(__dirname, '../../../../public/locales/ru.json'), 'utf8')).signaly.phone;

	hints.forEach(h => expect(typeof ru.eventHints[h.key.replace(/-/g, '_')]).toBe('string'));
	Object.keys(defaultTexts).forEach(k => expect([k, typeof ru.general.text[k]]).toEqual([k, 'string']));
});

it('ознакомительный пакет из истории: только своё «до игры»', () => {
	const g = full();

	g.blocks.push(file('До', {chapter: 0}), file('Чужое', {chapter: 0, who: ['b']}));

	const intro = SG.introPack(SG.normalize(same(storyToGame(passagesOf(g)).game)), 'a');

	expect(intro.accounts.map((a: AppGame) => a.id)).toEqual(['a']);
	expect(intro.blocks.map((b: AppGame) => b.title)).toEqual(['До']);
	expect([intro.intro.acc, intro.codes.length, intro.protect.shots]).toEqual(['a', 0, false]);
});

it('блокировка приложений — действие туда и обратно; лишнее слово — код', () => {
	['<<sg-net lock on ask>>', '<<sg-net lock on>>', '<<sg-net lock off>>'].forEach(x => {
		const a = parseAction(x) as NetAction;

		expect(a).toMatchObject({type: 'net', op: 'lock'});
		expect(writeNetAction(a)).toBe(x);
	});
	expect(parseAction('<<sg-net lock on now>>').type).toBe('code');
});

it('музыка: голосование — туда и обратно, умолчания не пишутся', () => {
	const settings = {...musicDefaults, vote: 4, voteSec: 45, voteTitle: 'Что "дальше"?', voteCh: '1, 2'};
	const text = writeMusic('', {settings, folders: []});

	expect(readMusic(text).settings).toEqual(settings);
	expect(writeMusic('', {settings: musicDefaults, folders: []})).toContain('<<sg-music volume 30 spin 0.8 auto>>');
	expect(readMusic('<<sg-music volume 30 spin 0.8 auto>>').settings).toEqual(musicDefaults);
});

it('очередь у терминала: числа — в «С телефонов», отметка — у задания', () => {
	const d = readTicker('<<sg-ticker "А">>\n<<sg-phones busymin 5 nobusyask>>', '');

	expect([d.phones.busyMin, d.phones.busyAsk]).toEqual([5, false]);
	expect(writeTicker('', d)).toContain('busymin 5 nobusyask');
	expect(normTask({id: 't', needTerm: true})).toMatchObject({needTerm: true});
	expect(same(SG.normTask({id: 't', needTerm: true}))).toMatchObject({needTerm: true});
	expect('needTerm' in normTask({id: 't'})).toBe(false);
});
