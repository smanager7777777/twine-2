// Конструктор СИГНАЛЫ: текст экрана для живого показа — с метками деталей.
// Метка data-kk="адрес" связывает то, что видно, со списком деталей: щелчок по экрану находит деталь.
// Действия (звук, переход, событие телефонам) при правке не выполняются; у «показывать по условию»
// видна одна ветка — выбранная.

import {blockOf, Part, parseParts, rawOf, walk} from './parts';

export interface Annotated {
	text: string;
	/** Какая ветка показана у каждого условия: адрес → ключ. */
	shown: Record<string, string>;
	/** Блоки, которые движок рисует внутри соседа (системы — правая половина «Файлов борта»): где их искать. */
	inside: Array<{owner: string; path: string; selector: string}>;
}

/** Эти блоки встают в соседний «Файлы борта» — метка между ними ломает связь. */
const joins: Partial<Record<string, string>> = {heaps: '', systems: '.sg-bridge-part:nth-child(2)'};

/** Ветка, которую показать, если автор не выбрал: «иначе», а если его нет — первая. */
export function defaultBranch(part: Part) {
	return part.slots!.find(s => s.expr === undefined)?.key ?? part.slots![0].key;
}

/** Разметка, которой нужно начало строки: метку перед ней ставить нельзя. */
const lineMarkup = /^(?:!{1,6}|[*#>]+|-{4,}|\|)/m;

export function annotate(text: string, choice: Record<string, string> = {}): Annotated {
	const shown: Record<string, string> = {};
	const inside: Annotated['inside'] = [];
	/** Последняя деталь-сосед «Файлов борта» после детали i, если она есть. */
	const lastJoined = (parts: Part[], i: number) => {
		let last = i;

		for (let k = i + 1; k < parts.length && (parts[k].type === 'gap' || (parts[k].type === 'block' && parts[k].block! in joins)); k++) {
			if (parts[k].type !== 'gap') {
				last = k;
			}
		}
		return last;
	};
	/** Строки «Списка сообщений», заданные в другом варианте этого же экрана: сам вариант при правке не показан. */
	const messageRows = () => {
		const rows: string[] = [];

		walk(parseParts(text), part => {
			if (part.type === 'block' && part.block === 'messages' && blockOf(text, part)?.options?.length) {
				const raw = rawOf(text, part);

				rows.push(raw.slice(raw.indexOf('<<sg-message '), raw.lastIndexOf('<</')));
			}
		});
		return rows.join('');
	};
	const write = (parts: Part[], base: string): string => {
		let skipTo = -1;

		return parts
			.map((part, i) => {
				if (i <= skipTo) {
					return '';
				}

				const path = base ? `${base}.${i}` : String(i);
				const raw = rawOf(text, part);
				const mark = (inner: string, more = '') => `<span class="kk${more}" data-kk="${path}">${inner}</span>`;

				switch (part.type) {
					case 'gap':
						return raw;
					case 'note':
					case 'event':
						return '';
					case 'do':
						// Переменные экрана нужны, чтобы он нарисовался; остальное при правке молчит.
						return (part.actions ?? [])
							.map(a => a.raw ?? '')
							.filter(r => /^<<set[\s>]/.test(r))
							.join('');
					case 'variants': {
						const key = part.slots!.some(s => s.key === choice[path]) ? choice[path] : defaultBranch(part);
						const slot = part.slots!.find(s => s.key === key)!;

						shown[path] = key;
						return `<span class="kk kk-if" data-kk="${path}">${write(slot.parts, `${path}.${key}`)}</span>`;
					}
					case 'box': {
						const slot = part.slots![0];
						const head = text.slice(part.from, slot.from);

						return head.replace(/>$/, ` data-kk="${path}">`) + write(slot.parts, `${path}._`) + text.slice(slot.to, part.to);
					}
					case 'text':
						return lineMarkup.test(raw) ? raw : mark(raw, ' kk-in');
					case 'link':
					case 'value':
						return mark(raw, ' kk-in');
					case 'block':
						if (part.block === 'bridge') {
							skipTo = lastJoined(parts, i);
							for (let k = i + 1; k <= skipTo; k++) {
								if (parts[k].type !== 'gap' && joins[parts[k].block!]) {
									inside.push({owner: path, path: base ? `${base}.${k}` : String(k), selector: joins[parts[k].block!]!});
								}
							}
							return mark(text.slice(part.from, parts[skipTo].to));
						}
						if (part.block === 'messages' && !raw.includes('<<sg-message ')) {
							return mark(raw.replace(/<<\/sg-messages>>$/, end => messageRows() + end));
						}
						// Тревога закрывает весь экран: при правке — рамкой на своём месте.
						return part.block === 'alarm' ? mark(`<div class="kk-alarm">${write(part.slots?.[0]?.parts ?? [], `${path}._`)}</div>`) : mark(raw);
					default:
						return mark(raw);
				}
			})
			.join('');
	};
	const written = write(parseParts(text), '');

	return {inside, shown, text: written};
}

/** Какие ветки надо показать, чтобы деталь с этим адресом была видна. */
export function choiceFor(path: string): Record<string, string> {
	const steps = path.split('.');
	const out: Record<string, string> = {};

	for (let i = 1; i < steps.length; i += 2) {
		if (/^(if\d+|else)$/.test(steps[i])) {
			out[steps.slice(0, i).join('.')] = steps[i];
		}
	}
	return out;
}
