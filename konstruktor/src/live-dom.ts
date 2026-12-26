// Конструктор СИГНАЛЫ: правка текста прямо на экране — разметка истории ↔ то, что видно.

const wrap: Record<string, string> = {B: "''", STRONG: "''", I: '//', EM: '//', U: '__', S: '==', DEL: '=='};

/** Нарисованный текст → разметка SugarCube. undefined — есть то, что руками на экране не правят. */
export function domToMarkup(root: Node): string | undefined {
	let out = '';

	for (const node of Array.from(root.childNodes)) {
		if (node.nodeType === Node.TEXT_NODE) {
			out += node.textContent;
		} else if (node.nodeType === Node.ELEMENT_NODE) {
			const el = node as HTMLElement;

			if (el.tagName === 'BR') {
				out += '\n';
				continue;
			}

			const inner = domToMarkup(el);

			if (inner === undefined) {
				return undefined;
			}
			if (wrap[el.tagName]) {
				out += inner ? wrap[el.tagName] + inner + wrap[el.tagName] : '';
			} else if ((el.tagName === 'DIV' || el.tagName === 'P') && !el.className) {
				// Браузер делит абзацы на <div>.
				out += (out && !out.endsWith('\n') ? '\n' : '') + inner;
			} else {
				return undefined;
			}
		}
	}
	return out;
}

/** Адрес детали под точкой или элементом. */
export const kkOf = (el: Element | null | undefined) => el?.closest?.('[data-kk]')?.getAttribute('data-kk') ?? undefined;

/** Прямоугольник детали в точках экрана 1920×1080 (метка сама места не занимает). */
export function rectOf(doc: Document, path: string) {
	const box = {bottom: -Infinity, left: Infinity, right: -Infinity, top: Infinity};

	doc.querySelectorAll(`[data-kk="${path}"]`).forEach(el => {
		const own = el.getBoundingClientRect();
		const range = doc.createRange();

		range.selectNodeContents(el);
		[own, range.getBoundingClientRect(), ...Array.from(el.children).map(c => c.getBoundingClientRect())].forEach(r => {
			if (r.width > 0 && r.height > 0) {
				box.bottom = Math.max(box.bottom, r.bottom);
				box.left = Math.min(box.left, r.left);
				box.right = Math.max(box.right, r.right);
				box.top = Math.min(box.top, r.top);
			}
		});
	});
	return box.right > box.left ? {height: box.bottom - box.top, width: box.right - box.left, x: box.left, y: box.top} : undefined;
}
