// Терминал-07 (06, 675, 795, 833; К11), движок 38 — проверка в Chromium: блок «Раскрытие» <<sg-published>>.
// Терминал-08 (06, 860 — меняет 838; 836; Т70-6), движок 39: по разделам файлов (порядок 860), без персонажей; имя —
// showName (пусто — название блока), в разделе — по дате в мире игры (без даты — в конце); sec — только эти разделы
// (номера или названия); названия — из пассажа «Приложение» (docSecNames, у девятого — своё);
// искажённый файл планшета (garble N) не виден, пока глава центра меньше N; окно файла — текст как есть, картинки,
// записи — кнопкой «▶ ПРОСЛУШАТЬ ЗАПИСЬ», которая становится шкалой (пауза — щелчок), видео — поверх; записи и видео —
// только при верном условии audio, иначе надпись lock. Тексты — нейтральные (репозиторий открытый).
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node published-play.mjs <история.twee (шаблон)> <папка с media> <playwright>
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import http from 'http';
import path from 'path';

const [storyPath, gameDir, playwrightPath] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);

const story = fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n');
const test =
	story.replace(/(:: StoryInit[^\n]*\n)/, '$1<<set $pbSound to false>>\n').replace(/\s*$/, '\n') +
	`
:: PbAll {"position":"100,0","size":"100,100"}
Все
<<sg-published headings audio "$pbSound">>

:: PbTwo {"position":"200,0","size":"100,100"}
Только связь
<<sg-published sec "Световолновая связь" form button kind amber lock "ЗАКРЫТО" empty "ПУСТО">>

:: PbNine {"position":"300,0","size":"100,100"}
Найденное и старое who
<<sg-published sec "8" who "9" empty "НИЧЕГО">>

:: Отсек/Журнал А [app-block] {"position":"100,300","size":"100,100"}
<<app-block "b1" who "1" more '{"story":true,"audio":"rec.mp3","flash":"clip.mp4","showName":"−1 год. Журнал А","readSec":120,"readDelay":15}'>>
Первая **строка**
  вторая с <отступом>

<<app-img "media/app/pic.png" "Подпись картинки">>
Текст после картинки
<<app-audio "media/app/voice.mp3" "Голос">>

:: 7-7-Б100 [app-block] {"position":"200,300","size":"100,100"}
<<app-block "b2" who "2" more '{"story":true,"pub":"now","showName":"+1 год. Письмо"}'>>
Строка Б

:: Журнал В [app-block] {"position":"300,300","size":"100,100"}
<<app-block "b3" who "1" title "Свой заголовок" more '{"story":true}'>>
\\<<app-text>> — не команда

:: 9-9-0100М [app-block] {"position":"400,300","size":"100,100"}
<<app-block "b4" who "1" more '{"story":true,"mOf":"b1"}'>>
Мысли

:: Планшет [app-block] {"position":"500,300","size":"100,100"}
<<app-block "b5" who "1" garble 2 more '{"story":true,"showName":"−2 года. Искажённый"}'>>
Искажено

:: Видео без записи [app-block] {"position":"600,300","size":"100,100"}
<<app-block "b6" who "1" more '{"story":true,"flash":"clip.mp4","docSec":8,"showName":"Находка"}'>>
Видео

:: Девятый [app-block] {"position":"700,300","size":"100,100"}
<<app-block "b7" who "1" more '{"story":true,"docSec":9,"showName":"Лист"}'>>
Лист

:: Приложение [app-settings] {"position":"800,300","size":"100,100"}
<<app-general>>{"story":{"docSecNames":["","","","","","","","","Свой девятый"]}}<</app-general>>
`;

// записи и видео для кнопки и шкалы (пустышки шаблона короче секунды)
fs.mkdirSync(path.join(gameDir, 'media/app'), {recursive: true});
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '8', path.join(gameDir, 'media/app/rec.mp3')]);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '1', path.join(gameDir, 'media/app/voice.mp3')]);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=green:s=64x64:d=3', '-c:v', 'libvpx-vp9', path.join(gameDir, 'media/app/clip.mp4')]);
fs.writeFileSync(path.join(gameDir, 'published-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'published-test.twee'), path.join(gameDir, 'published-test.html')]);

const server = http
	.createServer((req, res) => {
		const file = path.join(gameDir, decodeURIComponent(req.url.split('?')[0]));
		if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
			res.writeHead(404);
			res.end();
			return;
		}
		const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.mp3') ? 'audio/mpeg' : file.endsWith('.mp4') ? 'video/mp4' : 'application/octet-stream';
		const size = fs.statSync(file).size;
		const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');

		// Терминал-08: Range — без него Chromium не перематывает запись (шкала Т70-6)
		if (range) {
			const start = range[1] ? Number(range[1]) : 0;
			const end = range[2] ? Number(range[2]) : size - 1;

			res.writeHead(206, {'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1});
			fs.createReadStream(file, {start, end}).pipe(res);
			return;
		}
		res.writeHead(200, {'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': size});
		fs.createReadStream(file).pipe(res);
	})
	.listen(0);
const base = `http://localhost:${server.address().port}/`;
const results = [];
const check = (name, ok, more = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || !more ? '' : ' — ' + JSON.stringify(more)}`);
};
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const errors = [];
const page = await browser.newPage({viewport: {width: 1920, height: 1080}});

page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
await page.goto(base + 'published-test.html');
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');
await page.waitForTimeout(300);
await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());

const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(350);
};
const setState = st =>
	page.evaluate(s => {
		window.SgTermNet.state = s;
	}, st);
const view = () =>
	page.evaluate(() =>
		[...document.querySelectorAll('.passage .sg-published')].map(box => ({
			count: box.getAttribute('data-count'),
			empty: box.querySelector('.sg-published-empty')?.textContent ?? null,
			heads: [...box.querySelectorAll('.sg-art-heading')].map(x => x.textContent),
			items: [...box.querySelectorAll('.sg-published-item')].map(x => ({id: x.getAttribute('data-id'), text: x.textContent, button: !!x.querySelector('button'), amber: !!x.querySelector('.amber')}))
		}))
	);
const dialog = () =>
	page.evaluate(() => {
		const d = document.querySelector('#ui-dialog');
		const open = !!d && d.classList.contains('open');
		const body = document.querySelector('#ui-dialog-body');

		return {
			open,
			title: document.querySelector('#ui-dialog-title')?.textContent ?? '',
			cls: body?.className ?? '',
			texts: [...(body?.querySelectorAll('.sg-published-text') ?? [])].map(x => x.textContent),
			html: [...(body?.querySelectorAll('.sg-published-text') ?? [])].map(x => x.innerHTML),
			imgs: [...(body?.querySelectorAll('.sg-published-img img') ?? [])].map(x => x.getAttribute('src')),
			captions: [...(body?.querySelectorAll('.sg-published-caption') ?? [])].map(x => x.textContent),
			recs: body?.querySelectorAll('.sg-rec').length ?? 0,
			vids: body?.querySelectorAll('.sg-rec-vid').length ?? 0,
			btnText: body?.querySelector('.sg-rec-btn')?.textContent ?? '',
			locks: [...(body?.querySelectorAll('.sg-published-lock') ?? [])].map(x => x.textContent),
			order: [...(body?.children ?? [])].map(x => x.className)
		};
	});
const closeDialog = async () => {
	await page.evaluate(() => SugarCube.Dialog.close());
	await page.waitForTimeout(300);
};

check('модуль сети в игре есть', await page.evaluate(() => !!window.SgTermNet));
check('движок 63', await page.evaluate(() => SugarCube.setup.signaly.engine === 63));

/* 1. Пусто */
await setState({});
await go('PbAll');
let v = await view();
check('пусто: надпись по умолчанию', v[0]?.empty === 'НЕТ РАСКРЫТЫХ ФАЙЛОВ' && v[0].count === '0', v);

/* 2. Раскрытые пяти файлов двух персонажей, глава 1: искажённый не виден (836), разделы — по порядку 860, без персонажей */
const all = {
	'reveal:acc2:b2': {id: 'b2', title: '7-7-Б100', acc: 'acc2', name: 'Второй', num: '2', at: 3000, auto: true},
	'reveal:acc1:b1': {id: 'b1', title: 'Журнал А', acc: 'acc1', name: 'Первый', num: '1', at: 1000},
	'reveal:acc1:b3': {id: 'b3', title: '', acc: 'acc1', name: 'Первый', num: '1', at: 2000},
	'reveal:acc1:b4': {id: 'b4', title: '9-9-0100М', acc: 'acc1', name: 'Первый', num: '1', at: 4000},
	'reveal:acc1:b5': {id: 'b5', title: 'Планшет', acc: 'acc1', name: 'Первый', num: '1', at: 500},
	'reveal:acc1:b6': {id: 'b6', title: 'Видео без записи', acc: 'acc1', name: 'Первый', num: '1', at: 600},
	'reveal:acc1:b7': {id: 'b7', title: 'Девятый', acc: 'acc1', name: 'Первый', num: '1', at: 700},
	chapter: {n: 1},
	radio: {level: 1},
	'var:x': 5
};
await setState(all);
await page.evaluate(() => SugarCube.setup.signaly.revealRefresh());
await page.waitForTimeout(200);
v = await view();
check('обновление без перехода: 6 файлов (искажённый в главе 1 не виден — 836)', v[0]?.count === '6' && !v[0].items.some(x => x.id === 'b5'), v);
check(
	'разделы по порядку 860: Архив, Записи экипажа («М»), Световолновая связь (код с «Б»), Найденное (8), девятый — своё название из «Приложения»',
	JSON.stringify(v[0]?.heads) === JSON.stringify(['Архив', 'Записи экипажа', 'Световолновая связь', 'Найденное', 'Свой девятый']),
	v[0]?.heads
);
check(
	'имена — «Имя на экранах», без него — название блока; в «Архиве» — по дате, без даты — в конце',
	JSON.stringify(v[0]?.items.map(x => x.text)) === JSON.stringify(['−1 год. Журнал А', 'Свой заголовок', '9-9-0100М', '+1 год. Письмо', 'Находка', 'Лист']),
	v[0]?.items
);
check('ни номера, ни имени персонажа нет', await page.evaluate(() => !/Первый|Второй|№/.test(document.querySelector('.passage .sg-published').innerText)));
check('ссылками по умолчанию', v[0]?.items.every(x => !x.button));

/* 3. Глава 2 — искажённый расшифрован: первым в «Архиве» (−2 года) */
await setState({...all, chapter: {n: 2}});
await page.evaluate(() => SugarCube.setup.signaly.revealRefresh());
await page.waitForTimeout(200);
v = await view();
check('глава 2: искажённый виден, по дате — первым', v[0]?.count === '7' && v[0].items[0]?.text === '−2 года. Искажённый', v[0]?.items);

/* 4. Окно файла: текст как есть, картинка, записи закрыты (условие ложно) */
await page.click('.sg-published-item[data-id="b1"] a');
await page.waitForTimeout(400);
let d = await dialog();
check('окно открыто, заголовок — имя на экранах', d.open && d.title === '−1 год. Журнал А', d);
check('свой класс окна', /sg-published-dialog/.test(d.cls), d.cls);
check('текст — разметкой приложения: жирный, перевод строки, «<» не команда', JSON.stringify(d.html) === JSON.stringify(['<p>Первая <b>строка</b><br>  вторая с &lt;отступом&gt;</p>', '<p>Текст после картинки</p>']), d.html);
check('картинка и подпись', JSON.stringify(d.imgs) === JSON.stringify(['media/app/pic.png']) && d.captions.includes('Подпись картинки'), d);
check('записи и видео не играют — надпись по умолчанию у обеих, кнопок нет', d.recs === 0 && d.vids === 0 && JSON.stringify(d.locks) === JSON.stringify(['ЗАПИСЬ НЕДОСТУПНА', 'ЗАПИСЬ НЕДОСТУПНА']), d);
check(
	'порядок: запись файла, текст, картинка, текст, запись',
	JSON.stringify(d.order) ===
		JSON.stringify(['sg-published-audio', 'sg-published-text', 'sg-published-img', 'sg-published-text', 'sg-published-audio']),
	d.order
);
await closeDialog();

/* 5. Условие верно — кнопки записи (Т70-6): нажал — шкала, щелчок — пауза и снова кнопка; видео — поверх */
await page.evaluate(() => (SugarCube.State.variables.pbSound = true));
await page.click('.sg-published-item[data-id="b1"] a');
await page.waitForTimeout(400);
d = await dialog();
check('условие верно — две кнопки «▶ ПРОСЛУШАТЬ ЗАПИСЬ», у записи файла — ▶ видео', d.recs === 2 && d.btnText === '▶ ПРОСЛУШАТЬ ЗАПИСЬ' && d.vids === 1 && d.locks.length === 0, d);
check('подпись записи', d.captions.includes('Голос'), d.captions);
await page.click('#ui-dialog-body .sg-rec >> nth=0 >> .sg-rec-btn');
await page.waitForFunction(() => {
	const r = document.querySelector('#ui-dialog-body .sg-rec');

	return r.sgAudio && !r.sgAudio.paused && r.sgAudio.currentTime > 0.3;
}, null, {timeout: 5000}).catch(() => {});
const rec = () =>
	page.evaluate(() => {
		const r = document.querySelector('#ui-dialog-body .sg-rec');

		return {
			btn: !r.querySelector('.sg-rec-btn').hidden,
			bar: !r.querySelector('.sg-rec-bar').hidden,
			paused: r.sgAudio.paused,
			src: r.sgAudio.src.replace(/^.*\/media\//, 'media/'),
			time: r.querySelector('.sg-rec-time').textContent,
			fill: parseFloat(r.querySelector('.sg-rec-fill').style.width) || 0,
			t: r.sgAudio.currentTime
		};
	});
let r = await rec();
check('нажал — играет запись файла, вместо кнопки шкала со временем', !r.paused && r.bar && !r.btn && r.src === 'media/app/rec.mp3' && /^0:0\d \/ 0:08$/.test(r.time), r);
// перемотка: тянуть по шкале к 3/4
const box = await page.evaluate(() => {
	const b = document.querySelector('#ui-dialog-body .sg-rec-bar').getBoundingClientRect();

	return {x: b.left, y: b.top + b.height / 2, w: b.width};
});
await page.mouse.move(box.x + box.w * 0.2, box.y);
await page.mouse.down();
await page.mouse.move(box.x + box.w * 0.5, box.y, {steps: 4});
await page.mouse.move(box.x + box.w * 0.75, box.y, {steps: 4});
await page.mouse.up();
await page.waitForTimeout(150);
r = await rec();
check('тянуть по шкале — перемотка (около 6 с из 8), не пауза', !r.paused && r.t > 5 && r.t < 7.5 && r.fill > 60, r);
await page.mouse.click(box.x + box.w * 0.3, box.y);
await page.waitForTimeout(150);
r = await rec();
check('щелчок по шкале — пауза и снова кнопка', r.paused && r.btn && !r.bar, r);
// вторая запись останавливает первую
await page.click('#ui-dialog-body .sg-rec-btn >> nth=0');
await page.waitForTimeout(200);
await page.click('#ui-dialog-body .sg-rec >> nth=1 >> .sg-rec-btn');
await page.waitForTimeout(300);
check('вторая запись останавливает первую', await page.evaluate(() => {
	const [a, b] = [...document.querySelectorAll('#ui-dialog-body .sg-rec')].map(x => x.sgAudio);

	return a.paused && b.src.endsWith('media/app/voice.mp3');
}));
await page.click('#ui-dialog-body .sg-rec-vid');
await page.waitForTimeout(400);
check('▶ видео — поверх всего, запись на паузе', await page.evaluate(() => {
	const o = document.querySelector('.sg-rec-overlay video');

	return !!o && o.getAttribute('src') === 'media/app/clip.mp4' && document.querySelector('#ui-dialog-body .sg-rec').sgAudio.paused;
}));
await page.click('.sg-rec-overlay');
await page.waitForTimeout(200);
check('щелчок — видео закрылось', await page.evaluate(() => !document.querySelector('.sg-rec-overlay')));
await page.click('#ui-dialog-body .sg-rec-vid');
await page.waitForFunction(() => !document.querySelector('.sg-rec-overlay'), null, {timeout: 8000}).catch(() => {});
check('видео доиграло — закрылось само', await page.evaluate(() => !document.querySelector('.sg-rec-overlay')));
await page.click('#ui-dialog-body .sg-rec-btn >> nth=0');
await page.waitForTimeout(200);
await closeDialog();
check('окно закрыто — запись на паузе', await page.evaluate(() => [...document.querySelectorAll('.sg-rec')].every(x => !x.sgAudio || x.sgAudio.paused)));

/* 6. Видео без записи — своя кнопка «▶ СМОТРЕТЬ ВИДЕО» */
await page.click('.sg-published-item[data-id="b6"] a');
await page.waitForTimeout(400);
check('видео без записи — кнопка «▶ СМОТРЕТЬ ВИДЕО»', await page.evaluate(() => document.querySelector('#ui-dialog-body .sg-rec-video')?.textContent === '▶ СМОТРЕТЬ ВИДЕО'));
await page.click('#ui-dialog-body .sg-rec-video');
await page.waitForTimeout(300);
check('и оно — поверх', await page.evaluate(() => !!document.querySelector('.sg-rec-overlay video')));
await closeDialog();
check('окно закрыто — видео тоже', await page.evaluate(() => !document.querySelector('.sg-rec-overlay')));

/* 7. Экранированная строка — текст */
await page.click('.sg-published-item[data-id="b3"] a');
await page.waitForTimeout(400);
d = await dialog();
check('«\\<<app-text>>» — строка текста без «\\»', d.title === 'Свой заголовок' && JSON.stringify(d.texts) === JSON.stringify(['<<app-text>> — не команда']), d);
await closeDialog();

/* 8. Только раздел (sec), кнопки, вид, своя надпись записи; старое who не действует */
await page.evaluate(() => (SugarCube.State.variables.pbSound = false));
await go('PbTwo');
v = await view();
check('sec «Световолновая связь»: только b2, без заголовков (headings не задан)', v[0]?.count === '1' && v[0].items[0]?.id === 'b2' && v[0].heads.length === 0, v);
check('кнопками и с видом amber', v[0]?.items[0]?.button && v[0].items[0].amber, v[0]?.items);
await page.click('.sg-published-item[data-id="b2"] button');
await page.waitForTimeout(400);
d = await dialog();
check('файл без записей — надписи нет; текст', d.title === '+1 год. Письмо' && d.locks.length === 0 && JSON.stringify(d.texts) === JSON.stringify(['Строка Б']), d);
await closeDialog();
await go('PbNine');
v = await view();
check('sec "8" и старое who "9" — who не действует: файл b6 виден', v[0]?.count === '1' && v[0].items[0]?.id === 'b6', v);
await setState({});
await page.evaluate(() => SugarCube.setup.signaly.revealRefresh());
await page.waitForTimeout(200);
v = await view();
check('пусто — своя надпись', v[0]?.empty === 'НИЧЕГО', v);

/* 9. Блока нет в истории — имя из ключа, «Архив», окно без текста, без ошибок */
await setState({'reveal:acc1:zz': {id: 'zz', title: 'Неизвестный', acc: 'acc1', name: '', num: '1', at: 1}});
await go('PbAll');
v = await view();
check('неизвестный блок: строка с названием из ключа, раздел «Архив»', v[0]?.items[0]?.text === 'Неизвестный' && v[0].heads[0] === 'Архив', v);
await page.click('.sg-published-item[data-id="zz"] a');
await page.waitForTimeout(400);
d = await dialog();
check('неизвестный блок: окно с названием, пустое', d.open && d.title === 'Неизвестный' && d.texts.length === 0, d);
await closeDialog();

/* 10. Сброс центра — пусто */
await setState({});
await page.evaluate(() => SugarCube.setup.signaly.revealRefresh());
await page.waitForTimeout(200);
v = await view();
check('после сброса — пусто', v[0]?.empty === 'НЕТ РАСКРЫТЫХ ФАЙЛОВ', v);

check('ошибок на странице нет', errors.length === 0, errors);

await browser.close();
server.close();

const failed = results.filter(ok => !ok).length;

console.log(`\n${results.length - failed}/${results.length} проверок пройдено`);
process.exit(failed ? 1 : 0);
