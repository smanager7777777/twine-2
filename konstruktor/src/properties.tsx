// Конструктор СИГНАЛЫ: правый столбец — настройки выбранной детали. Блоки, кнопки, значения и эффекты правят
// те же формы, что в «Twine СИГНАЛЫ 2» (SignalyBlockPanel); рамки, условия, текст и события — свои.

import * as React from 'react';
import {ActionContext, ActionList} from '../../src/dialogs/passage-edit/signaly-action-list';
import {AreaField, SignalyBlockPanel, useLists} from '../../src/dialogs/passage-edit/signaly-block-panel';
import {CondEditorContext, CondListsContext, useCondLists} from '../../src/dialogs/passage-edit/signaly-logic-form';
import {CheckField, ChoiceField, RangeField, TextField} from '../../src/dialogs/signaly-appearance/signaly-appearance-fields';
import {Passage, Story} from '../../src/store/stories';
import {Action, writeAction, writeActions} from '../../src/util/signaly/signaly-actions';
import {findEvent, findEventDo, setEventDo, setEventHead} from '../../src/util/signaly/signaly-events';
import {toggleMark} from '../../src/util/signaly/signaly-format';
import {readKinds} from '../../src/util/signaly/signaly-kinds';
import {findAudioInit} from '../../src/util/signaly/signaly-sounds';
import {KnownVariable, knownVariables} from '../../src/util/signaly/signaly-variables';
import {CondEditor, InEventContext} from './cond-editor';
import {useDict} from './dict';
import {addBranch, Edited, removeBranch, replacePart, setBranchExpr} from './model/edit';
import {actionPhrase, boxNames, boxTitle, condPhrase, partName, plainText} from './model/names';
import {parseCond} from './model/cond';
import {linkOf, Part, partAt, rawOf, writeBoxHead} from './model/parts';

/* ----- Списки для форм: один раз на изменение остальной игры, а не на каждую букву ----- */

export interface FormLists {
	actions: Omit<ActionContext, 'current'>;
	boxes: Array<{label: string; value: string}>;
	conds: React.ContextType<typeof CondListsContext>;
	variables: KnownVariable[];
}

export function useFormLists(story: Story): FormLists {
	const {media, passages} = useLists(story);
	const conds = useCondLists(story);
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	const audio = React.useMemo(() => findAudioInit(story.passages.find(p => p.name === 'StoryInit')?.text ?? '').init, [story.passages]);
	const boxes = React.useMemo(() => {
		const inStyles = new Set([...story.stylesheet.matchAll(/\.((?:t|n\d+a?|center|side)-[a-z][\w-]*)/g)].map(m => m[1]));
		const kinds = readKinds(story.stylesheet)?.kinds ?? [];

		return [
			...Object.entries(boxNames).filter(([cls]) => cls.split(' ').every(c => inStyles.has(c) || c.startsWith('sg-'))).map(([value, label]) => ({label, value})),
			...kinds.filter(k => k.cls).map(k => ({label: `Стиль: ${k.name}`, value: k.cls})),
			...[...inStyles].filter(c => !(c in boxNames)).sort().map(c => ({label: `Вид «${c}»`, value: c}))
		];
	}, [story.stylesheet]);

	return React.useMemo(
		() => ({
			actions: {
				audio,
				audioFiles: media.audio,
				fileChoice: (label, value, files, onChange, none) => (
					<ChoiceField
						hint={files.length ? undefined : 'Файлов нет: выберите папку игры (кнопка вверху).'}
						label={label}
						onChange={onChange}
						options={[...(none !== undefined ? [{label: none, value: ''}] : []), ...[...new Set([value, ...files])].filter(Boolean).map(f => ({label: f, value: f}))]}
						value={value}
					/>
				),
				passages,
				variables
			},
			boxes,
			conds,
			variables
		}),
		[audio, boxes, conds, media.audio, passages, variables]
	);
}

/* ----- Действия: фразами и формой ----- */

export const ActionsForm: React.FC<{
	actions: Action[];
	current: string;
	lists: FormLists;
	onChange: (actions: Action[]) => void;
	/** Когда выполняются — первая колонка фразы. */
	when: string;
}> = ({actions, current, lists, onChange, when}) => {
	const dict = useDict();
	const phrases = actions.map(a => actionPhrase(a, dict));

	return (
		<div className="kk-actions">
			{phrases.length > 0 && (
				<table className="kk-phrases">
					<thead>
						<tr>
							<th>Когда</th>
							<th>Что сделать</th>
							<th>Кому</th>
						</tr>
					</thead>
					<tbody>
						{phrases.map((p, i) => (
							<tr key={i}>
								<td>{i ? '↓ затем' : when}</td>
								<td>{p.what}</td>
								<td>{p.whom}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
			<ActionList {...lists.actions} actions={actions} current={current} nested onChange={onChange} />
		</div>
	);
};

/* ----- Свойства детали ----- */

export interface PropertiesProps {
	lists: FormLists;
	onCreateScreens: (names: string[]) => void;
	onEdit: (edited: Edited) => void;
	onSelect: (path: string) => void;
	onShowBranch: (path: string, key: string) => void;
	parts: Part[];
	passage: Passage;
	path: string;
	/** Какие ветки сейчас видны. */
	shown: Record<string, string>;
	/** История для форм: меняется, только когда меняется что-то кроме этого экрана. */
	story: Story;
}

const inlineOnly = (part: Part) => part.slots![0].parts.every(p => p.type === 'text' || p.type === 'gap');

const TextArea: React.FC<{label: string; onChange: (text: string) => void; value: string}> = ({label, onChange, value}) => {
	const area = React.useRef<HTMLTextAreaElement>(null);
	const mark = (kind: 'bold' | 'italic' | 'underline' | 'strike') => {
		const el = area.current;

		if (!el) {
			return;
		}

		const edit = toggleMark(value, el.selectionStart, el.selectionEnd, kind);

		onChange(value.slice(0, edit.from) + edit.insert + value.slice(edit.to));
		requestAnimationFrame(() => {
			el.focus();
			el.setSelectionRange(edit.selFrom, edit.selTo);
		});
	};
	const small = () => {
		const el = area.current;

		if (el && el.selectionEnd > el.selectionStart) {
			onChange(`${value.slice(0, el.selectionStart)}<span class="t-small">${value.slice(el.selectionStart, el.selectionEnd)}</span>${value.slice(el.selectionEnd)}`);
		}
	};

	return (
		<div className="signaly-field">
			<div className="kk-marks">
				<span className="signaly-field-label">{label}</span>
				<button aria-label="Жирный" onClick={() => mark('bold')} type="button"><b>Ж</b></button>
				<button aria-label="Курсив" onClick={() => mark('italic')} type="button"><i>К</i></button>
				<button aria-label="Подчёркнутый" onClick={() => mark('underline')} type="button"><u>Ч</u></button>
				<button aria-label="Зачёркнутый" onClick={() => mark('strike')} type="button"><s>З</s></button>
				<button aria-label="Мельче" onClick={small} type="button"><small>мельче</small></button>
			</div>
			<textarea aria-label={label} className="signaly-text kk-area" onChange={e => onChange(e.target.value)} ref={area} rows={Math.min(16, 3 + value.split('\n').length + Math.floor(value.length / 48))} value={value} />
			<div className="signaly-field-hint">Выделите слова и нажмите кнопку. Двойной щелчок по тексту на экране — правка прямо там.</div>
		</div>
	);
};

export const Properties: React.FC<PropertiesProps> = props => {
	const {lists, onCreateScreens, onEdit, onSelect, onShowBranch, parts, passage, path, shown, story} = props;
	const dict = useDict();
	const text = passage.text;
	const part = partAt(parts, path);

	if (!part) {
		return null;
	}

	const raw = rawOf(text, part);
	const write = (next: string) => onEdit(replacePart(text, path, next));
	const twine = (target: React.ComponentProps<typeof SignalyBlockPanel>['target']) => (
		<SignalyBlockPanel
			onAccessTag={() => {}}
			onAppBlockTag={() => {}}
			onArticleTag={() => {}}
			onClose={() => {}}
			onCreatePassages={onCreateScreens}
			onEventTag={() => {}}
			onKr2Tag={() => {}}
			onSharedLock={() => {}}
			onText={write}
			passage={passage}
			story={story}
			target={target}
			text={raw}
		/>
	);
	let body: React.ReactNode = null;

	switch (part.type) {
		case 'text':
			body = <TextArea label="Текст" onChange={write} value={raw} />;
			break;
		case 'gap':
			body = (
				<RangeField
					label="Пустых строк"
					max={8}
					min={0}
					onChange={n => write('\n'.repeat(n + 1))}
					unit=""
					value={Math.max(0, (raw.match(/\n/g) ?? []).length - 1)}
				/>
			);
			break;
		case 'box': {
			const slot = part.slots![0];
			const change = (patch: Partial<Part>) => write(`${writeBoxHead({...part, ...patch})}${text.slice(slot.from, slot.to)}</${part.tag}>`);

			body = (
				<>
					<ChoiceField
						label="Вид"
						onChange={cls => change({cls})}
						options={[{label: 'Простая рамка', value: ''}, ...(lists.boxes.some(b => b.value === part.cls) || !part.cls ? [] : [{label: boxTitle(part.cls), value: part.cls}]), ...lists.boxes]}
						value={part.cls ?? ''}
					/>
					{inlineOnly(part) ? (
						<TextArea
							label="Текст"
							onChange={next => onEdit({at: part.from, text: text.slice(0, slot.from) + next + text.slice(slot.to)})}
							value={text.slice(slot.from, slot.to)}
						/>
					) : (
						<div className="signaly-field">
							<span className="signaly-field-label">Внутри</span>
							{slot.parts.map((p, i) =>
								p.type === 'gap' ? null : (
									<button className="kk-inner" key={i} onClick={() => onSelect(`${path}._.${i}`)} type="button">
										{partName(p)} <span>{plainText(rawOf(text, p)).trim().slice(0, 60)}</span>
									</button>
								)
							)}
						</div>
					)}
					{part.tag === 'div' && (
						<>
							<CheckField label="Свой отступ сверху" onChange={on => change({pad: on ? 1 : undefined})} value={part.pad !== undefined} />
							{part.pad !== undefined && <RangeField label="Отступ" max={10} min={0} onChange={pad => change({pad})} step={0.1} unit="строк" value={part.pad} />}
							<RangeField label="Размер текста" max={300} min={50} onChange={n => change({size: n === 100 ? undefined : n / 100})} step={5} unit="%" value={Math.round((part.size ?? 1) * 100)} />
						</>
					)}
					<TextField
						hint="Нужно, если действие «Заменить текст на месте» меняет то, что здесь написано. Латиницей."
						label="Имя места"
						onChange={id => change({id: id.replace(/[^\w-]/g, '') || undefined})}
						value={part.id ?? ''}
					/>
				</>
			);
			break;
		}
		case 'variants': {
			const slots = part.slots!;
			const other = slots.some(s => s.expr === undefined);

			body = (
				<>
					<p className="signaly-field-hint">Терминал проверяет варианты сверху вниз и показывает первый, у которого условие верно.</p>
					{slots.map((slot, i) => {
						const on = (shown[path] ?? '') === slot.key;

						return (
							<fieldset className={`kk-branch${on ? ' kk-on' : ''}`} key={slot.key}>
								<legend>{slot.expr === undefined ? 'Иначе' : `Вариант ${i + 1}`}</legend>
								{slot.expr === undefined ? (
									<p className="kk-phrase">Когда ни одно условие выше не верно</p>
								) : (
									<CondEditor expr={slot.expr} onChange={expr => onEdit({at: part.from, text: setBranchExpr(text, path, slot.key, expr)})} variables={lists.variables} />
								)}
								<div className="kk-row">
									<button className="kk-button" disabled={on} onClick={() => onShowBranch(path, slot.key)} type="button">
										{on ? 'Виден на экране' : 'Показать на экране'}
									</button>
									<button className="kk-link" onClick={() => onEdit({at: part.from, text: removeBranch(text, path, slot.key)})} type="button">
										убрать {slot.expr === undefined ? '«иначе»' : 'вариант'}
									</button>
								</div>
							</fieldset>
						);
					})}
					<div className="kk-row">
						<button className="kk-button" onClick={() => onEdit({at: part.from, text: addBranch(text, path, 'setup.ch() gte 1', 'Новый вариант')})} type="button">
							Добавить вариант
						</button>
						{!other && (
							<button className="kk-button" onClick={() => onEdit({at: part.from, text: addBranch(text, path, undefined, 'Иначе')})} type="button">
								Добавить «иначе»
							</button>
						)}
					</div>
				</>
			);
			break;
		}
		case 'do': {
			const wrapped = raw.startsWith('<<sg-event-do>>');

			body = (
				<ActionsForm
					actions={part.actions ?? []}
					current={passage.name}
					lists={lists}
					onChange={next => write(wrapped ? `<<sg-event-do>>${writeActions(next, false).trim()}<</sg-event-do>>` : next.map(writeAction).join(''))}
					when={wrapped ? 'событие случилось' : 'экран показан'}
				/>
			);
			break;
		}
		case 'event':
			body = <EventHead lists={lists} onText={next => onEdit({at: part.from, text: next})} text={text} />;
			break;
		case 'link': {
			const link = linkOf(text, part);

			body = (
				<>
					{link && link.actions.length + (link.passage ? 1 : 0) > 0 && (
						<table className="kk-phrases">
							<thead>
								<tr>
									<th>Когда</th>
									<th>Что сделать</th>
									<th>Кому</th>
								</tr>
							</thead>
							<tbody>
								{[...link.actions, ...(link.passage ? [{passage: link.passage, type: 'goto'} as Action] : [])].map((a, i) => {
									const p = actionPhrase(a, dict);

									return (
										<tr key={i}>
											<td>{i ? '↓ затем' : `нажали «${plainText(link.label ?? '')}»`}</td>
											<td>{p.what}</td>
											<td>{p.whom}</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					)}
					{twine({index: 0, kind: 'link'})}
				</>
			);
			break;
		}
		case 'block':
			body = twine({index: 0, kind: 'block'});
			break;
		case 'value':
			body = twine({index: 0, kind: 'value'});
			break;
		case 'effect':
			body = twine({index: 0, kind: 'effect'});
			break;
		case 'note': {
			const open = raw.startsWith('/*') ? '/*' : '<!--';
			const close = open === '/*' ? '*/' : '-->';

			body = <AreaField hint="Игроки этого не видят." label="Заметка" onChange={next => write(`${open} ${next.split(close).join('')} ${close}`)} value={raw.slice(open.length, -close.length).trim()} />;
			break;
		}
		default:
			body = (
				<>
					<p className="kk-notice">Для этого места ещё нет детали: пока его можно изменить только кодом. Такие места переводятся на детали по плану, поведение при этом не меняется.</p>
					<textarea aria-label="Код" className="signaly-text kk-area kk-code" onChange={e => write(e.target.value)} rows={12} spellCheck={false} value={raw} />
				</>
			);
	}
	return (
		<CondEditorContext.Provider value={CondEditor}>
			<CondListsContext.Provider value={lists.conds}>
				<div className={`kk-props kk-props-${part.type}`} data-testid="properties">
					{body}
				</div>
			</CondListsContext.Provider>
		</CondEditorContext.Provider>
	);
};

/* ----- Событие: когда → что сделать → куда ----- */

const EventHead: React.FC<{lists: FormLists; onText: (text: string) => void; text: string}> = ({lists, onText, text}) => {
	const head = findEvent(text);

	if (!head) {
		return null;
	}

	const set = (patch: Partial<typeof head>) => onText(setEventHead(text, {...head, ...patch}));

	return (
		<>
			<InEventContext.Provider value={true}>
				<CondEditor expr={head.expr} onChange={expr => set({expr})} variables={lists.variables} />
			</InEventContext.Provider>
			<div className="kk-event-more">
				{/setup\.phoneNew\(/.test(head.expr) ? (
					<p className="signaly-field-hint">Срабатывает на каждый новый приход события, сколько бы раз оно ни приходило.</p>
				) : (
					<CheckField hint="Иначе — один раз за игру." label="Повторять, когда условие станет верным снова" onChange={repeat => set({repeat})} value={head.repeat} />
				)}
				<RangeField label="Подождать после этого" max={600} min={0} onChange={delay => set({delay})} unit="с" value={head.delay} />
				<RangeField hint="Готовы сразу несколько событий — первым идёт то, у которого число больше." label="Важность" max={10} min={0} onChange={priority => set({priority})} unit="" value={head.priority} />
			</div>
		</>
	);
};

/** Середина окна для события: у него нет своего экрана — есть фраза. */
export const EventBoard: React.FC<{lists: FormLists; onText: (text: string) => void; passage: Passage; parts: Part[]}> = ({lists, onText, parts, passage}) => {
	const dict = useDict();
	const text = passage.text;
	const head = findEvent(text);
	const inside = findEventDo(text);
	const done = parts.find(p => p.type === 'do' && inside && p.from === inside.from);
	const last = parts.find(p => p.type === 'do' && p !== done && p.actions!.length === 1 && p.actions![0].type === 'goto');
	const target = last ? (last.actions![0] as Extract<Action, {type: 'goto'}>).passage : '';
	const rest = parts.filter(p => p.type !== 'gap' && p.type !== 'event' && p !== done && p !== last);
	const setTarget = (screen: string) => {
		const line = screen ? writeAction({passage: screen, type: 'goto'}) : '';

		onText(last ? text.slice(0, last.from).replace(/\n$/, line ? '\n' : '') + line + text.slice(last.to) : `${text}\n${line}`);
	};

	if (!head) {
		return <p className="kk-empty">У этого события нет условия. Добавьте деталь или удалите событие.</p>;
	}
	return (
		<CondEditorContext.Provider value={CondEditor}>
			<CondListsContext.Provider value={lists.conds}>
				<div className="kk-event-board" data-testid="event-board">
					<p className="kk-event-phrase">
						Когда <b>{condPhrase(parseCond(head.expr), dict)}</b>
						{(done?.actions ?? []).map((a, i) => {
							const p = actionPhrase(a, dict);

							return (
								<React.Fragment key={i}>
									{' → '}
									<b>{p.what}</b> → {p.whom}
								</React.Fragment>
							);
						})}
						{target && (
							<>
								{' → '}
								<b>открыть экран «{target}»</b>
							</>
						)}
					</p>
					<section>
						<h3>Когда</h3>
						<EventHead lists={lists} onText={onText} text={text} />
					</section>
					<section>
						<h3>Что сделать</h3>
						<ActionsForm actions={done?.actions ?? []} current={passage.name} lists={lists} onChange={next => onText(setEventDo(text, writeActions(next, false).trim()))} when="событие случилось" />
					</section>
					<section>
						<h3>Какой экран открыть</h3>
						<ChoiceField
							label="Экран"
							onChange={setTarget}
							options={[{label: 'Никакой — остаться, где были', value: ''}, ...lists.actions.passages.map(p => ({label: p, value: p}))]}
							value={target}
						/>
						{!head.stay && !target && rest.length === 0 && (
							<CheckField label="Не уходить с экрана: только действия" onChange={stay => onText(setEventHead(text, {...head, stay}))} value={head.stay} />
						)}
					</section>
					{rest.length > 0 && <p className="kk-notice">В этом событии есть и другое: {rest.map(p => partName(p).toLowerCase()).join(', ')}. Оно — в списке деталей слева.</p>}
				</div>
			</CondListsContext.Provider>
		</CondEditorContext.Provider>
	);
};
