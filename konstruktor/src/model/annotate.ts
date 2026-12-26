// Конструктор СИГНАЛЫ: текст экрана для живого показа — с метками деталей.
// Метка data-kk="адрес" связывает то, что видно, со списком деталей: щелчок по экрану находит деталь.
// Действия (звук, переход, событие телефонам) при правке не выполняются; у «показывать по условию»
// видна одна ветка — выбранная.

import {Part, parseParts, rawOf} from './parts';

export interface Annotated {
	text: string;
	/** Какая ветка показана у каждого условия: адрес → ключ. */
	shown: Record<string, string>;
}

/** Ветка, которую показать, если автор не выбрал: «иначе», а если его нет — первая. */
export function defaultBranch(part: Part) {
	return part.slots!.find(s => s.expr === undefined)?.key ?? part.slots![0].key;
}

/** Разметка, которой нужно начало строки: метку перед ней ставить нельзя. */
const lineMarkup = /^(?:!{1,6}|[*#>]+|-{4,}|\|)/m;

export function annotate(text: string, choice: Record<string, string> = {}): Annotated {
	const shown: Record<string, string> = {};
	const write = (parts: Part[], base: string): string =>
		parts
			.map((part, i) => {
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
						// Тревога закрывает весь экран: при правке — рамкой на своём месте.
						return part.block === 'alarm' ? mark(`<div class="kk-alarm">${write(part.slots?.[0]?.parts ?? [], `${path}._`)}</div>`) : mark(raw);
					default:
						return mark(raw);
				}
			})
			.join('');

	return {text: write(parseParts(text), ''), shown};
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
