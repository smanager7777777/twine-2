// Терминал-07 (06, 675, 795, 833; К11), движок 38 — проверка в Chromium: блок «Раскрытие» <<sg-published>>.
// Телефон пишет общий ключ центра reveal:<аккаунт>:<id блока> = {id, title, acc, name, num, at[, auto]}; терминал
// показывает раскрытые файлы по персонажам (по номеру), новые сверху; файл — окно с текстом блока приложения как есть,
// картинками и записями; записи — только при верном условии audio, иначе надпись lock. Пустой список, «кому» (who),
// кнопки и вид, неизвестный блок, обновление списка. Тексты — нейтральные (репозиторий открытый).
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
Только второй
<<sg-published who "2" form button kind amber lock "ЗАКРЫТО" empty "ПУСТО">>

:: PbNine {"position":"300,0","size":"100,100"}
Девятый
<<sg-published who "9" empty "НИЧЕГО">>

:: Отсек/Журнал А [app-block] {"position":"100,300","size":"100,100"}
<<app-block "b1" who "1" more '{"story":true,"audio":"rec.mp3","readSec":120,"readDelay":15}'>>
Первая **строка**
  вторая с <отступом>

<<app-img "media/app/pic.png" "Подпись картинки">>
Текст после картинки
<<app-audio "media/app/voice.mp3" "Голос">>

:: Журнал Б [app-block] {"position":"200,300","size":"100,100"}
<<app-block "b2" who "2" more '{"story":true,"pub":"now"}'>>
Строка Б

:: Журнал В [app-block] {"position":"300,300","size":"100,100"}
<<app-block "b3" who "1" title "Свой заголовок" more '{"story":true}'>>
\\<<app-text>> — не команда
`;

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
		res.writeHead(200, {'Content-Type': file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream'});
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
			audios: [...(body?.querySelectorAll('.sg-published-audio audio') ?? [])].map(x => x.getAttribute('src')),
			locks: [...(body?.querySelectorAll('.sg-published-lock') ?? [])].map(x => x.textContent),
			order: [...(body?.children ?? [])].map(x => x.className)
		};
	});
const closeDialog = async () => {
	await page.evaluate(() => SugarCube.Dialog.close());
	await page.waitForTimeout(300);
};

check('модуль сети в игре есть', await page.evaluate(() => !!window.SgTermNet));
check('движок 38', await page.evaluate(() => SugarCube.setup.signaly.engine === 38));

/* 1. Пусто */
await setState({});
await go('PbAll');
let v = await view();
check('пусто: надпись по умолчанию', v[0]?.empty === 'НЕТ РАСКРЫТЫХ ФАЙЛОВ' && v[0].count === '0', v);

/* 2. Три раскрытых у двух персонажей + чужой ключ */
await setState({
	'reveal:acc2:b2': {id: 'b2', title: 'Журнал Б', acc: 'acc2', name: 'Второй', num: '2', at: 3000, auto: true},
	'reveal:acc1:b1': {id: 'b1', title: 'Журнал А', acc: 'acc1', name: 'Первый', num: '1', at: 1000},
	'reveal:acc1:b3': {id: 'b3', title: '', acc: 'acc1', name: 'Первый', num: '1', at: 2000},
	radio: {level: 1},
	'var:x': 5
});
await page.evaluate(() => SugarCube.setup.signaly.revealRefresh());
await page.waitForTimeout(200);
v = await view();
check('обновление без перехода: 3 файла', v[0]?.count === '3', v);
check('персонажи по номеру: №1, потом №2', JSON.stringify(v[0]?.heads) === JSON.stringify(['№1 Первый', '№2 Второй']), v[0]?.heads);
check(
	'внутри — новые сверху; без названия — из блока («title»)',
	JSON.stringify(v[0]?.items.map(x => x.text)) === JSON.stringify(['Свой заголовок', 'Журнал А', 'Журнал Б']),
	v[0]?.items
);
check('ссылками по умолчанию', v[0]?.items.every(x => !x.button));

/* 3. Окно файла: текст как есть, картинка, записи закрыты (условие ложно) */
await page.click('.sg-published-item[data-id="b1"] a');
await page.waitForTimeout(400);
let d = await dialog();
check('окно открыто, заголовок — название файла', d.open && d.title === 'Журнал А', d);
check('свой класс окна', /sg-published-dialog/.test(d.cls), d.cls);
check('текст — разметкой приложения: жирный, перевод строки, «<» не команда', JSON.stringify(d.html) === JSON.stringify(['<p>Первая <b>строка</b><br>  вторая с &lt;отступом&gt;</p>', '<p>Текст после картинки</p>']), d.html);
check('картинка и подпись', JSON.stringify(d.imgs) === JSON.stringify(['media/app/pic.png']) && d.captions.includes('Подпись картинки'), d);
check('записи не играют — надпись по умолчанию у обеих (запись файла и строка блока)', d.audios.length === 0 && JSON.stringify(d.locks) === JSON.stringify(['ЗАПИСЬ НЕДОСТУПНА', 'ЗАПИСЬ НЕДОСТУПНА']), d);
check(
	'порядок: запись файла, текст, картинка, текст, запись',
	JSON.stringify(d.order) ===
		JSON.stringify(['sg-published-audio', 'sg-published-text', 'sg-published-img', 'sg-published-text', 'sg-published-audio']),
	d.order
);
await closeDialog();

/* 4. Условие верно — записи играют */
await page.evaluate(() => (SugarCube.State.variables.pbSound = true));
await page.click('.sg-published-item[data-id="b1"] a');
await page.waitForTimeout(400);
d = await dialog();
check('условие верно — две записи с путями media/app/', JSON.stringify(d.audios) === JSON.stringify(['media/app/rec.mp3', 'media/app/voice.mp3']) && d.locks.length === 0, d);
check('подпись записи', d.captions.includes('Голос'), d.captions);
await closeDialog();

/* 5. Экранированная строка — текст */
await page.click('.sg-published-item[data-id="b3"] a');
await page.waitForTimeout(400);
d = await dialog();
check('«\\<<app-text>>» — строка текста без «\\»', d.title === 'Свой заголовок' && JSON.stringify(d.texts) === JSON.stringify(['<<app-text>> — не команда']), d);
await closeDialog();

/* 6. Раздел персонажа (who), кнопки, вид, своя надпись записи */
await go('PbTwo');
v = await view();
check('who "2": только файлы №2', v[0]?.count === '1' && v[0].items[0]?.id === 'b2', v);
check('без заголовков (headings не задан)', v[0]?.heads.length === 0, v[0]?.heads);
check('кнопками и с видом amber', v[0]?.items[0]?.button && v[0].items[0].amber, v[0]?.items);
await page.click('.sg-published-item[data-id="b2"] button');
await page.waitForTimeout(400);
d = await dialog();
check('файл без записей — надписи нет; текст', d.title === 'Журнал Б' && d.locks.length === 0 && JSON.stringify(d.texts) === JSON.stringify(['Строка Б']), d);
await closeDialog();
await go('PbNine');
v = await view();
check('who "9": своя надпись «пусто»', v[0]?.empty === 'НИЧЕГО', v);

/* 7. Блока нет в истории — заголовок из ключа, окно без текста, без ошибок */
await setState({'reveal:acc1:zz': {id: 'zz', title: 'Неизвестный', acc: 'acc1', name: '', num: '1', at: 1}});
await go('PbAll');
v = await view();
check('неизвестный блок: строка с названием из ключа, заголовок — только номер', v[0]?.items[0]?.text === 'Неизвестный' && v[0].heads[0] === '№1', v);
await page.click('.sg-published-item[data-id="zz"] a');
await page.waitForTimeout(400);
d = await dialog();
check('неизвестный блок: окно с названием, пустое', d.open && d.title === 'Неизвестный' && d.texts.length === 0, d);
await closeDialog();

/* 8. Сброс центра — пусто */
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
