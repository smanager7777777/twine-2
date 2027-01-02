// Проверка программы (Electron), экспресс С3-4 (app/05, П-181; движок 70): «Сцены» → «Свет» — главы, моменты, системы, прогресс;
// действие телефона «Свет (лента)» и действие экрана «Телефонам: свет»; свет в «Карте занятости».
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t34.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t34-'));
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

// код с действием «Свет (лента)» из пакета — должен дойти до истории и обратно
const files = unzipSync(fs.readFileSync(packPath));
const source = JSON.parse(strFromU8(files['game.json']));
const withCode = path.join(home, 't34.sgpack');

source.codes.push({...source.codes[0], id: 't34a', code: 'Т34А', label: 'Вспышка', actions: [{type: 'light', op: 'flash', key: 'spark', seconds: 4}]});
source.shared = [...(source.shared || []), {name: 'pump34', label: 'Насос тридцать четыре', value: 1}];
source.cascade = {...(source.cascade || {}), rows: [{id: 'r34', name: 'НАСОС34', code: 'К34', event: ''}]};
files['game.json'] = strToU8(JSON.stringify(source));
fs.writeFileSync(withCode, zipSync(files));
const packTasks = (source.tasks || []).length;

fs.mkdirSync(game, {recursive: true});
const twee = path.join(home, '27_03_2025.twee');

fs.writeFileSync(twee, fs.readFileSync(process.env.TWEE, 'utf8').replace(/\s*$/, '\n') + `
:: Т34 Свет {"position":"100,1500","size":"100,100"}
<<link "Дальше">><</link>>
`);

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

const passageIn = (file, name) => {
	const tag = new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>`).exec(file);

	return tag ? file.slice(tag.index + tag[0].length, file.indexOf('</tw-passagedata>', tag.index)) : '';
};
const closeDialogs = async () => {
	await win.keyboard.press('Escape');
	await win.waitForTimeout(300);
	while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
		await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
		await win.waitForTimeout(300);
	}
};

const taskLines = () => [...passageText('Приложение').matchAll(/<<app-task>>(.*?)<<\/app-task>>/g)].map(m => JSON.parse(m[1]));


// 1. Пакет — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles(withCode);
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен, заданий столько же', taskLines().length === packTasks, String(taskLines().length));
await closeDialogs();



// 2. «Сцены» → «Свет».
const tab = name => appWin().getByRole('tab', {name, exact: true}).click();
const light = () => general().light ?? {};

await tool('Приложение');
await tab('Сцены');
await tab('Свет');
check('по умолчанию — всё включено, системы — из каскада', (await field('Центр сообщает программе «Свет», что происходит').isChecked()) && (await field('Пауза после конца дня').inputValue()) === 'evening' && (await appWin().getByText('центр берёт строки каскада').count()) === 1);
await appWin().getByRole('button', {name: 'Взять системы каскада (1)'}).click();
await field('Состояние системы — переменная').selectOption('pump34');
await appWin().getByRole('button', {name: '+ Момент света'}).click();
await field('Название момента').fill('Искра');
await field('Ключ момента').fill('spark');
await appWin().getByRole('group', {name: 'Горит, пока (все условия)'}).getByRole('button', {name: '+ Условие света'}).click();
await field('Переменная условия').selectOption('pump34');
await appWin().getByRole('group', {name: 'Горит, пока (все условия)'}).getByLabel('Значение', {exact: true}).fill('1');
await field('Что показывать прогрессом').selectOption('systems');
await appWin().getByLabel(/^Ключ света: /).first().fill('first34');
await win.screenshot({path: shot('light')});
// С3-5: вопросы ассистенту — там же, внизу
check('ассистент: сначала выключен', !(await field('Игроки могут спрашивать').isChecked()) && (await appWin().getByLabel('Как подписан ассистент', {exact: true}).count()) === 0);
await field('Игроки могут спрашивать').check();
await field('Как подписан ассистент').fill('ГОЛОС34');
await appWin().getByRole('group', {name: 'Молчит, пока на ленте'}).getByText('Искра', {exact: true}).click();
await field('Не говорить разом с терминалом').uncheck();
await field('Музыка терминала, пока он говорит, %').fill('15');
await field('Игроки могут спрашивать').scrollIntoViewIfNeeded();
await win.screenshot({path: shot('assist')});
await save();
check('ассистент — в истории', general().assist?.on === true && general().assist.name === 'ГОЛОС34' && JSON.stringify(general().assist.hush) === '["spark"]', JSON.stringify(general().assist));
check('С3-7: по очереди с терминалом и тише музыка — в истории', general().assist.turn === false && general().assist.duck === 15, JSON.stringify(general().assist));
check('свет — в истории', light().systems?.[0]?.key === 'sys1' && light().systems[0].v === 'pump34' && light().systems[0].row === 'НАСОС34' && light().moments?.[0]?.key === 'spark' && light().moments[0].when?.[0]?.var === 'pump34' && light().moments[0].when[0].value === '1' && light().total?.by === 'systems', JSON.stringify(light()));
check('ключ главы', /"light":"first34"/.test(passageText('Приложение')));
check('действие кода пакета не потеряно', /"type":"light","op":"flash","key":"spark","seconds":4/.test(passageText('Коды')) || /&quot;light&quot;/.test(storyFile()), passageText('Коды').slice(-900));
await closeDialogs();

// 3. Действие экрана.
const unfocus = () => win.evaluate(() => document.activeElement.blur());
const editorText = () => win.evaluate(() => document.querySelector('.CodeMirror').CodeMirror.getValue());

await win.locator('.passage-card').filter({has: win.locator('h2', {hasText: /^Т34 Свет$/})}).dblclick();
await win.waitForTimeout(1000);
await win.evaluate(() => {
	const cm = document.querySelector('.CodeMirror').CodeMirror;

	cm.setValue('<<link "Дальше">><<sg-net light "spark" flash 5>><</link>>');
});
await win.waitForTimeout(500);
const cmClick = async index => {
	const at = await win.evaluate(i => {
		const cm = document.querySelector('.passage-edit-contents .CodeMirror').CodeMirror;
		const pos = cm.getDoc().posFromIndex(i);

		cm.scrollIntoView(pos, 60);
		const c = cm.charCoords(pos, 'window');

		return {x: c.left + 2, y: (c.top + c.bottom) / 2};
	}, index);

	await win.mouse.click(at.x, at.y);
	await win.waitForTimeout(400);
};
await cmClick(4);
await win.waitForTimeout(1000);

const panel = () => win.locator('.signaly-block-panel');
const edit = async (label, act) => {
	await unfocus();
	await act(panel().getByLabel(label, {exact: true}));
	await win.waitForTimeout(1500);
};

check('форма: команда разобрана', (await panel().getByLabel('Что сделать со светом', {exact: true}).count()) === 1 && (await panel().getByLabel('Момент света', {exact: true}).inputValue()) === 'spark', (await panel().innerText().catch(() => 'нет панели')).slice(0, 600));
await win.screenshot({path: shot('action')});
await edit('Что сделать со светом', x => x.selectOption('scene'));
check('показать именно этот', /<<sg-net light "?spark"? scene>>/.test(await editorText()), await editorText());
await edit('Момент света', x => x.selectOption('first34'));
await edit('Что сделать со светом', x => x.selectOption('auto'));
check('вернуть ходу игры', /<<sg-net light auto>>/.test(await editorText()), await editorText());
await closeDialogs();

// 4. «Карта занятости»: свет по ходу главы.
await tool('Карта занятости');
const busy = win.locator('.signaly-busy-window');
await busy.waitFor({timeout: 10000});
await win.waitForTimeout(3000);
if (!(await busy.getByText(/^(Свет|Light): /).count())) await busy.getByRole('button', {name: /Прогнать/}).first().click().catch(() => {});
await win.waitForTimeout(3000);
check('карта занятости: какой свет когда', (await busy.getByText(/^(Свет|Light): 0:00 /).count()) === 1, (await busy.innerText()).slice(0, 900));
await win.screenshot({path: shot('busy')});
await closeDialogs();

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `${results.filter(Boolean).length}/${results.length} проверок пройдено`);
process.exit(results.every(Boolean) ? 0 : 1);
