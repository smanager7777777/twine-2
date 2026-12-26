// Поле «текст и детали» (Конструктор-05): слова и плашки туда и обратно; мышь: подвинуть и растянуть.
import {domToMarkup, markupToDom, safeText} from '../../live-dom';
import {dragKind, movedBlock, resizedBlock, resizeKind} from '../edit';
import {codeBits, parseParts, writeBoxHead} from '../parts';

const dom = (value: string) => {
	const box = document.createElement('div');
	const inside = markupToDom(document, value, chip => `[${chip.part.type}]`);

	if (!inside) {
		return undefined;
	}
	box.appendChild(inside);
	return box;
};

describe('поле: разметка ↔ слова', () => {
	it.each([
		["''Жирное'' и //курсив//, __черта__, ==нет==", 'Жирное и курсив, черта, нет'],
		['Строка\n\nвторая', 'Строка\n\nвторая'],
		['<<sg-net event "go">>Принято.', '[do]Принято.'],
		['Осталось \'\'<span class="sg-value"><<= $x>></span>\'\' из 3', 'Осталось [value] из 3'],
		['Крупно, <span class="t-small">мелко</span>.', 'Крупно, мелко.'],
		['Код ввёл <<= _who>>.', 'Код ввёл [value].']
	])('%s', (value, seen) => {
		const box = dom(value)!;

		expect(box.textContent).toBe(seen);
		expect(domToMarkup(box)).toBe(value);
	});

	it('набранные руками знаки команд остаются текстом', () => {
		const box = document.createElement('div');

		box.textContent = "<<goto \"Дом\">> [[Дом]] ''нет'' $x http://a\n* пункт";

		const written = domToMarkup(box)!;

		expect(parseParts(written).map(p => p.type)).toEqual(['text']);
		expect(written).not.toMatch(/<<|\[\[|''|\/\/|\$x|\n\*/);
		// Открыли поле снова — те же слова.
		expect(dom(written)!.textContent).toBe(box.textContent);
		expect(safeText('Цена 5 $, 1 < 2, «—» 50 %')).toBe('Цена 5 $, 1 < 2, «—» 50 %');
	});

	it('чего поле записать точно не может — остаётся обычным полем', () => {
		['* список\n* ещё', "''не закрыто", '|а|б|'].forEach(value => expect(dom(value)).toBeUndefined());
	});
});

describe('рамка окна действия: одинарные кавычки и отступ', () => {
	const raw = "<div class='t-mid' style='padding:1em'>Слова</div>";

	it('разобрана и пишется так же', () => {
		const [part] = parseParts(raw);

		expect(part).toMatchObject({around: 1, cls: 't-mid', quote: "'", type: 'box'});
		expect(`${writeBoxHead(part)}Слова</div>`).toBe(raw);
		expect(parseParts('<div class="a" id=\'b\'>x</div>')[0].type).toBe('code');
	});
});

it('код внутри полей тоже в счёте', () => {
	expect(codeBits('<<timed 2s>>Раз<<next 3s>><<goto "Дом">><</timed>>')).toEqual([]);
	expect(codeBits('<<timed 2s>>Раз<<next 3s>><<for _i to 0; _i lt 2; _i++>>x<</for>><</timed>>')).toHaveLength(1);
	expect(codeBits('<<link "А">><<sg-open "Окно">><<print 1>><</sg-open>><</link>>')).toHaveLength(1);
});

describe('мышью на экране', () => {
	const free = '<<sg-image "a.jpg" width 400 place screen corner br x 10 y 20>>';

	it('что как ходит', () => {
		expect([free, '<<sg-place corner "tl" x 1 y 2>>Кнопка<</sg-place>>', '<<sg-image "a.jpg" place center>>', '<<sg-pulse>>', '<<sg-names>>А<</sg-names>>', 'Текст'].map(dragKind)).toEqual(['free', 'free', 'flow', 'flow', '', '']);
		expect(resizeKind(free)).toEqual({grow: 1, left: true});
		expect(resizeKind('<<sg-video "a.mp4" width 960 place center>>')).toEqual({grow: 2, left: false});
		expect(resizeKind('<<sg-place>>Кнопка<</sg-place>>')).toBeUndefined();
	});

	it('подвинули: x и y — от своего угла', () => {
		expect(movedBlock(free, 30, -5)).toBe('<<sg-image "a.jpg" width 400 place screen corner br x -20 y 25>>');
		expect(movedBlock('<<sg-place corner "tl" x 1 y 2>>Кнопка<</sg-place>>', 9, 8)).toContain('x 10 y 10');
	});

	it('растянули: высота — в той же пропорции', () => {
		expect(resizedBlock('<<sg-image "a.jpg" width 400>>', 400, 523.4)).toBe('<<sg-image "a.jpg" width 523>>');
		expect(resizedBlock('<<sg-camera width 960 height 720 place center>>', 960, 480)).toBe('<<sg-camera width 480 height 360 place center>>');
		expect(resizedBlock('<<sg-image "a.jpg">>', 300, 4000)).toBe('<<sg-image "a.jpg" width 1920>>');
	});
});
