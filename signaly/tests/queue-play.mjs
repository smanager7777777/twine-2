// Экспресс Т25 (06, 352, 525, 865, 867, 885, 886), движок 54 — проверка в Chromium: очередь у терминала (ключ termbusy, запрос назначающему),
// голосование за музыку по окончании плейлиста, блокировка приложений после игры, «сбой не устранён» событиями терминала.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node queue-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const drop = (text, tag) => text.replace(new RegExp(`(^|\\n):: [^\\n]*\\[[^\\]\\n]*\\b${tag}\\b[^\\]\\n]*\\][^\\n]*\\n[\\s\\S]*?(?=\\n:: |$)`, 'g'), '\n');
const task = (id, x) => `<<app-task>>${JSON.stringify({id, title: 'Задание ' + id, chapter: 1, mode: 'one', picks: 1, open: 'manual', needTerm: true, ...x})}<</app-task>>`;
const person = (n, name) => `<<sg-person "${n}" pin "${n}${n}${n}" phone '${JSON.stringify({id: 'a' + n, name})}'>>`;
// В3 (06, 525 (4)): третий плейлист — папка радио с отметкой; «Записи» — радио без отметки, в голосование не попадают
const list = n => `<<sg-folder "${n === 3 ? 'Радио' : 'Папка'}/Плейлист ${n}" section ${n === 3 ? 'radio playlist' : 'ambient'}>>\n<<sg-track "А" "media/audio/q-${n}.wav">><</sg-track>>\n<<sg-track "Б" "media/audio/q-${n}.wav">><</sg-track>>`;
let base = fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n');
for (const tag of ['sg-music', 'sg-codes', 'sg-event', 'sg-ticker', 'app-settings']) base = drop(base, tag);
const test = base + `
:: Проба очереди {"position":"100,0","size":"100,100"}
<<link "Блок">><<sg-net lock on ask>><</link>> <<link "Снять">><<sg-net lock off>><</link>>

:: Красный {"position":"200,0","size":"100,100"}
Красный экран

:: Приложение [app-settings] {"position":"300,0","size":"100,100"}
<<app-general>>${JSON.stringify({title: 'П', taskBoss: 'a4'})}<</app-general>>
${task('t1', {who: ['a1']})}
${task('t2', {who: ['a2']})}
${task('t3', {who: []})}
${task('t4', {who: ['a1', 'a3'], mode: 'team'})}
${task('t5', {who: ['a3'], needTerm: false})}
${task('t6', {who: ['a3'], after: ['t7', 'нет такого', 't6']})}
${task('t7', {who: ['a2'], needTerm: false})}

:: Коды [sg-codes] {"position":"400,0","size":"100,100"}
${[1, 2, 3, 4].map(n => person(n, 'Имя ' + n)).join('\n')}

:: Строка событий [sg-ticker] {"position":"500,0","size":"100,100"}
<<sg-ticker "Проба очереди">>
<<sg-phones busymin 2>>

:: Музыка [sg-music] {"position":"600,0","size":"100,100"}
<<sg-music volume 40 spin 0.8 auto vote 2 votesec 30 votetitle "ПРОБА" votech "1">>
${[1, 2, 3, 4].map(list).join('\n')}
<<sg-folder "Радио/Записи" section radio>>
<<sg-track "З" "media/audio/q-1.wav">><</sg-track>>

:: С1 [sg-event] {"position":"100,200","size":"100,100"}
<<sg-event repeat stay delay 1 $fault is 1>>
<<sg-event-do>><<sg-net glitch "Сбой">><</sg-event-do>>

:: С3 [sg-event] {"position":"200,200","size":"100,100"}
<<sg-event repeat stay delay 2 $fault is 1>>
<<sg-event-do>><<sg-net alarm "ТРЕВОГА" "т">><</sg-event-do>>

:: С5 [sg-event] {"position":"300,200","size":"100,100"}
<<sg-event repeat stay delay 3 $fault is 1>>
<<sg-event-do>><<sg-net event "dark">><<goto "Красный">><</sg-event-do>>

:: СУ [sg-event] {"position":"400,200","size":"100,100"}
<<sg-event repeat stay $fault is 2>>
<<sg-event-do>><<sg-net alarm off>><<sg-net fix "">><<if passage() is "Красный">><<goto "Проба очереди">><</if>><</sg-event-do>>
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
[1, 2, 3, 4].forEach(n => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=f=${200 + n * 50}:r=8000:d=20`, path.join(gameDir, `media/audio/q-${n}.wav`)]));
fs.writeFileSync(path.join(gameDir, 'queue-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'queue-test.twee'), path.join(gameDir, 'queue-test.html')]);

const results = [];
const check = (name, ok, more = '') => {
	results.push(!!ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || !more ? '' : ' — ' + JSON.stringify(more)}`);
};
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const errors = [];
const page = await browser.newPage({viewport: {width: 1920, height: 1080}});

page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FILE/.test(m.text()) && errors.push(m.text()));

// центр сети не нужен: состояние — в SgTermNet.state, отправленное — записываем
const start = async (state = {}) => {
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.evaluate(st => {
		document.fullscreenElement && document.exitFullscreen();
		const N = window.SgTermNet;

		window.sent = [];
		N.on = true;
		N.state = st;
		N.set = (key, value) => { if (value === null) delete N.state[key]; else N.state[key] = value; if (key !== 'radio') window.sent.push([key, value]); };
		N.msg = (to, kind, body) => window.sent.push([kind, to, body]);
	}, {chapter: {n: 1}, accs: [1, 2, 3, 4].map(n => ({id: 'a' + n, num: String(n)})), ...state});
};
const put = (key, value) => page.evaluate(([k, v]) => { if (v === null) delete window.SgTermNet.state[k]; else window.SgTermNet.state[k] = v; }, [key, value]);
const busy = () => page.evaluate(() => { SugarCube.setup.signaly.busyTick(); const b = window.SgTermNet.state.termbusy; return b ? {acc: b.acc, num: b.num, min: Math.round((b.until - b.at) / 60000)} : null; });
const asks = () => page.evaluate(() => window.sent.filter(x => x[0] === 'ask'));
const event = name => page.evaluate(n => { const V = SugarCube.State.variables; V.sgNet = V.sgNet || {}; V.sgNet.got = V.sgNet.got || {}; V.sgNet.got[`event|${n}|`] = (V.sgNet.got[`event|${n}|`] || 0) + 1; }, name);
const until = (fn, arg, ms = 8000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

await page.goto('file://' + path.resolve(gameDir, 'queue-test.html'));
await start();
await page.evaluate(() => SugarCube.Engine.play('Проба очереди'));

/* ----- очередь у терминала ----- */
check('очередь: задания не открыты — терминал свободен', (await busy()) === null);
await put('taskopen:t3', {at: 1});
await put('taskopen:t5', {at: 1});
check('очередь: никому не назначенное и без отметки — не занимают', (await busy()) === null);
await put('taskopen:t2', {at: 1});
check('очередь: открыто — занят исполнителем, срок из окна', same(await busy(), {acc: 'a2', num: '2', min: 2}), await busy());
await put('taskopen:t1', {at: 1});
check('очередь: второй ждёт, занятость прежняя', same(await busy(), {acc: 'a2', num: '2', min: 2}));
const ask = (await asks())[0];
check('очередь: назначающему — запрос, номера обоих', (await asks()).length === 1 && same(ask[1], ['acc:a4']) && ask[2].title.endsWith('2') && ask[2].text.includes('№1') && ask[2].evYes === 'term-first:t1', ask);
await busy();
check('очередь: запрос — один раз', (await asks()).length === 1);
await event('term-first:t1');
check('очередь: «да» — пустили вперёд', same(await busy(), {acc: 'a1', num: '1', min: 2}), await busy());
await put('task:t1', {st: 'done', acc: 'a1'});
check('очередь: закончил — снова прежний', same(await busy(), {acc: 'a2', num: '2', min: 2}), await busy());
await put('taskopen:t4', {at: 1});
await busy();
await page.evaluate(() => SugarCube.setup.signaly.busyFree());
await busy();
check('очередь: время вышло — следующий, «вместе» — оба номера', same(await busy(), {acc: 'a1', num: '1, 3', min: 2}), await busy());
await page.evaluate(() => SugarCube.setup.signaly.busyFree());
check('очередь: своё время вышло у всех — свободен, хоть задания и открыты', (await busy()) === null, await busy());
await put('taskasg:t3', {acc: 'a4', by: 'boss'});
check('очередь: общее назначили — занял назначенный', same(await busy(), {acc: 'a4', num: '4', min: 2}), await busy());
await put('task:t3', {st: 'drop'});
check('очередь: сняли — свободен, ключ убран', (await busy()) === null && (await page.evaluate(() => window.sent.filter(x => x[0] === 'termbusy').pop()[1])) === null);

// В1 (06, 921): событие и «после» — нужны оба; «не позже» — открывает и без них
await put('taskopen:t6', {at: 1});
check('очередь: открыто событием, а «после» не выполнено — ещё не занимает', (await busy()) === null, await busy());
await put('task:t7', {st: 'done', acc: 'a2'});
check('очередь: выполнены все условия — занят', same(await busy(), {acc: 'a3', num: '3', min: 2}), await busy());
await put('task:t7', null);
await busy();
await put('taskopen:t6', {at: 1, late: true});
check('очередь: «не позже» — открыто и без «после»', same(await busy(), {acc: 'a3', num: '3', min: 2}), await busy());
await put('task:t6', {st: 'done', acc: 'a3'});
await busy();

/* ----- блокировка приложений ----- */
const locks = () => page.evaluate(() => window.sent.filter(x => x[0] === 'lock').map(x => x[1].on));
await page.evaluate(() => [...document.querySelectorAll('.passage a')].find(a => a.textContent === 'Блок').click());
await page.waitForSelector('.sg-lock-yes');
check('блокировка: сначала вопрос, телефонам — ничего', same(await locks(), []));
if (shots) await page.screenshot({path: path.join(shots, 'queue-lock.png')});
await page.evaluate(() => document.querySelector('.sg-lock-no').click());
await until(() => !SugarCube.Dialog.isOpen());
check('блокировка: «ОТМЕНА» — не заблокировано', same(await locks(), []));
await page.evaluate(() => [...document.querySelectorAll('.passage a')].find(a => a.textContent === 'Блок').click());
await page.waitForSelector('.sg-lock-yes');
await page.evaluate(() => document.querySelector('.sg-lock-yes').click());
await until(() => !SugarCube.Dialog.isOpen());
await page.evaluate(() => [...document.querySelectorAll('.passage a')].find(a => a.textContent === 'Снять').click());
check('блокировка: «ДА» — ключ lock, «Снять» — сразу', same(await locks(), [true, false]), await locks());

/* ----- «сбой не устранён» (865) — событиями терминала ----- */
const faults = () => page.evaluate(() => window.sent.filter(x => ['glitch', 'alarm', 'event', 'fix'].includes(x[0])).map(x => x[0] + (x[0] === 'alarm' ? (x[1].on ? '+' : '-') : '')));
const fault = n => page.evaluate(v => { SugarCube.State.variables.fault = v; }, n);
await page.evaluate(() => { window.sent = []; });
await fault(1);
await until(() => window.sent.some(x => x[0] === 'glitch'));
await fault(2);
await until(() => window.sent.some(x => x[0] === 'fix'));
await page.waitForTimeout(3500);
check('сбой: починили после первого шага — тревога и красный экран не пришли', same(await faults(), ['glitch', 'alarm-', 'fix']) && (await page.evaluate(() => SugarCube.State.passage)) === 'Проба очереди', await faults());
await page.evaluate(() => { window.sent = []; });
await fault(1);
check('сбой: не чинят — сбой, тревога, событие, красный экран', (await until(() => SugarCube.State.passage === 'Красный', null, 9000)) && same(await faults(), ['glitch', 'alarm+', 'event']), await faults());
await fault(2);
check('сбой: починили — отбой и прежний экран', (await until(() => SugarCube.State.passage === 'Проба очереди')) && same((await faults()).slice(3), ['alarm-', 'fix']), await faults());

/* ----- голосование за музыку ----- */
const mus = () => page.evaluate(() => {
	const s = SugarCube.State.variables.sgMusic || {};

	return {cur: s.cur, playing: !!s.playing, heard: Object.keys(s.heard || {}).sort(), voted: s.run?.voted, vote: s.vote ? {names: s.vote.names, list: s.vote.list, result: s.vote.result} : null};
});
const vote = () => page.evaluate(() => window.SgTermNet.state.vote);
const wiki = code => page.evaluate(c => { $(document.createElement('div')).wiki(c); }, code);
// «доиграл»: плеер движка — свой Audio; конец трека — его событием
await page.evaluate(() => {
	const play = HTMLMediaElement.prototype.play;

	HTMLMediaElement.prototype.play = function () { window.lastAudio = this; return play.call(this); };
});
const ended = () => page.evaluate(() => { window.lastAudio.pause(); window.lastAudio.dispatchEvent(new Event('ended')); });
await wiki('<<sg-mus play folder "Папка/Плейлист 1">>');
await until(() => window.lastAudio);
await ended();
check('музыка: не последний трек — дальше по плейлисту, без голосования', (await mus()).cur === 'Папка/Плейлист 1/Б' && (await mus()).vote === null && !(await vote()), await mus());
await ended();
let v = await vote();
let m = await mus();
check('музыка: плейлист кончился — телефонам окно, два варианта без прослушанного', v && v.on && v.win && v.quiet && v.title === 'ПРОБА' && v.options.length === 2 && !v.options.includes('Плейлист 1') && Math.abs(v.until - Date.now() - 30000) < 3000 && !m.playing, v);
check('музыка: на терминале — варианты и отсчёт', await until(() => document.querySelectorAll('.sg-mus-vote-row').length === 2 && /^0:\d\d$/.test(document.querySelector('.sg-mus-vote-left').textContent)));
if (shots) await page.screenshot({path: path.join(shots, 'queue-vote.png')});
const fr = await page.evaluate(() => { const a = document.querySelector('.sg-mus-vote').getBoundingClientRect(); const b = document.querySelector('#passages').getBoundingClientRect(); return [a.left - b.left, a.right - b.right, b.top - a.bottom, a.top - (window.innerHeight - 1050) / 2].map(x => Math.round(x)); });
check('музыка: голосование — верхом окна терминала, экран под ним (движок 67)', fr[0] === 0 && fr[1] === 0 && Math.abs(fr[2]) <= 1, fr);
await put(`v:${v.id}:a1`, 1);
await put(`v:${v.id}:a2`, 1);
await put(`v:${v.id}:a3`, 0);
await page.waitForTimeout(700);
check('музыка: проголосовали не все — ждём', (await vote()).on === true);
await put('auto:a4', true);
const won = m.vote.list[1];
check('музыка: проголосовали все — играет выбранный, окно закрыто', (await until(x => (SugarCube.State.variables.sgMusic.cur || '').startsWith(x + '/') && SugarCube.State.variables.sgMusic.playing, won)) && (await vote()).on === false, [won, await mus()]);
check('музыка: итог — на терминале, потом пропал', (await until(x => document.querySelector('.sg-mus-vote-win')?.textContent === x, m.vote.names[1])) && (await until(() => !document.querySelector('.sg-mus-vote'), null, 9000)));
m = await mus();
check('музыка: прослушан только доигравший', same(m.heard, ['Папка/Плейлист 1']) && m.voted === 1, m);
const manual = ['Папка/Плейлист 2', 'Радио/Плейлист 3', 'Папка/Плейлист 4'].find(x => x !== won);
await wiki(`<<sg-mus play folder "${manual}">>`);
m = await mus();
check('музыка: выбранный голосованием заменили вручную — он прослушан', same(m.heard, ['Папка/Плейлист 1', won].sort()) && m.voted === 0, m);
await ended();
await ended();
await until(() => { const s = SugarCube.State.variables.sgMusic; return s.playing && s.run && s.run.folder; });
m = await mus();
const last = ['Папка/Плейлист 2', 'Радио/Плейлист 3', 'Папка/Плейлист 4'].find(x => x !== won && x !== manual);
check('музыка: остался один — играет сразу, без голосования', m.cur.startsWith(last + '/') && (await vote()).id === v.id, [last, m]);
await ended();
await ended();
v = await vote();
m = await mus();
check('музыка: прослушаны все — с начала, кроме доигравшего', v.on && same(m.heard, [last]) && !m.vote.list.includes(last), m);
await wiki('<<sg-mus play folder "Папка/Плейлист 1">>');
check('музыка: включили на терминале — голосование отменено', (await vote()).on === false && (await mus()).vote === null && (await mus()).cur === 'Папка/Плейлист 1/А');
await put('vote', {on: true, id: 'other', until: Date.now() + 60000, options: ['а', 'б']});
await ended();
await ended();
await page.waitForTimeout(800);
check('музыка: идёт другое голосование — ждёт', (await vote()).id === 'other' && (await mus()).vote.result === undefined);
await put('vote', {on: false, id: 'other', until: 0});
check('музыка: другое кончилось — началось своё', await until(() => /^music-/.test(window.SgTermNet.state.vote.id) && window.SgTermNet.state.vote.on));
await page.evaluate(() => { SugarCube.State.variables.sgMusic.vote.until = Date.now() - 1; });
check('музыка: никто не голосовал — случайный из предложенных', await until(() => { const s = SugarCube.State.variables.sgMusic; return s.playing && s.vote && s.vote.list.includes(s.run.folder); }), await mus());
await wiki('<<sg-mus play folder "Радио/Записи">>');
await ended();
check('музыка: папка радио без отметки — без голосования', (await mus()).vote === null && !(await vote()).on);
await wiki('<<sg-mus play folder "Радио/Плейлист 3">>');
await page.evaluate(() => { SugarCube.State.variables.sgMusic.heard = {'Папка/Плейлист 1': 1}; });
await ended();
await ended();
m = await mus();
check('музыка: плейлист радио доиграл — голосование; в нём нет ни его, ни «Записей»', (await until(() => window.SgTermNet.state.vote.on)) && m.vote && m.vote.list.length === 2 && !m.vote.list.some(x => /Радио/.test(x)), m);
await page.evaluate(() => { SugarCube.State.variables.sgMusic.vote.until = Date.now() - 1; });
await until(() => SugarCube.State.variables.sgMusic.playing);
await put('chapter', {n: 2});
await ended();
await ended();
m = await mus();
check('музыка: в другой главе — по кругу, как раньше', m.playing && m.cur.endsWith('/А') && !(await vote()).on, m);

/* ----- перезагрузка терминала ----- */
await put('chapter', {n: 1});
await put('task:t2', null);
await page.evaluate(() => { delete SugarCube.State.variables.sgBusy; });
await busy();
const state = await page.evaluate(() => window.SgTermNet.state);
await page.evaluate(() => { $(document.createElement('div')).wiki('<<set $probe to 1>>'); SugarCube.setup.signaly.busyTick(); });
await page.waitForTimeout(600);
await page.reload();
await page.waitForSelector('#sg-start');
await start(state);
check('после перезагрузки: очередь та же', state.termbusy && same(await page.evaluate(() => { SugarCube.setup.signaly.busyTick(); return SgTermNet.state.termbusy; }), state.termbusy), state.termbusy);
check('без ошибок в консоли', errors.length === 0, errors.slice(0, 5));

await browser.close();
const ok = results.filter(Boolean).length;
console.log(`${ok}/${results.length} ${ok === results.length ? 'ВСЁ ХОРОШО' : 'ЕСТЬ ОШИБКИ'}`);
process.exit(ok === results.length ? 0 : 1);
