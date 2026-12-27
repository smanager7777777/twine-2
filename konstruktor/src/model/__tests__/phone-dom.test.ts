// Поле текста телефона (Конструктор-08): разметка приложения туда и обратно буква в букву, правки — только тем, что телефон поймёт.
import {domToPhone, phoneToDom} from '../../phone-dom';

const box = (value: string, plates = false) => {
	const el = document.createElement('div');

	el.appendChild(phoneToDom(document, value, plates ? line => document.createTextNode(`[${line.slice(2, 9)}]`) : undefined));
	return el;
};
const html = (inner: string) => {
	const el = document.createElement('div');

	el.innerHTML = inner;
	return el;
};

describe('текст телефона', () => {
	it.each([
		'',
		'Одна строка',
		'# Отчёт\n\nПервый абзац\nвторая строка\n\n## Итог\n---\n**жирно** и _курсив_, ~~нет~~',
		'_**и так, и так**_',
		'**_телефон это курсивом не покажет_**',
		'Непарные ** знаки, snake_case_name и ~~ тильды',
		'**жирное с пробелом **и дальше\n  отступ и  два пробела\n',
		'Сравнение: 2 < 3 && "да"\n\n\n\nпосле пустых',
		'#не заголовок\n### и это нет\n-----\n--'
	])('туда и обратно без потерь: %j', value => {
		expect(domToPhone(box(value))).toBe(value);
	});

	it('показывает так, как телефон', () => {
		const el = box('# Отчёт **важный**\nстрока\n---');

		expect(el.children[0].className).toBe('kk-h1');
		expect(el.children[0].innerHTML).toBe('Отчёт <b>важный</b>');
		expect(el.children[2].className).toBe('kk-rule');
		expect(box('**_x_**').textContent).toBe('_x_');
		// Пустая строка видна строкой, а не пропадает.
		expect(box('раз\n\nдва').children[1].innerHTML).toBe('<br>');
	});

	it('картинки и звук файла — плашками, команд не видно', () => {
		const value = 'До\n<<app-img "media/app/a.png" "Схема">>\nПосле\n<<app-audio "media/app/a.mp3" "Запись">>';
		const el = box(value, true);

		expect(el.querySelectorAll('.kk-plate')).toHaveLength(2);
		expect(el.textContent).not.toContain('<<');
		expect(domToPhone(el, true)).toBe(value);
	});

	it('набранная руками строка, похожая на вставку, остаётся текстом', () => {
		expect(domToPhone(html('<div>&lt;&lt;app-img "x"&gt;&gt;</div>'), true)).toBe('\\<<app-img "x">>');
		expect(box('\\<<app-img "x">>', true).textContent).toBe('<<app-img "x">>');
		expect(domToPhone(box('\\<<app-img "x">>', true), true)).toBe('\\<<app-img "x">>');
	});

	it('правки браузера — в разметку приложения', () => {
		expect(domToPhone(html('первая<div>вторая</div><div><br></div><div>третья<br></div>'))).toBe('первая\nвторая\n\nтретья');
		expect(domToPhone(html('<div><b>раз</b><b>два</b> три</div>'))).toBe('**раздва** три');
		expect(domToPhone(html('<div><b><i>оба</i></b></div>'))).toBe('_**оба**_');
		expect(domToPhone(html('<div>по<i>лови</i>на <i>слово</i>.</div>'))).toBe('половина _слово_.');
		expect(domToPhone(html('<div class="kk-h2" data-mark="## ">Итог</div><div class="kk-h1"><br></div>'))).toBe('## Итог\n');
		expect(domToPhone(html('<div><b>одна<br>две</b></div>'))).toBe('**одна**\n**две**');
		expect(domToPhone(html('<span style="color:red">цвет</span> <u>черта</u>'))).toBe('цвет черта');
	});
});
