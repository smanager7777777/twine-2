// Проверка программы (Electron), Терминал-06: (1) «шёпот» (ползунок «Тихий»; Т63-1 а, 06, 828) у своего звука и
// «Короткого сигнала», «Образец текста» во «Общем» (game.textSample; Т63-2 б); (2) радио на телефоне (06, 829; Т64-2 —
// app/05, П-128): «Опубликовать пакет» кладёт в пакет game.radio — вид с эфиром, передачи и помехи, только mp3
// (есть только flac — «добавьте mp3», записи нет). Записи блока и сюжетного файла — jest (signaly-app-quiet-form).
// Пакет — test-net-pack.sgpack последнего релиза signaly-app (node signaly/tools/app-pack.mjs; ответ Ф-13 б).
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t06.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t06-'));
const game = path.join(home, 'Игра СИГНАЛЫ');
const shot = name => (process.env.SHOT || path.join(home, 'shot.png')).replace('.png', `-${name}.png`);
const results = [];
const check = (name, ok, extra = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${ok ? '' : String(extra).slice(0, 1500)}`);
};

const packs = process.env.PACKS || 'signaly/tests/.app-pack';
const packPath = path.join(packs, 'test-net-pack.sgpack');

if (!fs.existsSync(packPath)) {
	execFileSync('node', ['signaly/tools/app-pack.mjs'], {stdio: 'inherit'});
}

const source = JSON.parse(strFromU8(unzipSync(fs.readFileSync(packPath))['game.json']));
// Терминал-06 (06, 829; П-128): радио с эфиром в истории — вид «Эфир» (шум только flac), передачи «Перехват» (flac и mp3
// рядом), «Морзе» (только flac) и «Сигнал» (mp3); помеха вида — mp3. Файлы — в папке игры media/audio/t06/.
const twee = path.join(home, 'tmpl-t06.twee');
const A = 'media/audio/t06/';

fs.writeFileSync(
	twee,
	fs
		.readFileSync(process.env.TWEE, 'utf8')
		.replace(/\r\n/g, '\n')
		.replace(/(<<sg-radio-view "Сломанное"[^\n]*>>)/, `$1\n<<sg-radio-view "Эфир" type fixed noise "${A}шум.flac" noisevolume 50 jamsmin 1 jamsmax 2>>`)
		.replace(
			/(<<sg-music [^\n]*>>)/,
			`$1\n<<sg-folder "Т06 Дневники" section radio>>\n<<sg-folder "Т06 Эфир" section air>>\n` +
				`<<sg-track "Перехват" "${A}tx.flac" to "Т06 Дневники">>$t06 is 1<</sg-track>>\n<<sg-track "Морзе" "${A}mo.flac">><</sg-track>>\n` +
				`<<sg-track "Сигнал" "${A}sig.mp3" width 2>><</sg-track>>\n<<sg-folder "Эфир" section jam>>\n<<sg-track "Треск" "${A}j1.mp3">><</sg-track>>`
		)
);
fs.mkdirSync(path.join(game, A), {recursive: true});
['tx.flac', 'tx.mp3', 'mo.flac', 'sig.mp3', 'j1.mp3', 'шум.flac'].forEach(f => fs.writeFileSync(path.join(game, A, f), Buffer.from('ID3t06 ' + f)));

const app = await electron.launch({
	executablePath: process.env.ELECTRON_BIN || require('electron'),
	args: ['--no-sandbox', 'electron-build/main/src/electron/main-process/index.js'],
	env: {...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config')}
});
const win = await app.firstWindow();

await win.waitForLoadState('domcontentloaded');
await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setBounds({x: 0, y: 0, width: 1600, height: 1000}));
await app.evaluate(({dialog}, dir) => {
	dialog.showOpenDialog = async () => ({canceled: false, filePaths: [dir]});
}, game);
win.on('dialog', d => d.accept());
await win.waitForTimeout(3000);

const btn = re => win.getByRole('button', {name: re});

check('программа — «Twine СИГНАЛЫ 2» со своими настройками', (await app.evaluate(({app}) => app.getName())) === 'Twine СИГНАЛЫ 2' &&
	(await app.evaluate(({app}) => app.getPath('userData'))).endsWith('Twine СИГНАЛЫ 2'));
await btn(/^Пропустить$/).click();
await win.getByRole('tab', {name: 'Библиотека'}).click();
await btn(/^Импорт$/).click();
await win.locator('input[type=file]').setInputFiles(twee);
await win.waitForTimeout(1000);
if (await btn(/Импортировать/).count()) await btn(/Импортировать/).last().click();
await win.waitForTimeout(1000);
await win.getByText('27,03,2025').first().click();
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Редактировать$/).first().click();
await win.waitForTimeout(1500);
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Подробности$/).click();
await win.waitForTimeout(500);
await btn(/Выбрать папку игры/).click();
await win.waitForTimeout(800);
await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click();

const libDir = path.join(await app.evaluate(({app}) => app.getPath('documents')), 'Twine СИГНАЛЫ 2', 'Истории');
const storyFile = () =>
	fs
		.readFileSync(path.join(libDir, fs.readdirSync(libDir).find(f => f.startsWith('27_03_2025'))), 'utf8')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&amp;/g, '&');
const passageText = name => (new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>([\\s\\S]*?)</tw-passagedata>`).exec(storyFile()) || [])[1] || '';
const general = () => JSON.parse((/<<app-general>>(.*?)<<\/app-general>>/.exec(passageText('Приложение')) || [])[1] || '{}');
const chaptersOf = () => [...passageText('Приложение').matchAll(/<<app-chapter>>(.*?)<<\/app-chapter>>/g)].map(m => JSON.parse(m[1]));
const appWin = () => win.locator('.signaly-app-window').first();
const field = (label, scope = appWin()) => scope.getByLabel(label, {exact: true});
const tool = async name => {
	await win.getByRole('tab', {name: 'История'}).click();
	await win.locator('button.icon-button', {hasText: new RegExp(`^${name}$`)}).first().click();
	await win.waitForTimeout(800);
};
const save = async () => {
	await appWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
	await win.waitForTimeout(2500);
};

const people = () => [...passageText('Коды').matchAll(/<<sg-person "([^"]+)"[^>]*phone '(\{.*?\})'>>/g)].map(m => ({num: m[1], ...JSON.parse(m[2].replace(/\\'/g, "'").replace(/\\\\/g, '\\'))}));
const phoneOf = code => {
	const m = new RegExp(`<<sg-entry "${code}"[^>]*>>[\\s\\S]*?<<sg-phone>>(.*)`).exec(passageText('Коды'));
	return m ? JSON.parse(m[1]) : undefined;
};
const sounds = () => appWin().locator('.signaly-app-sound-row');
const icon = k => appWin().locator(`.signaly-app-icon[data-icon="${k}"]`);
const pixel = (k, r, c) => icon(k).locator('.signaly-app-icon-grid button').nth(r * 9 + c);

// 1. Пакет — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles({name: 'СЕТЬ-ТЕСТ.sgpack', mimeType: 'application/zip', buffer: fs.readFileSync(packPath)});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен', passageText('Приложение').includes('<<app-general>>') && storyFile().includes('Версия движка: 37'));

// 2. «Общее»: свой звук — «шёпот»; «Образец текста».
await appWin().getByRole('tab', {name: 'Общее'}).click();
await win.waitForTimeout(400);
const checkBox = appWin().locator('.signaly-app-sound-check');

check('голос проверки звука — образец «Тихого» (шёпотом), «Образец текста» — поле записи',
	(await checkBox.innerText()).includes('Записывайте числа шёпотом') && (await checkBox.getByLabel('Образец текста', {exact: true}).count()) === 1,
	(await checkBox.innerText()).slice(0, 500));
await checkBox.getByLabel('Образец текста', {exact: true}).selectOption('win.mp3');
await appWin().getByRole('button', {name: '+ Свой звук'}).click();
await win.waitForTimeout(300);
const quietOf = row => row.getByLabel('Шёпот (ползунок «Тихий»)', {exact: true});

check('новый свой звук — не шёпот', !(await quietOf(sounds().last()).isChecked()));
await quietOf(sounds().last()).check();
await win.screenshot({path: shot('general')});
await save();

const g = general();

check('сохранено: textSample и quiet у своего звука', g.textSample === 'win.mp3' && g.soundSet.at(-1).quiet === true && !('loud' in g.soundSet.at(-1)),
	JSON.stringify({t: g.textSample, s: g.soundSet}).slice(0, 600));

// 3. «Коды»: «Короткий сигнал» — «шёпот».
await win.keyboard.press('Escape');
await win.waitForTimeout(500);
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}
await tool('Коды');
const codesWin = win.locator('.signaly-sounds-window');
const fcode = source.codes.find(c => c.code && !c.app).code;

await codesWin.getByRole('tab', {name: /^Коды/}).click();
await codesWin.locator('.signaly-kinds-item', {hasText: fcode}).first().click();
await win.waitForTimeout(400);
if (await codesWin.getByRole('tab', {name: 'На телефоне'}).count()) await codesWin.getByRole('tab', {name: 'На телефоне'}).click();
const acts = codesWin.locator('.signaly-phone-actions').first();

await acts.getByLabel('Добавить действие телефона', {exact: true}).selectOption({label: 'Короткий сигнал'});
await win.waitForTimeout(300);
const beepQuiet = acts.locator('fieldset').last().getByLabel('Шёпот (ползунок «Тихий»)', {exact: true});

check('код телефона: новый «Короткий сигнал» — не шёпот', !(await beepQuiet.isChecked()));
await beepQuiet.check();
await codesWin.getByRole('button', {name: 'Сохранить'}).click();
await win.waitForTimeout(2500);
check('сохранено: у кода — сигнал «шёпот»', (phoneOf(fcode)?.actions || []).some(a => a.type === 'beep' && a.quiet === true && !a.loud), JSON.stringify(phoneOf(fcode)?.actions).slice(0, 400));
await win.keyboard.press('Escape');
await win.waitForTimeout(500);
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}

// 4. «Опубликовать пакет»: «шёпот», образец текста, радио телефона — только mp3, «добавьте mp3».
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	console.log('проверка: ' + (await appWin().locator('.signaly-app-publish').innerText()).slice(0, 600));
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const message = await appWin().locator('.signaly-app-message').innerText();
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const zip = unzipSync(fs.readFileSync(path.join(game, built)));
const pack = JSON.parse(strFromU8(zip['game.json']));
const r = pack.radio || {};

check('в пакете: textSample и его файл, свой звук и сигнал — шёпот', pack.textSample === 'win.mp3' && !!zip['media/win.mp3'] && pack.soundSet.at(-1).quiet === true &&
	pack.codes.some(c => c.code === fcode && (c.actions || []).some(a => a.type === 'beep' && a.quiet === true)), JSON.stringify({t: pack.textSample, s: pack.soundSet}).slice(0, 500));
check('радио телефона: вид «Эфир» уровня 1 без шума (только flac), передачи с mp3 — без условий, помеха вида',
	JSON.stringify((r.views || []).map(v => [v.name, v.level, v.noise])) === '[["Эфир",1,""]]' &&
	JSON.stringify((r.tx || []).map(t => [t.id, t.file, !!t.only])) === '[["Т06 Эфир/Перехват","audio/t06/tx.mp3",false],["Т06 Эфир/Сигнал","audio/t06/sig.mp3",true]]' &&
	JSON.stringify((r.jams || []).map(j => j.id)) === '["jam:Эфир/Треск"]' && !JSON.stringify(r).includes('$t06'),
	JSON.stringify(r).slice(0, 900));
check('файлы радио — mp3 в пакете, flac нет', !!zip['media/audio/t06/tx.mp3'] && !!zip['media/audio/t06/sig.mp3'] && !!zip['media/audio/t06/j1.mp3'] &&
	!Object.keys(zip).some(k => k.endsWith('.flac')), Object.keys(zip).filter(k => k.includes('t06')).join(', '));
check('сообщение сборки: «добавьте mp3» — у «Морзе» и белого шума', /Морзе[^\n]*добавьте mp3/.test(message) && /белый шум вида «Эфир»[^\n]*добавьте mp3/.test(message) &&
	!/Перехват[^\n]*добавьте mp3/.test(message), message.slice(0, 1200));
await win.screenshot({path: shot('publish')});

// 5. «Проверка» истории: то же предупреждение у пассажа «Музыка».
await appWin().getByRole('button', {name: 'Закрыть'}).first().click().catch(() => {});
await win.keyboard.press('Escape');
await win.waitForTimeout(500);
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}
await tool('Проверить историю');
await win.waitForFunction(() => !/Проверяю…/.test(document.querySelector('.signaly-check-window')?.textContent || 'Проверяю…'), null, {timeout: 20000});
const checkWin = win.locator('.signaly-check-window').first();

check('«Проверка»: «добавьте mp3» у «Музыки»', /Морзе[^\n]*добавьте mp3/.test(await checkWin.innerText()), (await checkWin.innerText()).slice(0, 1500));

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
