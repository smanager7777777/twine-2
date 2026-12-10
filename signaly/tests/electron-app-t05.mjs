// Проверка программы (Electron), Терминал-05: формы Twine для полей К3-в приложения (П40; ответы Т61): «Общее» —
// «Общие правила игры», «Голос проверки звука» (числа 1…9), у своего звука «Громко, из динамика» (по умолчанию — у
// «мини-игра: провал»), старые коды настроек — предупреждение и «Убрать» (06, 791); «Меню» — «Очистить»,
// «Инвертировать», «Сдвинуть», «Скопировать иконку» (Т60-5 б); «Сотрудники» — «Личные правила», функция «Голосовой
// ввод»; «Короткий сигнал» — «Громко, из динамика» (в перегреве шпионажа — сразу отмечено); «Опубликовать пакет». Пакет — test-net-pack.sgpack последнего релиза
// signaly-app (node signaly/tools/app-pack.mjs; ответ Ф-13 б).
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t04.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t05-'));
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
const psy = source.accounts.find(a => (a.modules || []).includes('dictate') && a.rulesText);
const other = source.accounts.find(a => !(a.modules || []).includes('dictate'));
// Старый пакет Терминал-04: «общий код до главы 2» и свой код у первого персонажа.
const oldPack = (() => {
	const files = unzipSync(fs.readFileSync(packPath));
	const g = JSON.parse(strFromU8(files['game.json']));

	g.settingsCodeTo = 2;
	g.accounts[0].settingsCode = '1111';
	files['game.json'] = strToU8(JSON.stringify(g));
	return Buffer.from(zipSync(files));
})();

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
await win.locator('input[type=file]').setInputFiles(process.env.TWEE);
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

// 1. Старый пакет (свои коды настроек, «до главы 2») — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles({name: 'СЕТЬ-ТЕСТ.sgpack', mimeType: 'application/zip', buffer: oldPack});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен: общие правила и голосовой ввод — в истории', general().rulesText === source.rulesText && (people().find(p => p.name === psy.name)?.modules || []).includes('dictate'),
	JSON.stringify(general().rulesText));

// 2. «Общее»: старые коды, правила, голос проверки звука, «громко» у своего звука.
await appWin().getByRole('tab', {name: 'Общее'}).click();
await win.waitForTimeout(400);
const notice = () => appWin().locator('.signaly-app-old-codes');

check('старые коды: «общий код до главы 2», свои коды у №…, кнопка «Убрать»', (await notice().count()) === 1 && (await notice().innerText()).includes('до главы 2') &&
	(await notice().innerText()).includes('свои коды у №'), await notice().innerText().catch(e => e.message));
await notice().getByRole('button', {name: 'Убрать'}).click();
await win.waitForTimeout(300);
check('после «Убрать» — предупреждения нет', (await notice().count()) === 0);
check('«Общие правила игры» — текст пакета', (await field('Общие правила игры').inputValue()) === source.rulesText);
await field('Общие правила игры').fill('Т05 правило один\nТ05 правило два');
const checkBox = appWin().locator('.signaly-app-sound-check');

check('«Голос проверки звука»: 9 чисел, записей нет', (await checkBox.getByLabel(/^Число \d$/).count()) === 9 && (await checkBox.innerText()).includes('Записей нет'),
	(await checkBox.innerText()).slice(0, 300));
await checkBox.getByLabel('Число 1', {exact: true}).selectOption('win.mp3');
await checkBox.getByLabel('Число 3', {exact: true}).selectOption('radio.mp3');
await win.waitForTimeout(200);
check('две записи — «меньше трёх — приложение их не возьмёт»', (await checkBox.innerText()).includes('Записей меньше трёх'), (await checkBox.innerText()).slice(-200));
await checkBox.getByLabel('Число 5', {exact: true}).selectOption('ev.mp3');
await win.waitForTimeout(200);
check('три записи — «звучат только записанные числа: 1, 3, 5»', (await checkBox.innerText()).includes('Звучат только записанные числа: 1, 3, 5.'), (await checkBox.innerText()).slice(-200));
await appWin().getByRole('button', {name: '+ Свой звук'}).click();
await win.waitForTimeout(300);
const loudOf = row => row.getByLabel('Громко, из динамика', {exact: true});

check('новый свой звук («уведомление») — не громко', !(await loudOf(sounds().last()).isChecked()));
await sounds().last().getByLabel('Событие', {exact: true}).selectOption({label: 'мини-игра: провал'});
await win.waitForTimeout(200);
check('«мини-игра: провал» — громко по умолчанию', await loudOf(sounds().last()).isChecked());
await loudOf(sounds().first()).check();
await win.screenshot({path: shot('general')});

// 3. «Меню»: инструменты конструктора.
await appWin().getByRole('tab', {name: 'Меню', exact: true}).click();
await win.waitForTimeout(400);
const pressed = async k => (await icon(k).locator('.signaly-app-icon-grid button').evaluateAll(bs => bs.map(b => (b.getAttribute('aria-pressed') === 'true' ? '1' : '0')).join('')));
const spy0 = await pressed('spy');

check('«Меню»: SSTV нет; у иконки — «Очистить», «Инвертировать», 4 сдвига, «Скопировать иконку»', (await icon('sstv').count()) === 0 &&
	(await icon('spy').getByRole('button', {name: 'Очистить'}).count()) === 1 && (await icon('spy').getByRole('button', {name: /^Сдвинуть/}).count()) === 4 &&
	(await icon('spy').getByLabel('Скопировать иконку', {exact: true}).count()) === 1);
await icon('spy').getByRole('button', {name: 'Инвертировать'}).click();
await win.waitForTimeout(200);
check('«Инвертировать» — пиксели наоборот, «своя»', (await pressed('spy')) === spy0.replace(/[01]/g, x => (x === '1' ? '0' : '1')) && (await icon('spy').locator('legend').innerText()).includes('своя'));
const data0 = await pressed('data');

await icon('data').getByRole('button', {name: 'Сдвинуть вправо'}).click();
await win.waitForTimeout(150);
const dataR = await pressed('data');

await icon('data').getByRole('button', {name: 'Сдвинуть влево'}).click();
await win.waitForTimeout(150);
check('«Сдвинуть вправо», потом влево — как было, не «своя»', dataR !== data0 && (await pressed('data')) === data0 && !(await icon('data').locator('legend').innerText()).includes('своя'));
await icon('kod').getByRole('button', {name: 'Очистить'}).click();
await icon('hack').getByLabel('Скопировать иконку', {exact: true}).selectOption({label: 'ПЕРЕХВАТ'});
await win.waitForTimeout(200);
check('«Очистить» — пусто; «Скопировать» ВЗЛОМ ← ПЕРЕХВАТ', !(await pressed('kod')).includes('1') && (await pressed('hack')) === (await pressed('spy')));
await win.screenshot({path: shot('menu')});

// 4. «Сеть и события» → «Шпионаж»: «Короткий сигнал» в перегреве — сразу громко.
await appWin().getByRole('tab', {name: 'Сеть и события'}).click();
await appWin().getByRole('tab', {name: 'Шпионаж'}).click();
await win.waitForTimeout(400);
const heat = appWin().locator('.signaly-field', {hasText: 'Действия при перегреве'}).last();

await heat.getByLabel('Добавить действие телефона', {exact: true}).selectOption({label: 'Короткий сигнал'});
await win.waitForTimeout(300);
check('перегрев: новый «Короткий сигнал» — «Громко, из динамика» отмечено', await heat.getByLabel('Громко, из динамика', {exact: true}).last().isChecked());
await save();

const g = general();

check('сохранено: правила, голос 1, 3 и 5, громкие звуки, иконки; «до главы N» нет',
	g.rulesText === 'Т05 правило один\nТ05 правило два' && JSON.stringify(g.soundCheck) === '["win.mp3","","radio.mp3","","ev.mp3"]' && !('settingsCodeTo' in g) &&
	g.soundSet[0].loud === true && g.soundSet.at(-1).ev === 'lose' && !('loud' in g.soundSet.at(-1)) && g.spy.heatActions.at(-1).type === 'beep' && g.spy.heatActions.at(-1).loud === true &&
	JSON.stringify(Object.keys(g.menuIcons || {}).sort()) === '["hack","kod","spy"]',
	JSON.stringify({r: g.rulesText, c: g.soundCheck, s: g.soundSet, h: g.spy?.heatActions, i: Object.keys(g.menuIcons || {})}).slice(0, 900));

// 5. «Коды» → «Сотрудники»: «Личные правила», «Голосовой ввод»; код телефона — «Короткий сигнал» громко.
await win.keyboard.press('Escape');
await win.waitForTimeout(500);
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}
await tool('Коды');
const codesWin = win.locator('.signaly-sounds-window');

await codesWin.getByRole('tab', {name: /Сотрудники/}).click();
await codesWin.locator('.signaly-kinds-item', {hasText: psy.name}).first().click();
await win.waitForTimeout(300);
check('персонаж с правилами: «Личные правила» — текст пакета, «Голосовой ввод» отмечен; своего кода настроек нет',
	(await field('Личные правила', codesWin).inputValue()) === psy.rulesText && (await codesWin.getByRole('checkbox', {name: 'Голосовой ввод', exact: true}).isChecked()) &&
	(await field('Свой код настроек', codesWin).count()) === 0);
await field('Личные правила', codesWin).fill('Т05 личное');
await codesWin.locator('.signaly-kinds-item', {hasText: other.name}).first().click();
await win.waitForTimeout(300);
await codesWin.getByRole('checkbox', {name: 'Голосовой ввод', exact: true}).check();
await codesWin.getByLabel('С какой главы «Голосовой ввод»', {exact: true}).selectOption('2').catch(() => {});
await win.screenshot({path: shot('person')});

const fcode = source.codes.find(c => c.code && !c.app).code;

await codesWin.getByRole('tab', {name: /^Коды/}).click();
await codesWin.locator('.signaly-kinds-item', {hasText: fcode}).first().click();
await win.waitForTimeout(400);
if (await codesWin.getByRole('tab', {name: 'На телефоне'}).count()) await codesWin.getByRole('tab', {name: 'На телефоне'}).click();
const acts = codesWin.locator('.signaly-phone-actions').first();

await acts.getByLabel('Добавить действие телефона', {exact: true}).selectOption({label: 'Короткий сигнал'});
await win.waitForTimeout(300);
const beepLoud = acts.locator('fieldset').last().getByLabel('Громко, из динамика', {exact: true});

check('код телефона: новый «Короткий сигнал» — не громко', !(await beepLoud.isChecked()));
await beepLoud.check();
await codesWin.getByRole('button', {name: 'Сохранить'}).click();
await win.waitForTimeout(2500);

const ps = people();

check('сохранено: личные правила, «Голосовой ввод» у второго, своего кода настроек нет ни у кого',
	ps.find(p => p.name === psy.name)?.rulesText === 'Т05 личное' && (ps.find(p => p.name === other.name)?.modules || []).includes('dictate') && ps.every(p => !p.settingsCode),
	JSON.stringify(ps.map(p => [p.num, p.name, p.modules, p.settingsCode, p.rulesText])).slice(0, 900));
check('сохранено: у кода — сигнал «громко»', (phoneOf(fcode)?.actions || []).some(a => a.type === 'beep' && a.loud === true), JSON.stringify(phoneOf(fcode)?.actions).slice(0, 400));
await win.keyboard.press('Escape');
await win.waitForTimeout(500);
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}

// 6. «Опубликовать пакет»: те же поля; повторная загрузка — «совпадает».
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	console.log('проверка: ' + (await appWin().locator('.signaly-app-publish').innerText()).slice(0, 600));
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const zip = unzipSync(fs.readFileSync(path.join(game, built)));
const pack = JSON.parse(strFromU8(zip['game.json']));

check('в пакете: общие и личные правила, голос проверки звука и его файлы, «Голосовой ввод», громкие сигналы; старых кодов нет',
	pack.rulesText === g.rulesText && pack.accounts.find(a => a.name === psy.name)?.rulesText === 'Т05 личное' && JSON.stringify(pack.soundCheck) === JSON.stringify(g.soundCheck) &&
	!!zip['media/win.mp3'] && !!zip['media/radio.mp3'] && !!zip['media/ev.mp3'] && (pack.accounts.find(a => a.name === other.name)?.modules || []).includes('dictate') &&
	pack.codes.some(c => c.code === fcode && (c.actions || []).some(a => a.type === 'beep' && a.loud === true)) && pack.spy.heatActions.at(-1).loud === true &&
	!pack.settingsCodeTo && pack.accounts.every(a => !a.settingsCode),
	JSON.stringify({r: pack.rulesText, c: pack.soundCheck, z: Object.keys(zip), to: pack.settingsCodeTo}).slice(0, 700));
await appWin().locator('input[type=file]').setInputFiles({name: built, mimeType: 'application/zip', buffer: fs.readFileSync(path.join(game, built))});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
check('повторная загрузка собранного: «совпадает»', (await appWin().innerText()).includes('Пакет совпадает'), (await appWin().innerText()).slice(0, 800));
await appWin().getByRole('button', {name: 'Отмена'}).click();

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
