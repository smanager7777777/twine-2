// Экспресс Т28 (06, 195, 196, 526; app/05, П-172), движок 62 — проверка в Chromium: каналы блока «Камера» (веб-камера, телефоны, ролики),
// время взлома и помощь коллеги. Модуль сети — настоящий; центр и телефоны — поддельный WebSocket (настоящие — в real-phone-play).
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node channels-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const person = (num, id, prof) => `<<sg-person "${num}" pin "${num}${num}${num}" phone '{"id":"${id}","name":"Имя ${num}","profession":"${prof}"}'>>`;
const words = 'words "СТОЛ, ДОМА, ЛЕСА, ОКНО" key "СТОЛ" count 4 attempts 3 rows 6 cols 14 fail "Провал" win "Успех" delay 0.2';
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n') +
	`
:: Проба кодов [sg-codes] {"position":"0,100","size":"100,100"}
${person(1, 'p1', 'Слесарь')}
${person(2, 'p2', 'Повар')}
${person(3, 'p3', 'Сторож')}

:: Пусто {"position":"100,0","size":"100,100"}
Пусто

:: Каналы {"position":"200,0","size":"100,100"}
<<sg-camera width 480 height 270 phones 1 clip1 "media/video/ch-clip.webm" border 2>>

:: Ролики {"position":"300,0","size":"100,100"}
<<sg-camera width 480 height 270 clip1 "media/video/ch-clip.webm" chlabel "ОТСЕК {номер}" chnoise 0.3 chsound "media/audio/ch-switch.wav" chvolume 70 nonoise 0>>

:: Обычная {"position":"400,0","size":"100,100"}
<<sg-camera width 480 height 270>>

:: Взлом {"position":"500,0","size":"100,100"}
<<sg-hack ${words} time 20 help 30 helpcode "ПМ-1" helpchance 100 helpwho "2">>
<<sg-hack-fail>><<set $failed to ($failed || 0) + 1>>
<</sg-hack>>

:: Взлом скорый {"position":"600,0","size":"100,100"}
<<sg-hack ${words} time 3 timeout "ПОЗДНО">>
<<sg-hack-fail>><<set $failed to ($failed || 0) + 1>>
<</sg-hack>>

:: Взлом свой {"position":"700,0","size":"100,100"}
<<sg-hack ${words} time 40 timeby "1: 90, 3: 15" help 30 helpcode "ПМ-1" helpchance 100 timetext "[{время}]">>
<</sg-hack>>

:: Взлом без счёта {"position":"800,0","size":"100,100"}
<<sg-hack ${words} help 30 helpcode "ПМ-1" helpchance 100>>
<</sg-hack>>

:: Провал {"position":"900,0","size":"100,100"}
Провал

:: Успех {"position":"900,100","size":"100,100"}
Успех
`;

['media/audio', 'media/video'].forEach(d => fs.mkdirSync(path.join(gameDir, d), {recursive: true}));
const ff = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args]);
ff('-f', 'lavfi', '-i', 'color=c=red:s=64x36:r=5:d=1', '-c:v', 'libvpx', path.join(gameDir, 'media/video/ch-clip.webm'));
ff('-f', 'lavfi', '-i', 'sine=f=500:r=8000:d=0.3', path.join(gameDir, 'media/audio/ch-switch.wav'));
fs.writeFileSync(path.join(gameDir, 'channels-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'channels-test.twee'), path.join(gameDir, 'channels-test.html')]);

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
await page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;

	window.played = [];
	HTMLMediaElement.prototype.play = function () {
		if (this.tagName === 'AUDIO') window.played.push([this.src.startsWith('blob:') ? 'hiss' : this.src.split('/').pop(), Math.round(this.volume * 100)]);
		return play.call(this);
	};
	// веб-камера — синий холст
	navigator.mediaDevices &&
		(navigator.mediaDevices.getUserMedia = async () => {
			const c = document.createElement('canvas');
			const x = c.getContext('2d');

			c.width = 64;
			c.height = 36;
			setInterval(() => { x.fillStyle = '#0000ff'; x.fillRect(0, 0, 64, 36); }, 100);
			return c.captureStream(10);
		});
	// центр и телефоны: phones[id] = 'img' | 'busy' | … ; filming — кого терминал сейчас просит
	const hub = (window.hub = {phones: {}, filming: {}, log: [], seq: 1, ws: null});

	hub.say = o => hub.ws && hub.ws.onmessage && hub.ws.onmessage({data: JSON.stringify(o)});
	hub.event = (name, acc, num) => hub.say({t: 'msg', seq: ++hub.seq, kind: 'event', from: {acc, num, role: 'player'}, to: ['role:terminal'], body: {name}});
	const shot = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 18; const x = c.getContext('2d'); x.fillStyle = '#00ff00'; x.fillRect(0, 0, 32, 18); return c.toDataURL('image/jpeg').split(',')[1]; })();

	setInterval(() => Object.keys(hub.filming).forEach(id => {
		const st = hub.phones[id];

		if (st === 'img') hub.say({t: 'live', from: {acc: id}, body: {k: 'tcam', img: shot}});
		else if (st && st !== 'dead') hub.say({t: 'live', from: {acc: id}, body: {k: 'tcam', off: st}});
	}), 300);
	window.WebSocket = class {
		constructor() { this.readyState = 0; hub.ws = this; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 20); }
		close() { this.readyState = 3; this.onclose && this.onclose(); }
		send(s) {
			const o = JSON.parse(s);

			if (o.t === 'hello') setTimeout(() => hub.say({t: 'welcome', epoch: 'e1', seq: hub.seq, now: Date.now(), state: {}}), 10);
			if (o.t !== 'live' || !o.body || o.body.k !== 'tcam') return;
			hub.log.push([o.to[0], o.body]);
			if (o.body.ask) Object.keys(hub.phones).forEach(id => setTimeout(() => hub.phones[id] !== 'none' && hub.say({t: 'live', from: {acc: id}, body: {k: 'tcam', can: o.body.ask}}), 50));
			else {
				const id = o.to[0].slice(4);

				if (o.body.on) hub.filming[id] = 1;
				else delete hub.filming[id];
			}
		}
	};
});
await page.goto('file://' + path.join(path.resolve(gameDir), 'channels-test.html'));
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');
await page.waitForTimeout(300);
await page.evaluate(() => { document.fullscreenElement && document.exitFullscreen(); window.SgTermNet.connect('ws://hub'); });

const until = (fn, arg, ms = 8000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(300);
};
const cam = () => page.evaluate(() => SugarCube.setup.signaly.camera()[0]);
const until1 = (want, ms) => until(w => { const c = SugarCube.setup.signaly.camera()[0]; return !!c && Object.keys(w).every(k => c[k] === w[k]); }, want, ms);
const next = () => page.evaluate(() => document.querySelector('.sg-camera-next').click());
const prev = () => page.evaluate(() => document.querySelector('.sg-camera-prev').click());
const label = () => page.evaluate(() => document.querySelector('.sg-camera-channel').textContent);
const phones = x => page.evaluate(p => { window.hub.phones = p; }, x);
const filming = () => page.evaluate(() => Object.keys(window.hub.filming));
/** Цвет середины экрана камеры. */
const colour = async () => {
	const box = await (await page.$('.sg-camera-box')).boundingBox();
	const png = await page.screenshot({clip: {x: box.x + box.width / 2 - 4, y: box.y + box.height / 4, width: 8, height: 8}});

	return page.evaluate(async b => {
		const i = new Image();

		i.src = 'data:image/png;base64,' + b;
		await i.decode();
		const c = document.createElement('canvas');

		c.width = c.height = 1;
		c.getContext('2d').drawImage(i, 0, 0, 1, 1);
		const [r, g, bl] = c.getContext('2d').getImageData(0, 0, 1, 1).data;

		return r > 180 && g < 90 && bl < 90 ? 'red' : g > 180 && r < 90 ? 'green' : bl > 180 && r < 90 ? 'blue' : [r, g, bl].join();
	}, png.toString('base64'));
};
const turns = async (want, ms = 4000) => {
	for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(100)) if ((await colour()) === want) return true;
	return false;
};
/** Листать, пока не откроется канал нужного вида. */
const find = async kind => {
	for (let i = 0; i < 4 && (await cam()).kind !== kind; i++) await next();
	return (await cam()).kind === kind;
};

check('связь с центром', await until(() => window.SgTermNet.on));

/* 1. Каналы */
await go('Обычная');
check('камера без каналов — как была: кнопок нет', (await until1({off: false, channels: 0})) && !(await page.$('.sg-camera-bar')));
await phones({p1: 'img', p2: 'img'});
await go('Каналы');
check('канал 1 — веб-камера, сразу и без шума', (await until1({off: false, channels: 3, index: 0, kind: 'camera'})) && (await label()) === 'КАНАЛ 1' && (await turns('blue')), await cam());
check('пока канал не выбран — телефоны не снимают', (await filming()).length === 0);
await page.evaluate(() => { window.played = []; });
await next();
check('переключили — белый шум без надписи', await page.evaluate(() => { const c = SugarCube.setup.signaly.camera()[0]; return c.off && c.snow && getComputedStyle(document.querySelector('.sg-camera-off span')).visibility === 'hidden'; }));
check('…и шипение, если своего звука нет', await page.evaluate(() => window.played.some(x => x[0] === 'hiss' && x[1] === 40)), await page.evaluate(() => window.played));
await find('clip');
check('ролик — после шума, по кругу и без звука', (await until1({off: false, kind: 'clip'})) && (await page.evaluate(() => { const v = document.querySelector('.sg-camera-view video'); return v.loop && v.muted && !v.paused; })) && (await turns('red')), await colour());
await find('phone');
check('телефон — кадры на экране', (await until1({off: false, kind: 'phone'})) && (await turns('green')), await cam());
const first = (await cam()).who;
check('снимает только он; подпись — номер канала, без имени', (await filming()).join() === first && /^КАНАЛ [23]$/.test(await label()), [await filming(), await label()]);
if (shots) await page.screenshot({path: path.join(shots, 'channels.png')});
await prev();
check('ушли с канала — телефон свободен', await until(() => !Object.keys(window.hub.filming).length));
await find('phone');
check('снова канал телефона — случай выбирает другого', (await until1({off: false, kind: 'phone'})) && (await cam()).who !== first, [first, await cam()]);
const now = (await cam()).who;
await page.evaluate(id => { window.hub.phones[id] = 'busy'; }, now);
check('камера занята — помехи', await until1({off: true, snow: true}));
await page.evaluate(id => { window.hub.phones[id] = 'img'; }, now);
check('освободилась — картинка сама', await until1({off: false, who: now}));
await page.evaluate(id => { window.hub.phones[id] = 'hide'; }, now);
check('нет кадров 8 секунд — другой телефон', (await until1({off: false, who: first}, 16000)) && (await filming()).join() === first, [await cam(), await filming()]);
await go('Пусто');
check('ушли с экрана — телефон свободен', await until(() => !Object.keys(window.hub.filming).length));
await phones({});
await go('Каналы');
await find('phone');
check('показать некому — «нет сигнала» с надписью', await until1({off: true, snow: false, kind: 'phone'}));
await phones({p3: 'img'});
check('…появился телефон — картинка сама', await until1({off: false, who: 'p3'}, 12000));
await page.evaluate(() => document.querySelector('.sg-camera').remove());
check('блок убрали без перехода — телефон свободен', await until(() => !Object.keys(window.hub.filming).length));
await go('Ролики');
await page.evaluate(() => { window.played = []; });
await prev();
check('своя надпись и свой звук; назад с первого — последний', (await label()) === 'ОТСЕК 2' && (await page.evaluate(() => window.played.some(x => x[0] === 'ch-switch.wav' && x[1] === 70))));
check('короткий шум, потом ролик', await until1({off: false, kind: 'clip'}, 3000));

/* 2. Взлом на время */
const clock = () => page.evaluate(() => document.querySelector('.sg-hack-clock')?.textContent);
const helpOn = () => page.evaluate(() => !!document.querySelector('.sg-hack-help.sg-on'));
const secs = async () => { const m = /(\d+):(\d\d)/.exec((await clock()) || ''); return m ? +m[1] * 60 + +m[2] : -1; };
const helped = () => page.evaluate(() => document.querySelector('.sg-hack-clock')?.getAttribute('data-helped') || '');

await go('Взлом без счёта');
check('без времени — как было: ни счёта, ни QR', !(await clock()) && !(await page.$('.sg-hack-help')));
await go('Взлом скорый');
check('счёт времени', /^Время: 0:0[1-3]$/.test(await clock()), await clock());
await page.evaluate(() => { SugarCube.Dialog.create('Окно'); SugarCube.Dialog.open(); });
const held = await secs();
await page.waitForTimeout(2500);
check('открыто окно — время стоит', Math.abs((await secs()) - held) <= 1, [held, await secs()]);
await page.evaluate(() => SugarCube.Dialog.close());
check('время вышло — своя надпись, действия провала', await until(() => document.querySelector('.sg-hack-final')?.textContent === 'ПОЗДНО' && SugarCube.State.variables.failed === 1));
check('…и экран провала', await until(() => SugarCube.State.passage === 'Провал'));

await go('Взлом');
check('QR сначала не виден', !(await helpOn()));
check('посреди взлома — QR с именем того, кто нужен', (await until(() => !!document.querySelector('.sg-hack-help.sg-on svg'), null, 16000)) && (await page.evaluate(() => document.querySelector('.sg-hack-help-name').textContent)) === 'ПОВАР');
const size = await page.evaluate(() => { const r = document.querySelector('.sg-hack-help svg').getBoundingClientRect(); const f = document.querySelector('.sg-hack-field').getBoundingClientRect(); return {w: r.width, right: r.right, over: r.left < f.right}; });
check('QR — рядом с полем, не меньше 100 точек, на экране', size.w >= 100 && size.right <= 1920 && !size.over, size);
if (shots) await page.screenshot({path: path.join(shots, 'hack-help.png')});
const before = await secs();
await page.evaluate(() => window.hub.event('hack-help', 'p1', '1'));
check('сканировал другой — имя мигает, время не прибавилось', (await until(() => !!document.querySelector('.sg-hack-help.sg-wrong'))) && (await secs()) <= before && (await helped()) === '');
await page.evaluate(() => window.hub.event('hack-help', 'p2', '2'));
check('сканировал он — плюс 30 секунд, QR исчез', (await until(() => document.querySelector('.sg-hack-clock').getAttribute('data-helped') === '2')) && (await secs()) > before + 20 && !(await helpOn()), [before, await secs()]);
const after = await secs();
await page.evaluate(() => window.hub.event('hack-help', 'p2', '2'));
await page.waitForTimeout(800);
check('второй раз за взлом не прибавляет', (await secs()) <= after);
await page.click('.sg-hack-word[data-word="СТОЛ"]');
check('успех — счёт убран', (await clock()) === '' && (await until(() => SugarCube.State.passage === 'Успех')));

await go('Взлом свой');
check('кто у терминала — неизвестно: общее время, своя надпись', /^\[0:(40|39|38)\]$/.test(await clock()), await clock());
await page.evaluate(() => { SugarCube.State.variables.sgBusy = {now: {num: '3', accs: ['p3']}}; });
await go('Взлом свой');
check('у терминала №3 — его время', (await secs()) >= 13 && (await secs()) <= 15, await clock());
const names = new Set();
for (let i = 0; i < 12; i++) {
	await page.evaluate(() => SugarCube.Engine.play('Взлом свой'));
	await page.waitForTimeout(80);
	names.add(await page.evaluate(() => document.querySelector('.sg-hack-help-name')?.textContent));
}
check('зовут не того, кто у терминала', !names.has('СТОРОЖ') && [...names].every(n => ['СЛЕСАРЬ', 'ПОВАР'].includes(n)), [...names]);

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
