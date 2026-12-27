// «Twine СИГНАЛЫ 2» и конструктор: формы окна «Коды» — код, сотрудник (персонаж), тексты ошибок — и проверки таблицы.
// Вынесены из signaly-codes-window.tsx (Конструктор-07): формы у обеих программ одни.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story} from '../../store/stories';
import {CodeTable, CodeTexts, CodeWhere, duplicates, needsPin, Once, Person, TableCode, textKeys} from '../../util/signaly/signaly-codes';
import {findAudioInit} from '../../util/signaly/signaly-sounds';
import {knownVariables} from '../../util/signaly/signaly-variables';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {CondField, CondListsContext, CondRows, useCondLists} from '../passage-edit/signaly-logic-form';
import {enteredCodes, parseExpr, writeExpr} from '../../util/signaly/signaly-logic';
import {lockTag} from '../../util/signaly/signaly-access';
import {ActionList} from '../passage-edit/signaly-action-list';
import {MarkupContext} from '../passage-edit/signaly-markup-context';
import {AreaField, useLists} from '../passage-edit/signaly-block-panel';
import {AppGame, jsonText} from '../../util/signaly/signaly-app';
import {badgeCode, newPhoneCode, normCode, parseObject} from '../../util/signaly/signaly-app-model';
import {useAppFiles} from '../passage-edit/signaly-app-block-form';
import {PhoneCodeForm} from './signaly-phone-code-form';
import {PhonePersonForm} from './signaly-phone-person-form';

/** Коды, которые терминал проверяет сам. Сессия 32: у «только телефон» могут быть повторы (приборы) и пустой код (голос). */
const onTerminal = (table: CodeTable) => table.codes.filter(c => c.where !== 'phone');

/** Что в таблице не так: с этим не сохраняют. */
export function codeProblems(table: CodeTable, t: (key: string, options?: Record<string, unknown>) => string): string[] {
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.codes.${key}`, options);
	const problems: string[] = [];
	const terminalCodes = onTerminal(table);
	const sameCodes = duplicates(terminalCodes.map(c => c.code));
	const samePins = duplicates(table.people.map(p => p.pin));
	const sameIds = duplicates(table.people.map(p => p.id));

	if (terminalCodes.some(c => c.code.trim() === '')) {
		problems.push(l('problems.emptyCode'));
	}
	if (sameCodes.length) {
		problems.push(l('problems.sameCode', {list: sameCodes.join(', ')}));
	}
	if (table.people.some(p => p.id.trim() === '' || p.id.includes(','))) {
		problems.push(l('problems.badId'));
	}
	if (sameIds.length) {
		problems.push(l('problems.sameId', {list: sameIds.join(', ')}));
	}
	if (table.people.some(p => p.pin.trim() === '' && !p.phone)) {
		problems.push(l('problems.emptyPin'));
	}
	if (samePins.length) {
		problems.push(l('problems.samePin', {list: samePins.join(', ')}));
	}
	if (table.people.some(p => p.variable !== '' && !/^[A-Za-z_]\w*$/.test(p.variable))) {
		problems.push(l('problems.badVar'));
	}
	// Сессия 33: коды входа персонажей приложения не повторяются.
	const sameLogins = duplicates(
		table.people.map(p => normCode(parseObject(p.phone)?.login)).filter(Boolean)
	);

	if (sameLogins.length) {
		problems.push(t('signaly.phone.problems.sameLogin', {list: sameLogins.join(', ')}));
	}
	return problems;
}

/** Занятые коды (для «Случайный» у кода входа и у нового QR). */
export const usedCodesOf = (table: CodeTable) =>
	new Set<string>([
		...table.codes.map(c => normCode(c.code)),
		...table.people.map(p => normCode(parseObject(p.phone)?.login)),
		...table.people.flatMap(p => (p.phone ? [badgeCode(parseObject(p.phone) ?? {})] : []))
	]);

/** Правка сотрудника: новый номер или имя — и в списках «кто может ввести». */
export function withPerson(table: CodeTable, i: number, patch: Partial<Person>): CodeTable {
	const person = table.people[i];
	const codes =
		patch.id !== undefined && patch.id !== person.id
			? table.codes.map(c => (c.who.includes(person.id) ? {...c, who: c.who.map(w => (w === person.id ? patch.id! : w)), raw: undefined} : c))
			: table.codes;

	return {...table, codes, people: table.people.map((p, k) => (k === i ? {...person, ...patch, raw: undefined} : p))};
}

/** Удалённый сотрудник уходит и из списков «кто может ввести». */
export const withoutPerson = (table: CodeTable, i: number): CodeTable => ({
	...table,
	codes: table.codes.map(c => (c.who.includes(table.people[i].id) ? {...c, who: c.who.filter(w => w !== table.people[i].id), raw: undefined} : c)),
	people: table.people.filter((_, k) => k !== i)
});

export const CodeForm: React.FC<{
	entry: TableCode;
	/** Номер в таблице: выбрали другой код — вкладка снова «На терминале». */
	index: number;
	onChange: (patch: Partial<TableCode>) => void;
	story: Story;
	table: CodeTable;
}> = ({entry, index, onChange, story, table}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.codes.${key}`, options);
	const Markup = React.useContext(MarkupContext);
	const {media, passages} = useLists(story);
	// Сессия 33 (Т3-4 А): у кода «оба» — вкладки «На терминале» и «На телефоне».
	const [side, setSide] = React.useState<'terminal' | 'phone'>('terminal');
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	const audio = React.useMemo(() => findAudioInit(story.passages.find(p => p.name === 'StoryInit')?.text ?? '').init, [story.passages]);
	const condLists = useCondLists(story, table);
	// Шаг 3.5: коды из условий «сотрудник ввёл код» спрашивают личный код.
	const referenced = React.useMemo(() => enteredCodes(story.passages.map(p => p.text)), [story.passages]);
	const sameCodes = duplicates(onTerminal(table).map(c => c.code));

	React.useEffect(() => setSide('terminal'), [index]);

	const fileChoice = (label: string, value: string, files: string[], onChange: (value: string) => void, none?: string) => (
		<ChoiceField
			hint={files.length === 0 ? t('signaly.blocks.noFiles') : undefined}
			label={label}
			onChange={onChange}
			options={[...(none !== undefined ? [{label: none, value: ''}] : []), ...files.map(f => ({label: f, value: f}))]}
			value={value}
		/>
	);
	const pin = needsPin(entry, referenced);
	const byCondition = pin && !needsPin(entry);
	const whenRows = entry.when ? parseExpr(entry.when) : undefined;
	const sharedLock = story.passages.find(p => p.tags.includes(lockTag))?.name ?? '';
	const insert = (piece: string) =>
		onChange({answer: entry.answer + (entry.answer === '' || /\s$/.test(entry.answer) ? '' : ' ') + piece});

	const where = entry.where ?? '';
	const phoneData = parseObject(entry.phone);
	const setWhere = (next: CodeWhere) => {
		if (next === where) {
			return;
		}
		if (next === '') {
			if (!window.confirm(t('signaly.phone.confirmTerminalOnly'))) {
				return;
			}
			onChange({where: '', phone: undefined});
		} else {
			onChange({where: next, phone: entry.phone || jsonText(newPhoneCode())});
		}
		setSide(next === 'both' ? 'terminal' : 'phone');
	};
	const shownSide = where === 'phone' ? 'phone' : where === 'both' ? side : 'terminal';
	const phoneForm = phoneData ? (
		<PhoneCodeForm both={where === 'both'} data={phoneData} onChange={(data: AppGame) => onChange({phone: jsonText(data)})} />
	) : (
		<div className="signaly-notice">{t('signaly.phone.badPhone')}</div>
	);

	return (
		<>
			{where && <div className="signaly-notice">{l(where === 'phone' ? 'phoneOnlyNote' : 'phoneBothNote')}</div>}
			<TextField hint={l('codeHint')} label={l('code')} onChange={code => onChange({code})} value={entry.code} />
			{sameCodes.includes(entry.code.trim()) && <div className="signaly-notice">{l('sameHere')}</div>}
			<TextField
				hint={where === 'phone' ? t('signaly.phone.labelPhoneHint') : l('labelHint')}
				label={l('label')}
				onChange={label => onChange({label})}
				value={entry.label}
			/>
			<ChoiceField
				hint={t('signaly.phone.whereHint')}
				label={t('signaly.phone.where')}
				onChange={value => setWhere(value as CodeWhere)}
				options={[
					{label: t('signaly.phone.whereTerminal'), value: ''},
					{label: t('signaly.phone.wherePhone'), value: 'phone'},
					{label: t('signaly.phone.whereBoth'), value: 'both'}
				]}
				value={where}
			/>
			{where === 'both' && (
				<div className="signaly-tabs" role="tablist">
					{(['terminal', 'phone'] as const).map(name => (
						<button
							aria-selected={side === name}
							className="signaly-tab"
							key={name}
							onClick={() => setSide(name)}
							role="tab"
							type="button"
						>
							{t(`signaly.phone.side.${name}`)}
						</button>
					))}
				</div>
			)}
			{shownSide === 'phone' ? (
				phoneForm
			) : (
				<>
			<CheckField hint={l('decoderHint')} label={l('decoderMark')} onChange={decoder => onChange({decoder})} value={entry.decoder} />
			{entry.decoder && entry.code.trim() !== '' && !/^\d+$/.test(entry.code.trim()) && (
				<div className="signaly-notice">{l('decoderDigits')}</div>
			)}
			<ChoiceField
				label={l('who')}
				onChange={value =>
					onChange({who: value === 'some' ? (table.people[0] ? [table.people[0].id] : []) : []})
				}
				options={[
					{label: l('whoAll'), value: 'all'},
					{label: l('whoSome'), value: 'some'}
				]}
				value={entry.who.length ? 'some' : 'all'}
			/>
			{entry.who.length > 0 && (
				<div className="signaly-codes-people">
					{table.people.length === 0 && <div className="signaly-field-hint">{l('noPeople')}</div>}
					{table.people.map(p => (
						<CheckField
							key={p.id}
							label={p.id}
							onChange={on =>
								onChange({
									who: on ? [...entry.who, p.id] : entry.who.filter(w => w !== p.id)
								})
							}
							value={entry.who.includes(p.id)}
						/>
					))}
					{entry.who
						.filter(w => !table.people.some(p => p.id === w))
						.map(w => (
							<div className="signaly-notice" key={w}>
								{l('unknownPerson', {id: w})}
							</div>
						))}
				</div>
			)}
			<ChoiceField
				label={l('once')}
				onChange={once => onChange({once: once as Once})}
				options={[
					{label: l('onceNo'), value: ''},
					{label: l('onceAll'), value: 'all'},
					{label: l('onceEach'), value: 'each'}
				]}
				value={entry.once}
			/>
			<ChoiceField
				hint={l('whenHint')}
				label={l('when')}
				onChange={value => onChange({when: value === 'cond' ? `$${variables[0]?.name ?? 'x'}` : ''})}
				options={[
					{label: l('whenAlways'), value: ''},
					{label: l('whenCond'), value: 'cond'}
				]}
				value={entry.when ? 'cond' : ''}
			/>
			{entry.when !== '' && (
				<>
					<CondField expr={entry.when} label="" lists={condLists} onChange={when => onChange({when})} variables={variables}>
						<CondListsContext.Provider value={condLists}>
							{whenRows ? (
								<CondRows
									conds={whenRows.conds}
									join={whenRows.join}
									onChange={(conds, join) => onChange({when: writeExpr(conds, join)})}
									variables={variables}
								/>
							) : (
								<TextField label={t('signaly.logic.cond.expr')} onChange={when => onChange({when})} value={entry.when} />
							)}
						</CondListsContext.Provider>
					</CondField>
					<ChoiceField
						label={l('lock')}
						onChange={lock => onChange({lock})}
						options={[
							{label: sharedLock ? l('lockShared', {name: sharedLock}) : l('lockSharedNone'), value: ''},
							...passages.map(p => ({label: p, value: p}))
						]}
						value={entry.lock}
					/>
				</>
			)}
			<div className="signaly-notice">{l(byCondition ? 'askPinCondition' : pin ? 'askPin' : 'oneStep')}</div>
			<h3>{t('signaly.actions.list')}</h3>
			<CondListsContext.Provider value={condLists}>
				<ActionList
					actions={entry.actions}
					audio={audio}
					audioFiles={media.audio}
					codes
					current=""
					fileChoice={fileChoice}
					onChange={actions => onChange({actions})}
					passages={passages}
					variables={variables}
				/>
			</CondListsContext.Provider>
			<h3>{l('answer')}</h3>
			<TextField label={l('answerTitle')} onChange={title => onChange({title})} value={entry.title} />
			<AreaField
				hint={l('answerHint')}
				inserts={[
					{label: l('insertWho'), raw: '<<= _who>>'},
					{label: l('insertCode'), raw: '<<= _code>>'}
				]}
				label={l('answerText')}
				markup
				onChange={answer => onChange({answer})}
				value={entry.answer}
			/>
			{!Markup && <div className="signaly-sound-actions">
				<button className="signaly-button" onClick={() => insert('<<= _who>>')} type="button">
					{l('insertWho')}
				</button>
				<button className="signaly-button" onClick={() => insert('<<= _code>>')} type="button">
					{l('insertCode')}
				</button>
			</div>}
			<ChoiceField
				label={t('signaly.actions.goto')}
				onChange={goto => onChange({goto})}
				options={[{label: t('signaly.actions.gotoNone'), value: ''}, ...passages.map(p => ({label: p, value: p}))]}
				value={entry.goto}
			/>
			{entry.who.length > 0 && (
				<TextField
					hint={l('ownHint', {text: table.texts.denied})}
					label={l('ownDenied')}
					onChange={denied => onChange({denied})}
					value={entry.denied}
				/>
			)}
			{entry.once && (
				<TextField
					hint={l('ownHint', {text: table.texts.used})}
					label={l('ownUsed')}
					onChange={used => onChange({used})}
					value={entry.used}
				/>
			)}
			<p className="signaly-field-hint">{l('order')}</p>
				</>
			)}
		</>
	);
};

export const PersonForm: React.FC<{onChange: (patch: Partial<Person>) => void; person: Person; story: Story; table: CodeTable}> = ({onChange, person, story, table}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.codes.${key}`, options);
	const appFiles = useAppFiles(story);
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	const samePins = duplicates(table.people.map(p => p.pin));
	const sameIds = duplicates(table.people.map(p => p.id));
	const usedCodes = usedCodesOf(table);

	return (
		<>
			<TextField hint={l('idHint')} label={l('id')} onChange={id => onChange({id})} value={person.id} />
			{sameIds.includes(person.id.trim()) && <div className="signaly-notice">{l('sameIdHere')}</div>}
			<TextField hint={l('pinHint')} label={l('pin')} onChange={pin => onChange({pin: pin.trim()})} value={person.pin} />
			{person.pin !== '' && !/^\d{3}$/.test(person.pin) && <div className="signaly-notice">{l('pinNot3')}</div>}
			{samePins.includes(person.pin.trim()) && <div className="signaly-notice">{l('samePinHere')}</div>}
			<TextField
				hint={l('varHint')}
				label={l('variable')}
				onChange={v => onChange({variable: v.trim().replace(/^\$/, '')})}
				value={person.variable}
			/>
			{person.variable !== '' && !variables.some(v => v.name === person.variable) && (
				<div className="signaly-field-hint">{l('varNew', {name: person.variable})}</div>
			)}
			{person.phone && !parseObject(person.phone) ? (
				<div className="signaly-notice">{t('signaly.phone.badPhone')}</div>
			) : (
				<PhonePersonForm
					data={parseObject(person.phone)}
					files={appFiles.files}
					num={person.id}
					onChange={data => onChange({phone: data ? jsonText(data) : undefined})}
					usedCodes={usedCodes}
				/>
			)}
		</>
	);
};

export const CodeTextsForm: React.FC<{onChange: (patch: Partial<CodeTexts>) => void; texts: CodeTexts}> = ({onChange, texts}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.codes.${key}`, options);

	return (
		<>
			{textKeys.map(key => (
				<TextField
					hint={l(`textHints.${key}`)}
					key={key}
					label={l(`texts.${key}`)}
					onChange={value => onChange({[key]: value})}
					value={texts[key]}
				/>
			))}
		</>
	);
};
