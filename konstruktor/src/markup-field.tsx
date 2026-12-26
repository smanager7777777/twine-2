// Конструктор СИГНАЛЫ: поле «текст и детали». Слова — обычным текстом, жирное — жирным; значения, действия и картинки —
// плашками: щелчок по плашке открывает её настройки под полем. Команд <<…>> в поле нет: набранное руками — всегда текст.

import * as React from 'react';
import {MarkupFieldProps} from '../../src/dialogs/passage-edit/signaly-markup-context';
import {Story, useStoriesContext} from '../../src/store/stories';
import {catalog} from './catalog-items';
import {useDict} from './dict';
import {Chip, chipPaths, domToMarkup, markupToDom, smallClass} from './live-dom';
import {replacePart} from './model/edit';
import {actionPhrase, partHint, partName, plainText} from './model/names';
import {Part, partAt, parseParts, rawOf} from './model/parts';
import {Properties, useFormLists} from './properties';

/** Детали, которые есть смысл ставить внутрь текста. */
const inside = ['value', 'do', 'variants', 'image'];

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const Tools: React.FC<{label: string; onMark: (command: string) => void}> = ({children, label, onMark}) => (
	<div className="kk-marks">
		<span className="signaly-field-label">{label}</span>
		{(
			[
				['bold', 'Жирный', <b key="b">Ж</b>],
				['italic', 'Курсив', <i key="i">К</i>],
				['underline', 'Подчёркнутый', <u key="u">Ч</u>],
				['strikeThrough', 'Зачёркнутый', <s key="s">З</s>],
				['small', 'Мельче', <small key="m">мельче</small>]
			] as Array<[string, string, React.ReactNode]>
		).map(([command, name, face]) => (
			// Щелчок по кнопке не должен снять выделение в поле.
			<button aria-label={name} key={command} onClick={() => onMark(command)} onMouseDown={e => e.preventDefault()} type="button">
				{face}
			</button>
		))}
		{children}
	</div>
);

/** Само поле: слова, оформление, плашки. onSet — как записать новый текст. */
export const RichText: React.FC<{
	hint?: React.ReactNode;
	inserts?: Array<{label: string; make: () => string}>;
	label: string;
	name: (chip: Chip) => string;
	onChange: (value: string) => void;
	onChip?: (path: string) => void;
	open?: string;
	plain?: boolean;
	value: string;
}> = ({hint, inserts = [], label, name, onChange, onChip, open, plain, value}) => {
	const box = React.useRef<HTMLDivElement>(null);
	const written = React.useRef<string>();
	const caret = React.useRef<Range>();
	const simple = React.useMemo(() => markupToDom(document, value, () => '·') === undefined, [value]);

	// Поле рисуется заново, только когда текст поменяли не в нём: иначе прыгал бы курсор.
	React.useLayoutEffect(() => {
		if (!box.current || written.current === value) {
			return;
		}

		const dom = markupToDom(document, value, name);

		if (dom) {
			box.current.replaceChildren(dom);
			written.current = value;
			caret.current = undefined;
		}
	});
	React.useEffect(() => {
		box.current?.querySelectorAll<HTMLElement>('.kk-chip').forEach(el => el.classList.toggle('kk-on', el.dataset.path === open));
	}, [open, value]);

	const emit = () => {
		const next = box.current ? domToMarkup(box.current) : undefined;

		if (next === undefined) {
			// Вставилось то, чего поле не умеет, — вернуть, как было.
			written.current = undefined;
			box.current?.replaceChildren(markupToDom(document, value, name) ?? '');
			return;
		}

		const clean = plain ? next.replace(/\s*\n\s*/g, ' ') : next;
		// Плашки остаются на месте, меняются только их адреса; слились две соседние — поле рисуется заново.
		const chips = [...box.current!.querySelectorAll<HTMLElement>('.kk-chip')];
		const paths = chipPaths(clean);

		if (paths.length === chips.length && clean === next) {
			chips.forEach((el, i) => (el.dataset.path = paths[i]));
			written.current = clean;
		} else {
			written.current = undefined;
		}
		if (clean !== value) {
			onChange(clean);
		}
	};
	const remember = () => {
		const s = document.getSelection();

		if (s?.rangeCount && box.current?.contains(s.anchorNode)) {
			caret.current = s.getRangeAt(0).cloneRange();
		}
	};
	const format = (command: string) => {
		const el = box.current;

		if (!el) {
			return;
		}
		if (!el.contains(document.getSelection()?.anchorNode ?? null)) {
			el.focus();
		}
		if (command !== 'small') {
			document.execCommand('styleWithCSS', false, 'false');
			document.execCommand(command);
			emit();
			return;
		}

		const s = document.getSelection();
		const range = s?.rangeCount ? s.getRangeAt(0) : undefined;
		const node = range?.commonAncestorContainer;
		const now = (node?.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element | undefined))?.closest(`.${smallClass}`);

		if (now && el.contains(now)) {
			now.replaceWith(...Array.from(now.childNodes));
			emit();
		} else if (range && !range.collapsed && !range.cloneContents().querySelector(`.${smallClass}, .kk-chip`)) {
			const span = document.createElement('span');

			span.className = smallClass;
			span.appendChild(range.extractContents());
			range.insertNode(span);
			emit();
		}
	};
	const insert = (raw: string) => {
		const el = box.current!;
		const dom = markupToDom(document, raw, name) ?? document.createTextNode('');
		const range = caret.current && el.contains(caret.current.startContainer) ? caret.current : undefined;

		if (range) {
			range.collapse(false);
			range.insertNode(dom);
		} else {
			el.appendChild(dom);
		}
		// Адрес новой плашки — после записи: она одна такая же, последняя по порядку вставки.
		const before = new Set(parseParts(value).map(p => rawOf(value, p)));

		emit();
		requestAnimationFrame(() => {
			const chips = [...el.querySelectorAll<HTMLElement>('.kk-chip')];
			const chip = chips.find(c => c.dataset.raw === raw && !before.has(raw)) ?? chips.filter(c => c.dataset.raw === raw).pop();

			chip?.dataset.path !== undefined && onChip?.(chip.dataset.path);
		});
	};

	if (simple) {
		// Список или таблица SugarCube: оформление знаками, но и здесь — ни одной команды.
		return (
			<div className="signaly-field">
				<label className="signaly-field-label">
					{label}
					<textarea className="signaly-text kk-area" onChange={e => onChange(e.target.value)} rows={Math.min(16, 3 + value.split('\n').length)} value={value} />
				</label>
			</div>
		);
	}
	return (
		<div className="signaly-field">
			<Tools label={label} onMark={format}>
				{inserts.length > 0 && (
					<select
						aria-label={`Вставить: ${label}`}
						className="kk-insert"
						onChange={e => {
							const item = inserts[Number(e.target.value)];

							item && insert(item.make());
						}}
						value=""
					>
						<option value="">+ вставить</option>
						{inserts.map((x, i) => (
							<option key={x.label} value={i}>
								{x.label}
							</option>
						))}
					</select>
				)}
			</Tools>
			<div
				aria-label={label}
				aria-multiline={!plain}
				className="signaly-text kk-area kk-rich"
				contentEditable
				onBlur={remember}
				onClick={e => {
					const chip = (e.target as HTMLElement).closest<HTMLElement>('.kk-chip');

					chip?.dataset.path !== undefined && onChip?.(chip.dataset.path);
				}}
				onInput={emit}
				onKeyDown={e => {
					if (e.key === 'Enter') {
						e.preventDefault();
						if (!plain) {
							document.execCommand('insertLineBreak');
						}
					}
				}}
				onKeyUp={remember}
				onMouseUp={remember}
				onPaste={e => {
					e.preventDefault();
					document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'));
				}}
				ref={box}
				role="textbox"
				spellCheck={false}
				suppressContentEditableWarning
			/>
			{hint && <div className="signaly-field-hint">{hint}</div>}
		</div>
	);
};

/** Плашка: что это за деталь и что в ней. */
export function useChipName(inserts: Array<{label: string; raw: string}> = []) {
	const dict = useDict();

	return React.useCallback(
		(chip: Chip) => {
			const known = inserts.find(x => x.raw === chip.raw);

			if (known) {
				return known.label;
			}

			const {part, raw} = chip;
			const own = parseParts(raw)[0];

			if (part.type === 'do') {
				return cut((own?.actions ?? part.actions ?? []).map(a => actionPhrase(a, dict).what).join(', ') || 'действие', 60);
			}

			const hint = part.type === 'box' ? plainText(raw).trim() : own ? partHint(raw, own, dict) : '';

			return cut(`${partName(part)}${hint ? `: ${hint.replace(/\s+/g, ' ')}` : ''}`, 60);
		},
		[dict, inserts]
	);
}

const nothing: Array<{label: string; raw: string}> = [];

export const MarkupField: React.FC<MarkupFieldProps> = ({hint, inserts = nothing, label, onChange, plain, value}) => {
	const [open, setOpen] = React.useState<string>();
	const name = useChipName(inserts);
	const parts = React.useMemo(() => parseParts(value), [value]);
	const real = parts.filter(p => p.type !== 'gap');
	const story = useStoriesContext().stories[0] as Story | undefined;
	const picked = open === undefined ? undefined : partAt(parts, open);
	const own = picked && inserts.some(x => x.raw === rawOf(value, picked));

	// Весь текст в одной рамке («По центру, крупно»): слова правятся сразу, сама рамка — ниже, свёрнутой.
	if (real.length === 1 && real[0].type === 'box' && real[0].cls !== 't-small') {
		const slot = real[0].slots![0];

		return (
			<div className="kk-framed">
				<MarkupField hint={hint} inserts={inserts} label={label} onChange={next => onChange(value.slice(0, slot.from) + next + value.slice(slot.to))} value={value.slice(slot.from, slot.to)} />
				{story && <Inside framed onChange={onChange} path={String(parts.indexOf(real[0]))} story={story} value={value} />}
			</div>
		);
	}
	return (
		<div className="kk-markup">
			<RichText
				hint={hint}
				inserts={[
					...inserts.map(x => ({label: x.label, make: () => x.raw})),
					...(plain ? [] : catalog.filter(c => inside.includes(c.id)).map(c => ({label: c.id === 'do' ? 'Действие' : c.name, make: c.make})))
				]}
				label={label}
				name={name}
				onChange={onChange}
				onChip={path => setOpen(old => (old === path ? undefined : path))}
				open={open}
				plain={plain}
				value={value}
			/>
			{picked && picked.type !== 'text' && picked.type !== 'gap' && open !== undefined && (
				<fieldset className="kk-branch kk-on">
					<legend>{own ? name({part: picked, path: open, raw: rawOf(value, picked)}) : partName(picked)}</legend>
					{own ? null : story && <Inside onChange={onChange} onSelect={setOpen} path={open} story={story} value={value} />}
					<div className="kk-row">
						<button className="kk-link" onClick={() => { setOpen(undefined); onChange(replacePart(value, open, '').text); }} type="button">
							убрать из текста
						</button>
						<button className="kk-link" onClick={() => setOpen(undefined)} type="button">
							готово
						</button>
					</div>
				</fieldset>
			)}
		</div>
	);
};

/** Настройки детали внутри поля — те же, что у детали на экране; «экран» здесь — текст поля. */
const Inside: React.FC<{framed?: boolean; onChange: (value: string) => void; onSelect?: (path: string) => void; path: string; story: Story; value: string}> = ({framed, onChange, onSelect = () => {}, path, story, value}) => {
	const lists = useFormLists(story);
	const [shown, setShown] = React.useState<Record<string, string>>({});
	const [seen, setSeen] = React.useState(false);
	const parts: Part[] = React.useMemo(() => parseParts(value), [value]);
	const passage = React.useMemo(() => ({...story.passages[0], id: 'kk-inside', name: '', tags: [], text: value}), [story.passages, value]);
	const form = () => (
		<Properties
			bare={framed}
			lists={lists}
			onCreateScreens={() => {}}
			onEdit={edited => onChange(edited.text)}
			onSelect={onSelect}
			onShowBranch={(p, key) => setShown(old => ({...old, [p]: key}))}
			parts={parts}
			passage={passage}
			path={path}
			shown={shown}
			story={story}
		/>
	);

	return framed ? (
		<details className="kk-frame-look" onToggle={e => setSeen((e.target as HTMLDetailsElement).open)}>
			<summary>Рамка: {partName(partAt(parts, path)!).toLowerCase()}</summary>
			{seen && form()}
		</details>
	) : (
		form()
	);
};
