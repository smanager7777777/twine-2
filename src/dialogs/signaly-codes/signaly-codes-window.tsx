// «Twine СИГНАЛЫ»: окно «Коды» — общая таблица кодов игры (шаг 3.4, ответы
// автора 1А–6А). Вкладки «Коды» (код, подпись, кто может ввести, одноразовый,
// действия, ответ, переход), «Сотрудники» (номер или имя, личный код,
// переменная прогресса) и «Тексты ошибок». Таблица хранится в пассаже «Коды» с
// тегом sg-codes (signaly-codes.ts). Ничего не записывается в историю до
// «Сохранить».

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story, updatePassage, useStoriesContext} from '../../store/stories';
import {engineVersionIn, withEngine} from '../../util/signaly/signaly-appearance';
import {
	CodeTable,
	codesPassageName,
	codesTag,
	newEntry,
	newPerson,
	readCodes,
	TableCode,
	writeCodes
} from '../../util/signaly/signaly-codes';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {ChoiceField} from '../signaly-appearance/signaly-appearance-fields';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
import '../signaly-appearance/signaly-appearance.css';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-sounds/signaly-sounds.css';
import '../passage-edit/signaly-format-toolbar.css';
import '../signaly-keys/signaly-keys.css';
import '../signaly-app/signaly-app.css';
import {appRefs, parseObject} from '../../util/signaly/signaly-app-model';
import {AppRefsContext} from '../signaly-app/signaly-app-fields';
import {CodeForm, codeProblems, CodeTextsForm, PersonForm, withoutPerson, withPerson} from './signaly-code-form';

export interface SignalyCodesWindowProps {
	onClose: () => void;
	story: Story;
}

type Tab = 'codes' | 'people' | 'texts';
/** Фильтр списка кодов по метке «ДЕШИФРАТОР» (ответ 2А). */
type Filter = 'all' | 'decoder' | 'other';

/** Экраны, где поле кода проверяет по общей таблице. */
function fieldsWithTable(story: Story) {
	return story.passages
		.filter(p => /<<sg-code(?=[\s>])[^>]*?\stable(?=[\s>])/.test(p.text))
		.map(p => p.name)
		.sort();
}

export const SignalyCodesWindow: React.FC<SignalyCodesWindowProps> = props => {
	const {onClose, story} = props;
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.codes.${key}`, options);
	const {dispatch, stories} = useStoriesContext();
	const codesPassage =
		story.passages.find(p => p.tags.includes(codesTag)) ?? story.passages.find(p => p.name === codesPassageName);
	const [table, setTable] = React.useState<CodeTable>(() => readCodes(codesPassage?.text ?? ''));
	const [tab, setTab] = React.useState<Tab>('codes');
	const [selected, setSelected] = React.useState({codes: 0, people: 0});
	const [filter, setFilter] = React.useState<Filter>('all');
	const [saved, setSaved] = React.useState(true);
	const refs = React.useMemo(() => appRefs(story.passages, table), [story.passages, table]);
	const fields = React.useMemo(() => fieldsWithTable(story), [story]);

	function change(next: CodeTable) {
		setTable(next);
		setSaved(false);
	}

	const entry = table.codes[selected.codes];
	const person = table.people[selected.people];
	const setEntry = (patch: Partial<TableCode>) =>
		change({...table, codes: table.codes.map((c, i) => (i === selected.codes ? {...c, ...patch, raw: undefined} : c))});

	/* ----- Проверки ----- */

	const problems = codeProblems(table, t);

	/* ----- Сохранить ----- */

	function save() {
		const text = writeCodes(codesPassage?.text ?? '', table);
		// Движок — версии с общей таблицей кодов.
		const script = engineVersionIn(story.script) < signalyEngineVersion ? withEngine(story.script) : story.script;

		if (script !== story.script) {
			saveStoryWithUpgrade(dispatch, stories, story, {script});
		}
		if (codesPassage) {
			const tags = codesPassage.tags.includes(codesTag) ? codesPassage.tags : [...codesPassage.tags, codesTag];

			if (text !== codesPassage.text || tags !== codesPassage.tags) {
				dispatch(updatePassage(story, codesPassage, {text, tags}));
			}
		} else {
			dispatch({
				type: 'createPassage',
				storyId: story.id,
				props: {name: codesPassageName, story: story.id, tags: [codesTag], text, ...freeSpot(story.passages)}
			});
		}
		setSaved(true);
	}

	function close() {
		if (saved || window.confirm(t('signaly.appearance.confirmClose'))) {
			onClose();
		}
	}

	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				close();
			}
		};

		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	function add() {
		if (tab === 'codes') {
			change({...table, codes: [...table.codes, {...newEntry(), decoder: filter === 'decoder'}]});
			setSelected({...selected, codes: table.codes.length});
		} else if (tab === 'people') {
			change({...table, people: [...table.people, newPerson(table.people)]});
			setSelected({...selected, people: table.people.length});
		}
	}

	function remove() {
		if (tab === 'codes' && entry && window.confirm(l('confirmDeleteCode', {code: entry.code || '—'}))) {
			change({...table, codes: table.codes.filter((_, i) => i !== selected.codes)});
			setSelected({...selected, codes: 0});
		} else if (tab === 'people' && person && window.confirm(l('confirmDeletePerson', {id: person.id || '—'}))) {
			change(withoutPerson(table, selected.people));
			setSelected({...selected, people: 0});
		}
	}

	const items =
		tab === 'codes'
			? table.codes.map(c => (
					<>
						<span className="signaly-keys-item-combo">
							{c.code || (c.where && parseObject(c.phone)?.voice ? `🎙 ${parseObject(c.phone)!.voice}` : '—')}
						</span>
						{c.label}
						{c.decoder && <span className="signaly-sound-file">{l('decoder')}</span>}
						{c.where && <span className="signaly-sound-file">{l(c.where === 'phone' ? 'phoneOnly' : 'phoneBoth')}</span>}
						{c.once && <span className="signaly-sound-file">{l(c.once === 'all' ? 'onceShortAll' : 'onceShortEach')}</span>}
					</>
			  ))
			: tab === 'people'
			? table.people.map(p => (
					<>
						<span className="signaly-keys-item-combo">{p.pin || '—'}</span>
						{p.id}
						{p.phone && parseObject(p.phone)?.name ? ` ${parseObject(p.phone)!.name}` : ''}
						{p.variable && <span className="signaly-sound-file">${p.variable}</span>}
						{p.phone && <span className="signaly-sound-file">{l('personPhone')}</span>}
					</>
			  ))
			: [];
	const index = tab === 'people' ? selected.people : selected.codes;
	// Строки списка с учётом фильтра; i — настоящий номер в таблице.
	const shown = items
		.map((item, i) => ({item, i}))
		.filter(({i}) => tab !== 'codes' || filter === 'all' || table.codes[i].decoder === (filter === 'decoder'));

	function chooseFilter(value: Filter) {
		const fits = (c?: TableCode) => value === 'all' || c?.decoder === (value === 'decoder');
		const first = table.codes.findIndex(c => fits(c));

		setFilter(value);
		if (!fits(table.codes[selected.codes]) && first !== -1) {
			setSelected({...selected, codes: first});
		}
	}

	return (
		<div aria-label={l('title')} aria-modal="true" className="signaly-appearance-window signaly-sounds-window" role="dialog">
			<header className="signaly-appearance-header">
				<h2>
					{l('title')} — {story.name}
				</h2>
				<span className="signaly-appearance-status">
					{saved ? t('signaly.appearance.saved') : t('signaly.appearance.unsaved')}
				</span>
				<button className="signaly-button primary" disabled={saved || problems.length > 0} onClick={save} type="button">
					{t('signaly.appearance.save')}
				</button>
				<button className="signaly-button" onClick={close} type="button">
					{t('common.close')}
				</button>
			</header>
			<div className="signaly-appearance-body signaly-sounds-body">
				<div className="signaly-appearance-settings">
					<div className="signaly-tabs" role="tablist">
						{(['codes', 'people', 'texts'] as const).map(name => (
							<button
								aria-selected={tab === name}
								className="signaly-tab"
								key={name}
								onClick={() => setTab(name)}
								role="tab"
								type="button"
							>
								{l(`tabs.${name}`)}
							</button>
						))}
					</div>
					<p className="signaly-field-hint">{l(`intro.${tab}`)}</p>
					{tab !== 'texts' && (
						<>
							{tab === 'codes' && (
								<ChoiceField
									label={l('filter')}
									onChange={value => chooseFilter(value as Filter)}
									options={[
										{label: l('filterAll'), value: 'all'},
										{label: l('decoder'), value: 'decoder'},
										{label: l('filterOther'), value: 'other'}
									]}
									value={filter}
								/>
							)}
							<div className="signaly-kinds-list">
								{shown.map(({item, i}) => (
									<button
										aria-pressed={i === index}
										className="signaly-kinds-item"
										key={i}
										onClick={() => {
											setSelected({...selected, [tab]: i});
														}}
										type="button"
									>
										{item}
									</button>
								))}
							</div>
							<div className="signaly-sound-actions">
								<button className="signaly-button" onClick={add} type="button">
									{l(`add.${tab}`)}
								</button>
								<button
									className="signaly-button"
									disabled={tab === 'codes' ? !entry : !person}
									onClick={remove}
									type="button"
								>
									{l('delete')}
								</button>
							</div>
						</>
					)}
					<p className="signaly-field-hint">{l('where', {name: codesPassage?.name ?? codesPassageName})}</p>
					<p className="signaly-field-hint">
						{fields.length ? l('fields', {list: fields.join(', ')}) : l('noFields')}
					</p>
				</div>
				<div className="signaly-sounds-editor">
					{problems.map(p => (
						<div className="signaly-notice" key={p}>
							{p}
						</div>
					))}
					<AppRefsContext.Provider value={refs}>
						{tab === 'texts' ? (
							<CodeTextsForm onChange={patch => change({...table, texts: {...table.texts, ...patch}})} texts={table.texts} />
						) : tab === 'codes' ? (
							entry ? (
								<CodeForm entry={entry} index={selected.codes} onChange={setEntry} story={story} table={table} />
							) : (
								<p className="signaly-field-hint">{l('emptyCodes')}</p>
							)
						) : person ? (
							<PersonForm onChange={patch => change(withPerson(table, selected.people, patch))} person={person} story={story} table={table} />
						) : (
							<p className="signaly-field-hint">{l('emptyPeople')}</p>
						)}
					</AppRefsContext.Provider>
				</div>
			</div>
		</div>
	);
};
