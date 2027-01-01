// «Twine СИГНАЛЫ»: общие поля форм приложения для телефонов (сессия 33, этап Т3):
// персонажи, блоки, главы, списки строк, действия телефона. Списки для выбора — AppRefs
// (signaly-app-model.ts) через AppRefsContext.

import {IconArrowDown, IconArrowUp, IconTrash} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {AppGame} from '../../util/signaly/signaly-app';
import {spyKindKeys} from '../../util/signaly/signaly-app-games';
import {actionTypes, appModules, AppRefs, defaultPalette, defaultVoice} from '../../util/signaly/signaly-app-model';
import {roomRank, roomStatuses} from '../../util/signaly/signaly-app-rooms';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {LightAction} from './signaly-app-light-fields';
import {EventField} from './signaly-event-field';
import {PhoneRichContext, PhoneWordsContext, useVarLabel} from './signaly-phone-words';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const AppRefsContext = React.createContext<AppRefs>({
	chapters: [{n: 1, name: 'Глава 1'}],
	accounts: [],
	blocks: [],
	notices: [],
	alarms: [],
	glitches: [],
	apps: [],
	votes: [],
	palette: defaultPalette,
	voice: defaultVoice,
	games: [],
	tasks: [],
	rooms: [],
	res: [],
	deps: [],
	spy: {},
	shared: []
});

export function usePhoneL() {
	const {t} = useTranslation();

	return (key: string, options?: Record<string, unknown>) => t(`signaly.phone.${key}`, options);
}

let areaCounter = 0;

/** id поля: подпись — через htmlFor (иначе в имя поля попадает набранный текст). */
function useAreaId() {
	const [id] = React.useState(() => `signaly-phone-area-${++areaCounter}`);

	return id;
}

export const accountLabel = (a: {num: string; name: string}) => `№${a.num}${a.name ? ` ${a.name}` : ''}`;

/** Число в текстовом поле: пишется, когда введено целое (или пусто — 0). */
export const NumField: React.FC<{
	hint?: string;
	label: string;
	min?: number;
	max?: number;
	onChange: (value: number) => void;
	value: number | undefined;
}> = ({hint, label, max, min = 0, onChange, value}) => {
	const [text, setText] = React.useState(String(value ?? 0));

	React.useEffect(() => {
		if (Number(text) !== (value ?? 0) && !(text.trim() === '' && !value)) {
			setText(String(value ?? 0));
		}
	}, [value]); // eslint-disable-line

	return (
		<TextField
			hint={hint}
			label={label}
			onChange={input => {
				setText(input);

				const n = input.trim() === '' ? 0 : Number(input.replace(',', '.'));

				if (isFinite(n)) {
					onChange(Math.max(min, max === undefined ? n : Math.min(max, n)));
				}
			}}
			value={text}
		/>
	);
};

/** Галочки по списку: values — выбранные id. */
export const Checks: React.FC<{
	hint?: string;
	label: string;
	items: Array<{id: string; label: string}>;
	empty?: string;
	onChange: (value: string[]) => void;
	value: string[];
}> = ({empty, hint, items, label, onChange, value}) => {
	const {t} = useTranslation();
	const missing = value.filter(v => !items.some(i => i.id === v));
	// Конструктор-08: сотни файлов галочками не найти — отмеченные видны всегда, остальные по слову.
	const [search, setSearch] = React.useState('');
	const long = items.length > 40;
	const q = search.trim().toLowerCase();
	const found = q ? items.filter(i => i.label.toLowerCase().includes(q)) : [];
	const shown = long ? [...items.filter(i => value.includes(i.id)), ...found.filter(i => !value.includes(i.id)).slice(0, 30)] : items;

	return (
		<div className="signaly-field">
			<div className="signaly-field-label">{label}</div>
			{long && (
				<input
					aria-label={t('signaly.phone.checksFind', {label})}
					className="signaly-text"
					onChange={e => setSearch(e.target.value)}
					placeholder={t('signaly.phone.checksFindHint', {n: items.length})}
					type="search"
					value={search}
				/>
			)}
			<div className="signaly-codes-people signaly-phone-checks" role="group" aria-label={label}>
				{items.length === 0 && empty && <div className="signaly-field-hint">{empty}</div>}
				{shown.map(i => (
					<CheckField
						key={i.id}
						label={i.label}
						onChange={on => onChange(on ? [...value, i.id] : value.filter(v => v !== i.id))}
						value={value.includes(i.id)}
					/>
				))}
				{missing.map(v => (
					<CheckField key={v} label={`? ${v}`} onChange={() => onChange(value.filter(x => x !== v))} value />
				))}
			</div>
			{hint && <div className="signaly-field-hint">{hint}</div>}
		</div>
	);
};

/** Персонажи приложения (id аккаунтов); ничего не отмечено — все. */
export const AccountsField: React.FC<{
	hint?: string;
	label: string;
	onChange: (value: string[]) => void;
	value: unknown;
}> = ({hint, label, onChange, value}) => {
	const refs = React.useContext(AppRefsContext);
	const l = usePhoneL();
	const list = Array.isArray(value) ? value.map(String) : [];

	return (
		<Checks
			empty={l('noAccounts')}
			hint={hint ?? (list.length ? undefined : l('allAccounts'))}
			items={refs.accounts.map(a => ({id: a.id, label: accountLabel(a)}))}
			label={label}
			onChange={onChange}
			value={list}
		/>
	);
};

/** Блоки приложения (id). */
export const BlocksField: React.FC<{
	hint?: string;
	label: string;
	onChange: (value: string[]) => void;
	value: unknown;
}> = ({hint, label, onChange, value}) => {
	const refs = React.useContext(AppRefsContext);
	const l = usePhoneL();

	return (
		<Checks
			empty={l('noBlocks')}
			hint={hint}
			items={refs.blocks.map(b => ({id: b.id, label: b.name}))}
			label={label}
			onChange={onChange}
			value={Array.isArray(value) ? value.map(String) : []}
		/>
	);
};

/** Номера глав галочками; ничего не отмечено — во всех. */
export const ChaptersChecks: React.FC<{
	label: string;
	onChange: (value: number[]) => void;
	value: unknown;
}> = ({label, onChange, value}) => {
	const refs = React.useContext(AppRefsContext);
	const list = Array.isArray(value) ? value.map(Number) : [];

	return (
		<Checks
			items={refs.chapters.map(c => ({id: String(c.n), label: `${c.n}. ${c.name}`}))}
			label={label}
			onChange={v => onChange(v.map(Number).sort((a, b) => a - b))}
			value={list.map(String)}
		/>
	);
};

/** Глава списком; zero — подпись для 0 («нет»). */
export const ChapterField: React.FC<{
	hint?: string;
	label: string;
	onChange: (value: number) => void;
	value: unknown;
	zero?: string;
}> = ({hint, label, onChange, value, zero}) => {
	const refs = React.useContext(AppRefsContext);

	return (
		<ChoiceField
			hint={hint}
			label={label}
			onChange={v => onChange(Number(v))}
			options={[
				...(zero ? [{label: zero, value: '0'}] : []),
				...refs.chapters.map(c => ({label: `${c.n}. ${c.name}`, value: String(c.n)}))
			]}
			value={String(Number(value) || (zero ? 0 : 1))}
		/>
	);
};

/** Список строк (ответы по счёту, варианты голосования). */
export const StringsField: React.FC<{
	addLabel: string;
	itemLabel: (i: number) => string;
	label: string;
	onChange: (value: string[]) => void;
	value: unknown;
}> = ({addLabel, itemLabel, label, onChange, value}) => {
	const {t} = useTranslation();
	const list = Array.isArray(value) ? value.map(String) : [];

	return (
		<div className="signaly-field">
			<div className="signaly-field-label">{label}</div>
			{list.map((s, i) => (
				<div className="signaly-phone-string" key={i}>
					<textarea
						aria-label={itemLabel(i)}
						className="signaly-text signaly-area"
						onChange={e => onChange(list.map((x, k) => (k === i ? e.target.value : x)))}
						placeholder={itemLabel(i)}
						rows={2}
						value={s}
					/>
					<IconButton
						icon={<IconTrash />}
						iconOnly
						label={t('signaly.logic.remove')}
						onClick={() => onChange(list.filter((_, k) => k !== i))}
					/>
				</div>
			))}
			<button className="signaly-button" onClick={() => onChange([...list, ''])} type="button">
				{addLabel}
			</button>
		</div>
	);
};

export const AreaInput: React.FC<{
	hint?: string;
	label: string;
	onChange: (value: string) => void;
	/** Телефон показывает этот текст с разметкой (**жирный**, _курсив_): в конструкторе — поле с кнопкой «Ж». */
	rich?: boolean;
	rows?: number;
	value: unknown;
}> = ({hint, label, onChange, rich, rows = 3, value}) => {
	const id = useAreaId();
	const Rich = React.useContext(PhoneRichContext);

	if (rich && Rich) {
		return <Rich hint={hint} label={label} onChange={onChange} value={String(value ?? '')} />;
	}

	return (
		<div className="signaly-field">
			<label className="signaly-field-label" htmlFor={id}>
				{label}
			</label>
			<textarea
				className="signaly-text signaly-area"
				id={id}
				onChange={e => onChange(e.target.value)}
				rows={rows}
				value={String(value ?? '')}
			/>
			{hint && <div className="signaly-field-hint">{hint}</div>}
		</div>
	);
};

export const ColorInput: React.FC<{
	label: string;
	onChange: (value: string) => void;
	value: string;
	extra?: React.ReactNode;
}> = ({extra, label, onChange, value}) => (
	<div className="signaly-field signaly-phone-color">
		<label>
			<input onChange={e => onChange(e.target.value)} type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#33ff66'} />{' '}
			{label}
		</label>
		{extra}
	</div>
);

/** Цвета палитры списком; first — подпись пустого значения. */
export function paletteOptions(palette: AppGame[], first: string) {
	return [{label: first, value: ''}, ...palette.map(p => ({label: String(p.name ?? p.id), value: String(p.id)}))];
}

/** Строки списка с кнопками «выше», «ниже», «удалить» (для окна «Приложение»). */
export const ItemList: React.FC<{
	addLabel: string;
	items: AppGame[];
	label: (item: AppGame, i: number) => React.ReactNode;
	onAdd: () => void;
	onChange: (items: AppGame[]) => void;
	onSelect: (i: number) => void;
	selected: number;
	confirmDelete: (item: AppGame) => string;
	canDelete?: (item: AppGame, i: number) => boolean;
	/** Только список, без кнопок (сессия 35: правила — в окне «События»). */
	readOnly?: boolean;
}> = ({addLabel, canDelete, confirmDelete, items, label, onAdd, onChange, onSelect, readOnly, selected}) => {
	const {t} = useTranslation();
	const move = (d: number) => {
		const next = items.slice();
		const [x] = next.splice(selected, 1);

		next.splice(selected + d, 0, x);
		onChange(next);
		onSelect(selected + d);
	};

	return (
		<>
			<div className="signaly-kinds-list">
				{items.map((item, i) => (
					<button
						aria-pressed={i === selected}
						className="signaly-kinds-item"
						key={i}
						onClick={() => onSelect(i)}
						type="button"
					>
						{label(item, i)}
					</button>
				))}
			</div>
			<div className="signaly-sound-actions" hidden={readOnly}>
				<button className="signaly-button" onClick={onAdd} type="button">
					{addLabel}
				</button>
				<IconButton
					disabled={selected <= 0 || selected >= items.length}
					icon={<IconArrowUp />}
					iconOnly
					label={t('signaly.logic.up')}
					onClick={() => move(-1)}
				/>
				<IconButton
					disabled={selected >= items.length - 1}
					icon={<IconArrowDown />}
					iconOnly
					label={t('signaly.logic.down')}
					onClick={() => move(1)}
				/>
				<button
					className="signaly-button"
					disabled={!items[selected] || (canDelete ? !canDelete(items[selected], selected) : false)}
					onClick={() => {
						if (window.confirm(confirmDelete(items[selected]))) {
							onChange(items.filter((_, i) => i !== selected));
							onSelect(Math.max(0, selected - 1));
						}
					}}
					type="button"
				>
					{t('signaly.codes.delete')}
				</button>
			</div>
		</>
	);
};

/**
 * Условия «когда» по общим переменным (вынесено из формы кода телефона в Терминал-01: то же у шага
 * кнопки и исхода развилки — whenCard(…, simple) редактора приложения).
 */
export const WhenList: React.FC<{
	onChange: (when: AppGame[]) => void;
	value: unknown;
}> = ({onChange, value}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const words = React.useContext(PhoneWordsContext);
	const varLabel = useVarLabel();
	const [open, setOpen] = React.useState(-1);
	const when: AppGame[] = Array.isArray(value) ? value : [];
	const setWhen = (i: number, patch: AppGame) => onChange(when.map((w, k) => (k === i ? {...w, ...patch} : w)));

	return (
		<>
			{when.map((w, i) => (
				<fieldset className="signaly-block-row signaly-when-row" key={i}>
					<legend>
						{words ? (
							<PhraseButton onClick={() => setOpen(open === i ? -1 : i)} open={open === i}>
								{`${i ? 'и ' : ''}${words.when(w)}`}
							</PhraseButton>
						) : (
							l('code.whenN', {n: i + 1})
						)}{' '}
						<button className="signaly-button" onClick={() => onChange(when.filter((_, k) => k !== i))} type="button">
							{l('code.whenRemove')}
						</button>
					</legend>
					{(!words || open === i) && (
					<>
					<ChoiceField
						label={l('rules.var')}
						onChange={v => setWhen(i, {var: v})}
						options={[
							...refs.shared.map(v => ({label: varLabel(v), value: v.name})),
							...(w.var && !refs.shared.some(v => v.name === w.var) ? [{label: `$${w.var} ?`, value: String(w.var)}] : [])
						]}
						value={String(w.var ?? '')}
					/>
					<ChoiceField
						label={l('rules.op')}
						onChange={op => setWhen(i, {op})}
						options={['>=', '<=', '>', '<', '=', '!='].map(v => ({label: l(`rules.ops.${v}`), value: v}))}
						value={String(w.op || '>=')}
					/>
					<TextField hint={l('code.whenValueHint')} label={l('rules.value')} onChange={value => setWhen(i, {value})} value={String(w.value ?? '')} />
					{/* Сессия 40 (П-79): «за N мин» и чья личная (пусто — своя, у того, кто ввёл). */}
					<NumField hint={l('rules.winHint')} label={l('rules.win')} max={720} onChange={win => setWhen(i, {win: Math.round(win) || undefined})} value={Number(w.win) || 0} />
					{refs.shared.some(v => v.name === w.var && v.personal) && (
						<ChoiceField
							label={l('code.whenAcc')}
							onChange={acc => setWhen(i, {acc: acc || undefined})}
							options={[{label: l('code.whenAccOwn'), value: ''}, ...refs.accounts.map(a => ({label: accountLabel(a), value: a.id}))]}
							value={String(w.acc ?? '')}
						/>
					)}
					</>
					)}
				</fieldset>
			))}
			{refs.shared.length > 0 && (
				<button
					className="signaly-button"
					onClick={() => {
						setOpen(when.length);
						onChange([...when, {var: refs.shared[0].name, op: '>=', value: ''}]);
					}}
					type="button"
				>
					{l('code.whenAdd')}
				</button>
			)}
		</>
	);
};

/** Строка-фраза: щелчок открывает форму под ней. */
const PhraseButton: React.FC<{onClick: () => void; open: boolean}> = ({children, onClick, open}) => (
	<button aria-expanded={open} className="signaly-phrase" onClick={onClick} type="button">
		{children}
	</button>
);

/* ----- действия телефона (кода или правила) ----- */

/** Новое действие с теми же начальными значениями, что у редактора приложения. */
export function newAction(type: string, self: boolean, refs: AppRefs, loud?: boolean): AppGame {
	const a: AppGame = {type};

	// Терминал-05 (Т61-3 в): в действиях провала мини-игры и перегрева программ сигнал — сразу «громко, из динамика».
	if (type === 'beep' && loud) {
		a.loud = true;
	}

	if (['open', 'notify', 'glitch', 'fix', 'module', 'app', 'color', 'torch', 'beep', 'unticker', 'game', 'ask', 'dep', 'censor', 'temp'].includes(type)) {
		a.to = self ? 'self' : [];
	}
	// Терминал-01 (К0): мини-игра — первая из окна «Мини-игры»; вид перехвата — открыть звук (как редактор приложения).
	if (type === 'game' && refs.games[0]) {
		a.game = refs.games[0].id;
	}
	// Терминал-09 (К6-а): задание — первое из окна «Задания», «выполнено» (как редактор приложения).
	if (type === 'task') {
		a.op = 'done';
		if (refs.tasks[0]) {
			a.task = refs.tasks[0].id;
		}
	}
	// Экспресс Т19 (П-154, П-155): зависимость — снять тягу; фильтр — не слушать минуту.
	if (type === 'dep') {
		a.op = 'calm';
		a.dep = refs.deps[0]?.id ?? '';
	}
	if (type === 'temp') {
		a.op = 'open';
	}
	if (type === 'censor') {
		a.op = 'hold';
		a.sec = 60;
	}
	// Экспресс Т23 (П-161)
	if (type === 'speech') {
		a.speech = refs.speeches?.[0]?.id ?? '';
	}
	if (type === 'lock') {
		a.on = true;
	}
	// Экспресс С3-4 (П-181): свет — событие.
	if (type === 'light') {
		a.op = 'flash';
		a.key = '';
	}
	// Экспресс Т27 (П-170): финал — сначала «ожидание решения».
	if (type === 'final') {
		a.st = 'wait';
		a.end = 0;
	}
	if (type === 'topline') {
		a.text = '';
		a.seconds = 60;
	}
	// Экспресс Т18 (П-152): отсек — открыть.
	if (type === 'room') {
		a.st = 'open';
		if (refs.rooms[0]) {
			a.room = refs.rooms[0].id;
		}
	}
	if (type === 'spykind') {
		a.on = true;
		a.sound = true;
		a.accs = [];
	}
	if (type === 'torch') {
		a.n = 3;
	}
	if (type === 'open') {
		a.blocks = [];
	}
	if (type === 'color') {
		a.mode = 'offer';
	}
	if (type === 'glitch' && refs.glitches[0]) {
		a.glitch = refs.glitches[0].id;
	}
	if (type === 'module') {
		a.module = appModules[0];
		a.on = 'on';
	}
	if (type === 'app' && refs.apps[0]) {
		a.app = refs.apps[0].id;
	}
	if (type === 'vote' && refs.votes[0]) {
		a.vote = refs.votes[0].id;
	}
	if (type === 'alarm') {
		a.on = true;
	}
	if (type === 'chapter') {
		a.n = 2;
	}
	if (type === 'countdown') {
		a.seconds = 600;
		a.on = true;
	}
	return a;
}

/** Кому: тому, кто ввёл код (self), всем ([]), выбранным (список id); сессия 40 — «тому, у кого сработало» (hit). */
const ToField: React.FC<{a: AppGame; hit?: boolean; self: boolean; set: (patch: AppGame) => void}> = ({a, hit, self, set}) => {
	const words = React.useContext(PhoneWordsContext);
	const l = usePhoneL();
	const mode =
		a.to === 'hit'
			? 'hit'
			: a.to === 'hands'
			? 'hands'
			: a.to === 'master' && a.type === 'notify'
			? 'master'
			: a.to === 'self' || (a.to == null && self)
			? self
				? 'self'
				: 'all'
			: Array.isArray(a.to) && a.to.length
			? 'some'
			: 'all';
	const [some, setSome] = React.useState(mode === 'some');
	const shown = some && mode !== 'self' ? 'some' : mode;

	return (
		<>
			<ChoiceField
				label={l('act.to')}
				onChange={v => {
					setSome(v === 'some');
					set({to: v === 'self' ? 'self' : v === 'hit' ? 'hit' : v === 'hands' ? 'hands' : v === 'master' ? 'master' : []});
				}}
				options={[
					...(self ? [{label: words?.self ?? l('act.toSelf'), value: 'self'}] : []),
					...(hit || mode === 'hit' ? [{label: l('act.toHit'), value: 'hit'}] : []),
					{label: l('act.toAll'), value: 'all'},
					{label: l('act.toSome'), value: 'some'},
					// Терминал-01 (П25, 06 149): «тем, у кого телефон в руках» — решает сам телефон.
					{label: l('act.toHands'), value: 'hands'},
					// Сверка-3 (06, 796, 811): уведомление — окном на пульт мастера, игрокам не приходит.
					...(a.type === 'notify' ? [{label: l('act.toMaster'), value: 'master'}] : [])
				]}
				value={shown}
			/>
			{shown === 'some' && (
				<AccountsField hint="" label={l('act.toWho')} onChange={to => set({to})} value={Array.isArray(a.to) ? a.to : []} />
			)}
		</>
	);
};

const ActionBody: React.FC<{a: AppGame; hit?: boolean; self: boolean; set: (patch: AppGame) => void}> = ({a, hit, self, set}) => {
	const words = React.useContext(PhoneWordsContext);
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const varLabel = useVarLabel();
	const pick = (list: AppGame[], first?: string) => [
		...(first !== undefined ? [{label: first, value: ''}] : []),
		...list.map(x => ({label: String(x.name || x.title || x.id), value: String(x.id)}))
	];
	const to = <ToField a={a} hit={hit} self={self} set={set} />;
	// Сессия 40 (П-79): у кого — личная переменная и авария «только этому телефону»: пусто — кто ввёл / у кого сработало.
	const accsMode = (accs: unknown) => (Array.isArray(accs) && accs.includes('*') ? 'all' : Array.isArray(accs) && accs.length ? 'some' : '');
	const text = (key: string, label: string) => (
		<TextField label={label} onChange={v => set({[key]: v})} value={String(a[key] ?? '')} />
	);

	switch (a.type) {
		case 'open':
			return (
				<>
					<BlocksField label={l('act.blocks')} onChange={blocks => set({blocks})} value={a.blocks} />
					{text('title', l('act.openTitle'))}
					{to}
				</>
			);
		case 'notify':
			return (
				<>
					<ChoiceField
						label={l('act.notice')}
						onChange={notice => set({notice})}
						options={pick(refs.notices, l('act.ownText'))}
						value={String(a.notice ?? '')}
					/>
					{text('title', l('act.noticeTitle'))}
					{text('text', l('act.noticeText'))}
					{/* Сессия 40 (П-79, основа 4): у действия можно перебить «в бегущую строку» и число проходов. */}
					<ChoiceField
						label={l('act.ticker')}
						onChange={v => set({ticker: v === 'yes' ? true : v === 'no' ? false : undefined})}
						options={[
							{label: l('act.tickerAsNotice'), value: ''},
							{label: l('act.tickerYes'), value: 'yes'},
							{label: l('act.tickerNo'), value: 'no'}
						]}
						value={a.ticker === true ? 'yes' : a.ticker === false ? 'no' : ''}
					/>
					{a.ticker !== false && (
						<TextField
							hint={l('act.repeatHint')}
							label={l('act.repeat')}
							onChange={v => set({repeat: v.trim() === '' || !isFinite(Number(v)) ? undefined : Math.max(0, Math.round(Number(v)))})}
							value={a.repeat == null ? '' : String(a.repeat)}
						/>
					)}
					{to}
				</>
			);
		case 'unticker':
			return (
				<>
					<ChoiceField
						label={l('act.untickerNotice')}
						onChange={notice => set({notice})}
						options={pick(refs.notices, l('act.untickerAll'))}
						value={String(a.notice ?? '')}
					/>
					{to}
				</>
			);
		case 'alarm':
			return (
				<>
					<ChoiceField
						label={l('act.alarm')}
						onChange={alarm => set({alarm})}
						options={pick(refs.alarms, l('act.alarmCommon'))}
						value={String(a.alarm ?? '')}
					/>
					<ChoiceField
						label={l('act.what')}
						onChange={v => set({on: v === 'on'})}
						options={[
							{label: l('act.alarmOn'), value: 'on'},
							{label: l('act.alarmOff'), value: 'off'}
						]}
						value={a.on === false ? 'off' : 'on'}
					/>
					{/* Сессия 40 (П-79, Т20-3 А): авария одному телефону — снимается только на нём. */}
					<CheckField hint={l('act.alarmOneHint')} label={l('act.alarmOne')} onChange={one => set({one: one || undefined, ...(one ? {} : {accs: undefined})})} value={!!a.one} />
					{a.one && (
						<AccountsField
							hint={l(self ? 'act.alarmOneSelf' : 'act.alarmOneHit')}
							label={l('act.alarmOneWho')}
							onChange={accs => set({accs: accs.length ? accs : undefined})}
							value={Array.isArray(a.accs) ? a.accs : []}
						/>
					)}
				</>
			);
		case 'glitch':
		case 'fix':
			return (
				<>
					<ChoiceField
						label={l(a.type === 'glitch' ? 'act.glitch' : 'act.fix')}
						onChange={glitch => set({glitch})}
						options={pick(refs.glitches, a.type === 'fix' ? l('act.fixAll') : undefined)}
						value={String(a.glitch ?? '')}
					/>
					{to}
					{a.type === 'fix' && <div className="signaly-field-hint">{l('act.fixHint')}</div>}
				</>
			);
		case 'module':
			return (
				<>
					<ChoiceField
						label={l('act.module')}
						onChange={module => set({module})}
						options={appModules.map(m => ({label: l(`modules.${m}`), value: m}))}
						value={String(a.module ?? appModules[0])}
					/>
					<ChoiceField
						label={l('act.what')}
						onChange={on => set({on})}
						options={['on', 'broken', 'denied', 'hidden', 'open'].map(v => ({label: l(`act.moduleOn.${v}`), value: v}))}
						value={String(a.on ?? 'on')}
					/>
					{to}
				</>
			);
		case 'app':
			return (
				<>
					<ChoiceField label={l('act.app')} onChange={app => set({app})} options={pick(refs.apps)} value={String(a.app ?? '')} />
					{to}
					<div className="signaly-field-hint">{l('act.appHint')}</div>
				</>
			);
		case 'chapter':
			return <ChapterField label={l('act.chapter')} onChange={n => set({n})} value={a.n} />;
		case 'term': {
			const name = String(a.name ?? '').replace(/^\$/, '');
			const shared = refs.shared.some(v => v.name === name);
			const personal = refs.shared.some(v => v.name === name && v.personal);
			const am = accsMode(a.accs);

			return (
				<>
					<ChoiceField
						label={l('act.termName')}
						onChange={n => set({name: n})}
						options={[
							...refs.shared.map(v => ({label: `${varLabel(v)} — ${l(v.personal ? 'act.personal' : 'act.shared')}`, value: v.name})),
							...(name && !shared ? [{label: `$${name}`, value: name}] : []),
							{label: l('act.termOther'), value: ''}
						]}
						value={name}
					/>
					{!shared && text('name', l('act.termNameOwn'))}
					<ChoiceField
						label={l('act.termOp')}
						onChange={op => set({op: op || undefined})}
						options={[
							{label: l('act.termOps.set'), value: ''},
							{label: l('act.termOps.add'), value: 'add'}
						]}
						value={a.op === 'add' ? 'add' : ''}
					/>
					{text('value', l(a.op === 'add' ? 'act.termAdd' : 'act.termValue'))}
					{personal && (
						<>
							<ChoiceField
								label={l('act.accs')}
								onChange={v => set({accs: v === 'all' ? ['*'] : v === 'some' ? (refs.accounts[0] ? [refs.accounts[0].id] : []) : undefined})}
								options={[
									{label: self && words ? words.self : l(self ? 'act.accsSelf' : hit ? 'act.accsHit' : 'act.accsRuleAll'), value: ''},
									{label: l('act.accsAll'), value: 'all'},
									{label: l('act.accsSome'), value: 'some'}
								]}
								value={am}
							/>
							{am === 'some' && (
								<AccountsField
									hint=""
									label={l('act.accsWho')}
									onChange={accs => set({accs: accs.length ? accs : undefined})}
									value={a.accs}
								/>
							)}
						</>
					)}
					<div className="signaly-field-hint">
						{l(personal ? 'act.termPersonalHint' : shared ? 'act.termSharedHint' : 'act.termHint', {example: `{{${name}}}`})}
					</div>
				</>
			);
		}
		case 'event':
			return (
				<>
					<EventField hints={refs.events} label={l('act.eventName')} onChange={name => set({name})} value={String(a.name ?? '')} />
					<div className="signaly-field-hint">{l('act.eventHint')}</div>
				</>
			);
		// Экспресс Т18 (П-152): статус отсека; П-151: запрос персонажу.
		case 'room':
			return (
				<>
					<ChoiceField
						label={l('act.room')}
						onChange={room => set({room})}
						options={[
							...(refs.rooms.some(r => r.id === a.room) ? [] : [{label: a.room ? l('act.roomGone', {id: a.room}) : l('act.roomNone'), value: String(a.room ?? '')}]),
							...refs.rooms.map(r => ({label: r.name, value: r.id}))
						]}
						value={String(a.room ?? '')}
					/>
					<ChoiceField label={l('act.roomSt')} onChange={st => set({st})} options={roomStatuses.map(value => ({label: l(`rooms.st.${value}`), value}))} value={String(a.st || 'open')} />
					{roomRank(a.st || 'open') >= 2 && <CheckField label={l('act.roomQuiet')} onChange={quiet => set({quiet: quiet || undefined})} value={!!a.quiet} />}
				</>
			);
		// Экспресс Т19 (П-154): зависимость; П-155: фильтр цензуры.
		case 'dep':
			return (
				<>
					<ChoiceField
						label={l('act.dep')}
						onChange={dep => set({dep})}
						options={[
							{label: l('act.depAll'), value: ''},
							...(a.dep && !refs.deps.some(d => d.id === a.dep) ? [{label: l('res.gone', {id: a.dep}), value: String(a.dep)}] : []),
							...refs.deps.map(d => ({label: d.name, value: d.id}))
						]}
						value={String(a.dep ?? '')}
					/>
					<ChoiceField label={l('act.what')} onChange={op => set({op})} options={['calm', 'start', 'hold', 'go', 'off'].map(value => ({label: l(`act.depOp.${value}`), value}))} value={String(a.op || 'calm')} />
					<ToField a={a} hit={hit} self={self} set={set} />
				</>
			);
		// Экспресс Т23 (П-161): речь по кускам с телефонов; строка вверху экрана.
		case 'speech':
			return (
				<>
					<ChoiceField
						label={l('act.speech')}
						onChange={speech => set({speech})}
						options={[
							...((refs.speeches ?? []).some(x => x.id === a.speech) ? [] : [{label: a.speech ? l('res.gone', {id: a.speech}) : l('res.choose'), value: String(a.speech ?? '')}]),
							...(refs.speeches ?? []).map(x => ({label: x.name, value: x.id}))
						]}
						value={String(a.speech ?? '')}
					/>
					<CheckField label={l('act.speechStop')} onChange={stop => set({on: stop ? false : undefined})} value={a.on === false} />
				</>
			);
		// Экспресс Т25 (П-166; 06, 867): после игры.
		case 'lock':
			return <ChoiceField hint={l('act.lockHint')} label={l('act.what')} onChange={v => set({on: v === 'on'})} options={['on', 'off'].map(value => ({label: l(`act.lockOp.${value}`), value}))} value={a.on === false ? 'off' : 'on'} />;
		// Экспресс Т27 (П-170; 06, 203, 204): экран финала; письма вернулись.
		case 'final':
			return (
				<>
					<ChoiceField hint={l('act.finalHint')} label={l('act.final')} onChange={st => set({st})} options={['wait', 'after', 'off'].map(value => ({label: l(`act.finalSt.${value}`), value}))} value={['after', 'off'].includes(String(a.st)) ? String(a.st) : 'wait'} />
					{a.st === 'after' && (
						<ChoiceField label={l('act.finalEnd')} onChange={end => set({end: Number(end)})} options={[0, 1, 2, 3].map(n => ({label: l(`act.finalEnds.${n}`), value: String(n)}))} value={String(Number(a.end) || 0)} />
					)}
				</>
			);
		case 'light':
			return <LightAction a={a} set={set} />;
		case 'letterback':
			return <div className="signaly-field-hint">{l('act.letterbackHint')}</div>;
		case 'topline':
			return (
				<>
					{text('text', l('act.toplineText'))}
					<NumField hint={l('act.toplineHint')} label={l('act.seconds')} onChange={seconds => set({seconds: Math.max(0, seconds)})} value={Number(a.seconds) || 0} />
				</>
			);
		// Экспресс Т22 (П-158): потасовка — участники (никто не отмечен — все).
		case 'duel':
			return <AccountsField hint={l('act.duelHint')} label={l('act.duelWho')} onChange={to => set({to})} value={a.to} />;
		// Экспресс Т21 (П-156): временный перехват.
		case 'temp':
			return (
				<>
					<ChoiceField hint={l('act.tempHint')} label={l('act.what')} onChange={op => set({op})} options={['open', 'stop'].map(value => ({label: l(`act.tempOp.${value}`), value}))} value={a.op === 'stop' ? 'stop' : 'open'} />
					{a.op !== 'stop' && <ToField a={a} hit={hit} self={self} set={set} />}
				</>
			);
		case 'censor':
			return (
				<>
					<ChoiceField label={l('act.what')} onChange={op => set({op})} options={['off', 'on', 'hold'].map(value => ({label: l(`act.censorOp.${value}`), value}))} value={String(a.op || 'off')} />
					{a.op === 'hold' && <NumField label={l('act.seconds')} min={1} onChange={sec => set({sec})} value={Number(a.sec) || 60} />}
					<ToField a={a} hit={hit} self={self} set={set} />
				</>
			);
		case 'ask':
			return (
				<>
					{text('title', l('act.askTitle'))}
					<AreaInput rich label={l('act.askText')} onChange={v => set({text: v})} value={a.text} />
					{text('yes', l('act.askYes'))}
					{text('no', l('act.askNo'))}
					{text('evYes', l('act.askEvYes'))}
					{text('evNo', l('act.askEvNo'))}
					<div className="signaly-field-hint">{l('act.askHint')}</div>
					<ToField a={a} hit={hit} self={self} set={set} />
				</>
			);
		case 'countdown':
			return (
				<>
					<ChoiceField
						label={l('act.what')}
						onChange={v => set({on: v === 'on'})}
						options={[
							{label: l('act.countOn'), value: 'on'},
							{label: l('act.countOff'), value: 'off'}
						]}
						value={a.on === false ? 'off' : 'on'}
					/>
					<NumField label={l('act.seconds')} onChange={seconds => set({seconds})} value={Number(a.seconds) || 0} />
					{text('title', l('act.countTitle'))}
					<CheckField label={l('act.countLine')} onChange={line => set({line: line || undefined})} value={!!a.line} />
				</>
			);
		// Сессия 38 (П16, основа 2): вспышка и короткий сигнал
		// Терминал-01 (К0, П25): запустить мини-игру.
		case 'game':
			return (
				<>
					<ChoiceField
						label={l('act.game')}
						onChange={game => set({game})}
						options={[
							...(a.game && !refs.games.some(x => x.id === a.game) ? [{label: `? ${a.game}`, value: String(a.game)}] : []),
							...(a.game ? [] : [{label: l('act.gameNone'), value: ''}]),
							...refs.games.map(x => ({label: x.name, value: x.id}))
						]}
						value={String(a.game ?? '')}
					/>
					<NumField label={l('act.gameLevel')} max={3} min={1} onChange={level => set({level: Math.round(level) || 1})} value={Number(a.level) || 1} />
					{to}
				</>
			);
		// Терминал-09 (К6-а, П-138): задание — выполнено или открыть.
		case 'task':
			return (
				<>
					<ChoiceField
						label={l('act.task')}
						onChange={task => set({task})}
						options={[
							...(a.task && !refs.tasks.some(x => x.id === a.task) ? [{label: `? ${a.task}`, value: String(a.task)}] : []),
							...(a.task ? [] : [{label: l('act.taskNone'), value: ''}]),
							...refs.tasks.map(x => ({label: `гл.${x.chapter} · ${x.title}`, value: x.id}))
						]}
						value={String(a.task ?? '')}
					/>
					<ChoiceField
						label={l('act.what')}
						onChange={op => set({op})}
						options={[
							{label: l('act.taskDone'), value: 'done'},
							{label: l('act.taskOpen'), value: 'open'},
							{label: l('act.taskDrop'), value: 'drop'}
						]}
						value={a.op === 'open' || a.op === 'drop' ? a.op : 'done'}
					/>
					{/* Экспресс Т16 (П53): снять у всех, кто не выполнил; у «каждому своё» — можно только у выбранных. */}
					{a.op === 'drop' && (
						<AccountsField hint={l('act.taskDropHint')} label={l('act.taskDropWho')} onChange={accs => set({accs: accs.length ? accs : undefined})} value={a.accs} />
					)}
					<div className="signaly-field-hint">{l(self ? 'act.taskHintSelf' : 'act.taskHintRule')}</div>
				</>
			);
		// Терминал-01 (К0, П28 — П-104): открыть или закрыть вид перехвата шпиону.
		case 'spykind':
			return (
				<>
					<ChoiceField
						label={l('act.what')}
						onChange={v => set({on: v === 'on'})}
						options={[
							{label: l('act.spyOn'), value: 'on'},
							{label: l('act.spyOff'), value: 'off'}
						]}
						value={a.on === false ? 'off' : 'on'}
					/>
					<div className="signaly-field">
						<div className="signaly-field-label">{l('act.spyKinds')}</div>
						<div className="signaly-codes-people signaly-phone-checks" role="group" aria-label={l('act.spyKinds')}>
							{spyKindKeys.map(k => (
								<CheckField key={k} label={l(`spy.kinds.${k}`)} onChange={on => set({[k]: on})} value={!!a[k]} />
							))}
						</div>
					</div>
					<AccountsField
						hint={l(self ? 'act.spyAccsSelf' : 'act.spyAccsHit')}
						label={l('act.spyAccs')}
						onChange={accs => set({accs})}
						value={a.accs}
					/>
					{/* Как в редакторе приложения: текст окна — то же поле text, что и вид «текст» (непустой текст открывает и его). */}
					<TextField
						hint={l('act.spyTextHint')}
						label={l('act.spyText')}
						onChange={text => set({text: text || (a.text === true ? true : undefined)})}
						value={typeof a.text === 'string' ? a.text : ''}
					/>
				</>
			);
		case 'torch':
			return (
				<>
					<NumField hint={l('act.torchHint')} label={l('act.torchN')} max={20} min={1} onChange={n => set({n: Math.round(n)})} value={Number(a.n) || 3} />
					{to}
				</>
			);
		case 'beep':
			return (
				<>
					<ChoiceField
						label={l('act.beepSound')}
						onChange={sound => set({sound})}
						options={['beep', 'ok', 'err'].map(v => ({label: l(`act.beepSounds.${v}`), value: v}))}
						value={String(a.sound ?? 'beep')}
					/>
					{/* Терминал-05 (Т61-3 в): на максимуме и из встроенного динамика, мимо наушника (06, 540 (2)). */}
					<CheckField hint={l('act.loudHint')} label={l('act.loud')} onChange={loud => set({loud: loud || undefined})} value={!!a.loud} />
					{/* Терминал-06 (Т63-1 а; 06, 828): на ползунке «Тихий» (шёпот); «громко» важнее. */}
					<CheckField hint={l('act.quietHint')} label={l('act.quiet')} onChange={quiet => set({quiet: quiet || undefined})} value={a.quiet === true} />
					{to}
				</>
			);
		case 'vote':
			return <ChoiceField label={l('act.vote')} onChange={vote => set({vote})} options={pick(refs.votes)} value={String(a.vote ?? '')} />;
		case 'color':
			return (
				<>
					<ChoiceField
						label={l('act.what')}
						onChange={mode => set({mode})}
						options={['offer', 'set', 'any-on', 'any-off'].map(v => ({label: l(`act.color.${v}`), value: v}))}
						value={String(a.mode ?? 'offer')}
					/>
					{a.mode === 'set' && (
						<ChoiceField
							label={l('act.colorPick')}
							onChange={color => set({color})}
							options={paletteOptions(refs.palette, l('act.colorDefault'))}
							value={String(a.color ?? '')}
						/>
					)}
					{to}
				</>
			);
	}
	return <div className="signaly-field-hint">{l('act.unknown', {type: a.type})}</div>;
};

/** Список действий телефона; self — есть «тот, кто ввёл код» (у кода), у правила — нет. */
export const AppActions: React.FC<{
	actions: unknown;
	/** Терминал-01 (К0, П30 — Т42-7 В): мини-игра «вдвоём и больше» — у действия галочка «у всех участников». */
	co?: boolean;
	/** Терминал-10 (Т78-4 в, П-140): своя подпись галочки co (награда задания — «всем участникам задания»). */
	coLabel?: string;
	/** Сессия 40: правило по личной переменной — есть «тому, у кого сработало». */
	hit?: boolean;
	/** Терминал-05 (Т61-3 в): провал мини-игры, перегрев программ — новый «Короткий сигнал» с «громко, из динамика». */
	loud?: boolean;
	onChange: (actions: AppGame[]) => void;
	/** Терминал-12 (Т85-6 а, П-146): награда задания — галочка «Случайное» (из отмеченных выполняется одно, поле rnd). */
	rnd?: boolean;
	self: boolean;
}> = ({actions, co, coLabel, hit, loud, onChange, rnd, self}) => {
	const {t} = useTranslation();
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const words = React.useContext(PhoneWordsContext);
	const varLabel = useVarLabel();
	const [open, setOpen] = React.useState(-1);
	const list: AppGame[] = Array.isArray(actions) ? actions : [];
	const move = (i: number, d: number) => {
		const next = list.slice();
		const [x] = next.splice(i, 1);

		next.splice(i + d, 0, x);
		setOpen(open === i ? i + d : open === i + d ? i : open);
		onChange(next);
	};
	const setAt = (i: number, patch: AppGame) =>
		onChange(
			list.map((x, k) => {
				if (k !== i) {
					return x;
				}

				const next: AppGame = {...x, ...patch};

				// undefined — поле убрать (не писать «как было»).
				Object.keys(patch).forEach(key => patch[key] === undefined && delete next[key]);
				return next;
			})
		);

	return (
		<div className="signaly-action-list signaly-phone-actions">
			{list.length === 0 && <div className="signaly-field-hint">{l('act.none')}</div>}
			{list.map((a, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{words ? (
							<PhraseButton onClick={() => setOpen(open === i ? -1 : i)} open={open === i}>
								{((p: {what: string; whom: string}) => `${i + 1}. ${p.what}${p.whom ? ` → ${p.whom}` : ''}`)(words.action(a, self))}
							</PhraseButton>
						) : (
							`${i + 1}. ${actionTypes.includes(a.type) ? l(`act.types.${a.type}`) : a.type}`
						)}
						<IconButton
							disabled={i === 0}
							icon={<IconArrowUp />}
							iconOnly
							label={t('signaly.logic.up')}
							onClick={() => move(i, -1)}
						/>
						<IconButton
							disabled={i === list.length - 1}
							icon={<IconArrowDown />}
							iconOnly
							label={t('signaly.logic.down')}
							onClick={() => move(i, 1)}
						/>
						<IconButton
							icon={<IconTrash />}
							iconOnly
							label={t('signaly.logic.remove')}
							onClick={() => {
								setOpen(open === i ? -1 : open > i ? open - 1 : open);
								onChange(list.filter((_, k) => k !== i));
							}}
						/>
					</legend>
					{(!words || open === i) && (
					<>
					<ActionBody a={a} hit={hit} self={self} set={patch => setAt(i, patch)} />
					{co && <CheckField label={coLabel ?? l('act.co')} onChange={on => setAt(i, {co: on || undefined})} value={!!a.co} />}
					{rnd && <CheckField label={l('act.rnd')} onChange={on => setAt(i, {rnd: on || undefined})} value={!!a.rnd} />}
					{/* Экспресс Т16 (П53; 06, 944): награда на двоих — у кого меньше / остальным, по личной переменной. */}
					{rnd && (
						<ChoiceField
							hint={a.cmp ? l('act.cmpHint') : undefined}
							label={l('act.cmp')}
							onChange={cmp => setAt(i, cmp ? {cmp, cmpVar: a.cmpVar || refs.shared.find(v => v.personal)?.name || ''} : {cmp: undefined, cmpVar: undefined})}
							options={['', 'min', 'max'].map(v => ({label: l(`act.cmpN.${v || 'none'}`), value: v}))}
							value={String(a.cmp ?? '')}
						/>
					)}
					{rnd && a.cmp && (
						<ChoiceField
							label={l('act.cmpVar')}
							onChange={cmpVar => setAt(i, {cmpVar})}
							options={[
								{label: '—', value: ''},
								...refs.shared.filter(v => v.personal).map(v => ({label: varLabel(v), value: v.name})),
								...(a.cmpVar && !refs.shared.some(v => v.personal && v.name === a.cmpVar) ? [{label: `$${a.cmpVar} ?`, value: String(a.cmpVar)}] : [])
							]}
							value={String(a.cmpVar ?? '')}
						/>
					)}
					</>
					)}
				</fieldset>
			))}
			<ChoiceField
				label={l('act.add')}
				onChange={type => {
					if (type) {
						setOpen(list.length);
						onChange([...list, newAction(type, self, refs, loud)]);
					}
				}}
				options={[{label: l('act.addPick'), value: ''}, ...actionTypes.map(type => ({label: l(`act.types.${type}`), value: type}))]}
				value=""
			/>
		</div>
	);
};
