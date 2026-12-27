// Конструктор СИГНАЛЫ (КН-08): поле текста телефона — слова так, как их увидит игрок: жирный жирным, заголовок
// заголовком. Знаков ** и # в поле нет: их ставят кнопки. У файла здесь же картинки и звук — плашками.

import * as React from 'react';
import {domToPhone, lineAt, phoneToDom, PlateMaker, ruleLine, setHead} from './phone-dom';

export interface PhoneFieldProps {
	/** Кнопки «Заголовок», «Подзаголовок», «Черта» — у файлов. */
	full?: boolean;
	hint?: string;
	label: string;
	onChange: (value: string) => void;
	/** Строка, в которой курсор (с нуля), — туда встаёт картинка или звук. */
	onLine?: (line: number) => void;
	/** Щелчок по плашке: какая она по счёту. */
	onPlate?: (n: number) => void;
	plates?: PlateMaker;
	/** Рядом с кнопками: «+ вставить». */
	tools?: React.ReactNode;
	value: string;
}

export const PhoneField: React.FC<PhoneFieldProps> = ({full, hint, label, onChange, onLine, onPlate, plates, tools, value}) => {
	const box = React.useRef<HTMLDivElement>(null);
	const written = React.useRef<string>();
	const maker = React.useRef(plates);

	// Поле рисуется заново, только когда текст или вид плашек поменяли не в нём: иначе прыгал бы курсор.
	React.useLayoutEffect(() => {
		if (box.current && (written.current !== value || maker.current !== plates)) {
			box.current.replaceChildren(phoneToDom(document, value, plates));
			written.current = value;
			maker.current = plates;
		}
	});

	const emit = () => {
		const el = box.current!;

		if (!el.childNodes.length) {
			el.replaceChildren(phoneToDom(document, ''));
		}

		const next = domToPhone(el, !!plates);

		written.current = next;
		if (next !== value) {
			onChange(next);
		}
	};
	const inside = () => {
		const s = document.getSelection();

		return s?.rangeCount && box.current?.contains(s.anchorNode) ? s : undefined;
	};
	const place = () => {
		const s = inside();
		const line = s && lineAt(s.focusNode, box.current!);

		if (line) {
			onLine?.([...box.current!.children].indexOf(line));
		}
	};
	const focus = () => {
		if (!inside()) {
			box.current!.focus();
		}
	};
	const mark = (command: string) => {
		focus();
		document.execCommand('styleWithCSS', false, 'false');
		document.execCommand(command);
		emit();
	};
	/** Строки, которых касается выделение; голый текст без строки — сначала в строку. */
	const lines = (): HTMLElement[] => {
		focus();

		const el = box.current!;
		const s = document.getSelection();

		if (!s?.rangeCount) {
			return [];
		}

		const range = s.getRangeAt(0);
		const from = lineAt(range.startContainer, el);
		const to = lineAt(range.endContainer, el);
		const all = [...el.children] as HTMLElement[];

		return from && to ? all.slice(all.indexOf(from), all.indexOf(to) + 1).filter(x => x.dataset.raw === undefined) : [];
	};
	const head = (level: 1 | 2) => {
		const chosen = lines();
		const now = chosen.length > 0 && chosen.every(x => x.classList.contains(`kk-h${level}`));

		chosen.forEach(x => setHead(x, now ? 0 : level));
		emit();
	};
	const line = () => {
		const at = lines().pop();
		const made = ruleLine(document);

		if (at) {
			at.after(made);
		} else {
			box.current!.appendChild(made);
		}
		if (!made.nextSibling) {
			made.after(...phoneToDom(document, '').childNodes);
		}
		emit();
	};
	const keepSelection = {onMouseDown: (e: React.MouseEvent) => e.preventDefault(), type: 'button' as const};

	return (
		<div className="signaly-field">
			<div className="kk-marks">
				<span className="signaly-field-label">{label}</span>
				<button {...keepSelection} aria-label="Жирный" onClick={() => mark('bold')} title="Жирный (Ctrl+B)">
					<b>Ж</b>
				</button>
				<button {...keepSelection} aria-label="Курсив" onClick={() => mark('italic')} title="Курсив: целыми словами">
					<i>К</i>
				</button>
				<button {...keepSelection} aria-label="Зачёркнутый" onClick={() => mark('strikeThrough')} title="Зачёркнутый">
					<s>З</s>
				</button>
				{full && (
					<>
						<button {...keepSelection} onClick={() => head(1)} title="Строка — заголовок; ещё раз — обычная">
							Заголовок
						</button>
						<button {...keepSelection} onClick={() => head(2)} title="Строка — подзаголовок; ещё раз — обычная">
							Подзаголовок
						</button>
						<button {...keepSelection} onClick={line} title="Черта через весь экран — после этой строки">
							Черта
						</button>
					</>
				)}
				{tools}
			</div>
			<div
				aria-label={label}
				aria-multiline
				className="signaly-text kk-phone-text"
				contentEditable
				onBlur={place}
				onClick={e => {
					const plate = (e.target as HTMLElement).closest<HTMLElement>('.kk-plate');

					if (plate) {
						onPlate?.([...box.current!.querySelectorAll('.kk-plate')].indexOf(plate));
					}
				}}
				onInput={e => {
					// Enter в конце заголовка — дальше обычный текст.
					if ((e.nativeEvent as InputEvent).inputType === 'insertParagraph') {
						const now = lineAt(inside()?.focusNode, box.current!);

						if (now && !now.textContent?.trim() && now.dataset.raw === undefined) {
							setHead(now, 0);
						}
					}
					emit();
				}}
				onKeyDown={e => {
					// Подчёркнутого на телефоне нет.
					if ((e.ctrlKey || e.metaKey) && e.nativeEvent.code === 'KeyU') {
						e.preventDefault();
					}
				}}
				onKeyUp={place}
				onMouseUp={place}
				onPaste={e => {
					e.preventDefault();
					document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\r/g, ''));
				}}
				ref={box}
				role="textbox"
				spellCheck
				suppressContentEditableWarning
			/>
			{hint && <div className="signaly-field-hint">{hint}</div>}
		</div>
	);
};

/** То же поле в формах Twine: задание, ответ кода, отсек, находка. */
export const PhoneRich: React.FC<{hint?: string; label: string; onChange: (value: string) => void; value: string}> = props => <PhoneField {...props} />;
