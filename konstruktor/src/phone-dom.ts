// Конструктор СИГНАЛЫ (КН-08): текст телефона — разметка приложения (signaly-app, SG.markup) ↔ то, что видит игрок:
// «# » — заголовок, «## » — подзаголовок, «---» — черта, **жирный**, _курсив_, ~~зачёркнутый~~. Строка текста — строка
// поля; нетронутое записывается буква в букву. Картинки и звук файла (строки <<app-…>>) — плашки, командами не видны.

const tags: Record<string, string> = {B: '**', DEL: '~~', S: '~~', STRIKE: '~~', STRONG: '**'};
const plate = /^<<app-(?:img|audio|text)(?:\s[^\n]*)?>>[ \t]*$/;
const rule = /^-{3,}\s*$/;
const head = /^(#{1,2}\s+)(.*)$/;
const like = /^(\\*<<app-(?:img|audio|text))/;

/** Начало и конец курсива, пока не видно соседних букв. */
const on = '\ue200';
const off = '\ue201';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Строка — точно так, как её рисует телефон. */
const inlineHtml = (s: string) =>
	esc(s)
		.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
		.replace(/~~(.+?)~~/g, '<s>$1</s>')
		.replace(/(^|[\s(])_(.+?)_(?=$|[\s.,!?:;)])/g, '$1<i>$2</i>');

export interface PlateMaker {
	/** Как показать картинку или звук; n — какая по счёту строка-вставка. */
	(line: string, n: number): Node;
}

const lineOf = (el: Element | null | undefined, root: Element) => {
	let x = el ?? undefined;

	while (x && x.parentElement !== root) {
		x = x.parentElement ?? undefined;
	}
	return x as HTMLElement | undefined;
};

/** Строка поля, в которой стоит узел. */
export const lineAt = (node: Node | null | undefined, root: Element) => (node ? lineOf(node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement, root) : undefined);

export const setHead = (el: HTMLElement, level: 0 | 1 | 2, mark = '#'.repeat(level) + ' ') => {
	el.className = level ? `kk-h${level}` : '';
	if (level) {
		el.dataset.mark = mark;
	} else {
		el.removeAttribute('class');
		delete el.dataset.mark;
	}
};

export function rawLine(doc: Document, cls: string, raw: string) {
	const el = doc.createElement('div');

	el.className = cls;
	el.contentEditable = 'false';
	el.dataset.raw = raw;
	return el;
}

/** Черта через весь экран. */
export const ruleLine = (doc: Document, raw = '---') => {
	const el = rawLine(doc, 'kk-rule', raw);

	el.appendChild(doc.createElement('hr'));
	return el;
};

/** Текст → строки поля. plates — у файла: чем показать картинки и звук. */
export function phoneToDom(doc: Document, value: string, plates?: PlateMaker): DocumentFragment {
	const out = doc.createDocumentFragment();
	let n = 0;

	value.split('\n').forEach(line => {
		if (plates && plate.test(line)) {
			const el = rawLine(doc, 'kk-plate', line);

			el.appendChild(plates(line, n++));
			out.appendChild(el);
			return;
		}
		if (rule.test(line)) {
			out.appendChild(ruleLine(doc, line));
			return;
		}

		const el = doc.createElement('div');
		const m = head.exec(line);
		const text = m ? m[2] : plates ? line.replace(/^\\(\\*<<app-(?:img|audio|text))/, '$1') : line;

		if (m) {
			setHead(el, m[1].startsWith('##') ? 2 : 1, m[1]);
		}
		el.innerHTML = inlineHtml(text) || '<br>';
		// Лишние или непарные знаки: телефон покажет их как есть — и поле тоже, слово в слово.
		if (text && inlineText(el) !== text) {
			el.textContent = text;
		}
		out.appendChild(el);
	});
	return out;
}

/** Содержимое строки → разметка (внутри может оказаться перевод строки). */
function inlineText(root: Node): string {
	const walk = (node: Node): string => {
		let out = '';
		let last = '';

		node.childNodes.forEach(x => {
			if (x.nodeType === Node.TEXT_NODE) {
				// Служебные знаки курсива в самом тексте — не наши.
				out += (x.textContent ?? '').replace(/[\ue200\ue201]/g, '');
				last = '';
				return;
			}
			if (x.nodeType !== Node.ELEMENT_NODE) {
				return;
			}

			const el = x as HTMLElement;

			if (el.tagName === 'BR') {
				out += '\n';
				last = '';
				return;
			}

			const inner = walk(el);
			const mark = tags[el.tagName];

			if (!inner) {
				return;
			}
			if (mark) {
				// Два жирных куска подряд — один.
				out = last === mark && out.endsWith(mark) ? `${out.slice(0, -mark.length)}${inner}${mark}` : `${out}${wrap(inner, mark)}`;
				last = mark;
			} else {
				out += el.tagName === 'I' || el.tagName === 'EM' ? wrap(inner, on, off) : inner;
				last = '';
			}
		});
		return out;
	};

	return (
		walk(root)
			// Телефон понимает курсив только снаружи жирного: _**так**_.
			.replace(/(\*\*|~~)\ue200([^\ue200\ue201\n]*)\ue201\1/g, `${on}$1$2$1${off}`)
			.replace(/\ue201\ue200/g, '')
			// И только целыми словами: у куска слова курсива на телефоне нет.
			.replace(/(^|[\s(])\ue200([^\ue200\ue201]+)\ue201(?=$|[\s.,!?:;)])/gm, '$1_$2_')
			.replace(/[\ue200\ue201]/g, '')
	);
}

/** Знаки — в каждой строке свои: телефон читает разметку построчно. */
const wrap = (s: string, open: string, close = open) =>
	s
		.split('\n')
		.map(x => (x.trim() ? open + x + close : x))
		.join('\n');

const blocks = new Set(['DIV', 'H1', 'H2', 'H3', 'H4', 'LI', 'OL', 'P', 'UL']);

/** Строки поля → текст. plates — у файла: строку, похожую на вставку, но набранную руками, записать текстом. */
export function domToPhone(root: Element, plates = false): string {
	const lines: string[] = [];
	let loose: Node[] = [];
	const text = (nodes: Node[], mark = '') => {
		const box = root.ownerDocument.createElement('div');

		nodes.forEach(x => box.appendChild(x.cloneNode(true)));
		// Последний <br> браузер ставит сам, чтобы у пустой строки была высота.
		if (box.lastChild?.nodeName === 'BR') {
			box.lastChild.remove();
		}
		inlineText(box)
			.split('\n')
			.forEach(x => lines.push(plates && like.test(x) ? `\\${x}` : mark && x.trim() ? mark + x : x));
	};
	const flush = () => {
		if (loose.length) {
			text(loose);
			loose = [];
		}
	};
	const walk = (parent: Element) => {
		parent.childNodes.forEach(x => {
			const el = x as HTMLElement;

			if (x.nodeType !== Node.ELEMENT_NODE || !blocks.has(el.tagName)) {
				loose.push(x);
				return;
			}
			flush();
			if (el.dataset.raw !== undefined) {
				lines.push(el.dataset.raw);
			} else if ([...el.children].some(c => blocks.has(c.tagName))) {
				walk(el);
				flush();
			} else {
				text([...el.childNodes], el.classList.contains('kk-h1') || el.classList.contains('kk-h2') ? el.dataset.mark ?? '# ' : '');
			}
		});
	};

	walk(root);
	flush();
	return lines.join('\n');
}
