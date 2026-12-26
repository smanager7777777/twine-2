// Конструктор-01 (движок 65): «Замок по порядку» и действия «перейти», «QR-код», «заменить текст», «музыка экрана».
import {readFileSync} from 'fs';
import {join} from 'path';
import {addRow, setStep, tidySteps} from '../../../dialogs/passage-edit/signaly-order-form';
import {newAction, parseAction, writeAction} from '../signaly-actions';
import {signalyEngineBlock, signalyEngineVersion} from '../signaly-engine';
import {blockTypes, findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';

const lock = `<<sg-order ok "Дальше." bad "Сначала." form button columns 2>>
<<sg-order-row "Третья" 3>>
<<sg-order-row "Первая" 1>>
<<sg-order-row "Лишняя" 0>>
<<sg-order-done>><<set $a to 1>><<goto "Б">>
<<sg-order-slip>><<sg-sound "media/audio/x.wav" volume 50>>
<</sg-order>>`;

describe('«Замок по порядку»', () => {
	it('читается и пишется буква в букву', () => {
		const [block] = findBlocks(`до ${lock} после`);

		expect(block).toMatchObject({hack: {fail: '', miss: '<<sg-sound "media/audio/x.wav" volume 50>>', win: '<<set $a to 1>><<goto "Б">>'}, type: 'order', values: {bad: 'Сначала.', columns: 2, form: 'button', ok: 'Дальше.'}});
		expect(block.options!.map(o => [o.values.label, o.values.step])).toEqual([['Третья', 3], ['Первая', 1], ['Лишняя', 0]]);
		expect(writeBlock(block)).toBe(lock);
		expect(blockTypes).toContain('order');
		expect(findBlocks(writeBlock(newBlock('order')))[0].options).toHaveLength(3);
	});

	it('порядок: номера без пропусков, занятый номер меняется местами', () => {
		const rows = (...steps: number[]) => steps.map((step, i) => ({extra: [], values: {label: String(i), step}}));
		const steps = (list: ReturnType<typeof rows>) => list.map(r => r.values.step);

		expect(steps(tidySteps(rows(5, 2, 0)) as never)).toEqual([2, 1, 0]);
		expect(steps(setStep(rows(3, 1, 2), 0, 1) as never)).toEqual([1, 3, 2]);
		expect(steps(setStep(rows(3, 1, 2), 1, 0) as never)).toEqual([2, 0, 1]);
		expect(steps(setStep(rows(2, 1, 0), 2, 1) as never)).toEqual([2, 3, 1]);
		expect(steps(addRow(rows(2, 1, 0), 'x') as never)).toEqual([2, 1, 0, 3]);
	});

	it('команда — в движке один раз', () => {
		expect(signalyEngineVersion).toBe(66);
		expect(signalyEngineBlock().split("Macro.add('sg-order'").length).toBe(2);
	});
});

describe('действия', () => {
	it.each([
		['<<goto "Экран и ещё">>', {passage: 'Экран и ещё', type: 'goto'}],
		['<<run setup.signaly.qrShow("1234", "Подпись", 30)>>', {code: '1234', seconds: 30, title: 'Подпись', type: 'qr'}],
		['<<replace "#t1">>Готово.<</replace>>', {place: 't1', text: 'Готово.', type: 'replace'}],
		['<<sg-screen-music now fade fade 3>>', {music: {fade: 3, now: 'fade', play: ''}, type: 'screenmusic'}]
	])('%s', (text, expected) => {
		const action = parseAction(text);

		expect(action).toMatchObject(expected);
		expect(writeAction(action)).toBe(text);
		expect(writeAction({...action, raw: undefined})).toBe(text);
	});

	it('чего форма не умеет — остаётся кодом', () => {
		['<<goto $next>>', '<<run setup.signaly.qrShow(_m.code, "x", 30)>>', '<<replace "#a">>x<<replace "#b">>y<</replace>><</replace>>', '<<replace ".cls">>x<</replace>>', '<<sg-screen-music now stop лишнее>>'].forEach(t =>
			expect(parseAction(t).type).toBe('code')
		);
	});

	it('новое действие читается обратно', () => {
		(['goto', 'qr', 'replace', 'screenmusic'] as const).forEach(type => expect(parseAction(writeAction(newAction(type))).type).toBe(type === 'replace' ? 'code' : type));
	});

	it('подписи — в обоих языках', () => {
		['ru', 'en-US'].forEach(lang => {
			const s = JSON.parse(readFileSync(join(__dirname, `../../../../public/locales/${lang}.json`), 'utf8')).signaly;

			['goto', 'qr', 'replace', 'screenmusic'].forEach(k => expect([k, typeof s.actions.types[k]]).toEqual([k, 'string']));
			expect(Object.keys(s.blocks.order).sort()).toEqual(Object.keys(JSON.parse(readFileSync(join(__dirname, '../../../../public/locales/ru.json'), 'utf8')).signaly.blocks.order).sort());
		});
	});
});
