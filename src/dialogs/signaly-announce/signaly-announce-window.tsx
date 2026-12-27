// «Twine СИГНАЛЫ 2», экспресс Т23 (06, 192, 249, 367, 372, 550, 884, 888): окно «Объявления» — слева список, справа выбранное: когда, что
// звучит и видно, что с музыкой, таймер. Хранится в экране «Объявления» (signaly-announce.ts); до «Сохранить» ничего не пишется.

import {IconArrowDown, IconArrowUp} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story, updatePassage, useStoriesContext} from '../../store/stories';
import {
	Announce,
	announceGapDefault,
	announcePassageName,
	announceProblems,
	announceTag,
	newAnnounce,
	readAnnounceGap,
	readAnnounces,
	renameAnnounces,
	writeAnnounces
} from '../../util/signaly/signaly-announce';
import {engineVersionIn, withEngine} from '../../util/signaly/signaly-appearance';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {RangeField} from '../signaly-appearance/signaly-appearance-fields';
import {AnnounceForm} from './signaly-announce-form';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
import '../signaly-appearance/signaly-appearance.css';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-sounds/signaly-sounds.css';
import '../passage-edit/signaly-format-toolbar.css';

export const SignalyAnnounceWindow: React.FC<{onClose: () => void; story: Story}> = ({onClose, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.announce.${key}`, options);
	const {dispatch, stories} = useStoriesContext();
	const passage = story.passages.find(p => p.tags.includes(announceTag)) ?? story.passages.find(p => p.name === announcePassageName);
	const [rows, setRows] = React.useState<Announce[]>(() => readAnnounces(passage?.text ?? ''));
	/** Имя, под которым объявление записано в истории, — чтобы переименовать и в действиях; у новых его нет. */
	const was = React.useRef(new WeakMap<Announce, string>());
	const [gap, setGap] = React.useState(() => readAnnounceGap(passage?.text ?? ''));
	const [selected, setSelected] = React.useState(0);
	const [saved, setSaved] = React.useState(true);
	const row = rows[selected];
	const found = announceProblems(rows, gap);
	const errors = [...(found.emptyName ? [l('problems.emptyName')] : []), ...(found.duplicates.length ? [l('problems.duplicates', {names: found.duplicates.join(', ')})] : [])];
	const warnings = [
		...(found.noStart.length ? [l('problems.noStart', {names: found.noStart.join(', ')})] : []),
		...(found.silent.length ? [l('problems.silent', {names: found.silent.join(', ')})] : []),
		...(found.noLine.length ? [l('problems.noLine', {names: found.noLine.join(', ')})] : [])
	];

	function change(next: Announce[]) {
		setRows(next);
		setSaved(false);
	}
	const set = (patch: Partial<Announce>) => change(
			rows.map((a, i) => {
				if (i !== selected) {
					return a;
				}

				const next = {...a, ...patch};

				was.current.set(next, was.current.get(a) ?? a.name);
				return next;
			})
		);
	const move = (by: number) => {
		const next = rows.slice();

		next.splice(selected + by, 0, next.splice(selected, 1)[0]);
		change(next);
		setSelected(selected + by);
	};

	function save() {
		const text = writeAnnounces(passage?.text ?? '', rows, gap);

		if (engineVersionIn(story.script) < signalyEngineVersion) {
			saveStoryWithUpgrade(dispatch, stories, story, {script: withEngine(story.script), stylesheet: story.stylesheet});
		}
		if (passage) {
			dispatch(updatePassage(story, passage, {text, tags: passage.tags.includes(announceTag) ? passage.tags : [...passage.tags, announceTag]}));
		} else {
			dispatch({
				type: 'createPassage',
				storyId: story.id,
				props: {name: announcePassageName, story: story.id, tags: [announceTag], text, ...freeSpot(story.passages)}
			});
		}

		const names = new Map(rows.filter(a => was.current.has(a) && was.current.get(a) !== a.name).map(a => [was.current.get(a)!, a.name]));

		// Прежнее имя ещё занято другим объявлением — действия относятся к нему.
		rows.forEach(a => names.delete(a.name));
		if (names.size) {
			story.passages.forEach(p => {
				const next = p === passage ? p.text : renameAnnounces(p.text, names);

				if (next !== p.text) {
					dispatch(updatePassage(story, p, {text: next}));
				}
			});
			rows.forEach(a => was.current.delete(a));
		}
		setSaved(true);
	}
	function close() {
		if (saved || window.confirm(t('signaly.appearance.confirmClose'))) {
			onClose();
		}
	}

	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();

		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	return (
		<div aria-label={l('title')} aria-modal="true" className="signaly-appearance-window signaly-sounds-window signaly-announce-window" role="dialog">
			<header className="signaly-appearance-header">
				<h2>
					{l('title')} — {story.name}
				</h2>
				<span className="signaly-appearance-status">{saved ? t('signaly.appearance.saved') : t('signaly.appearance.unsaved')}</span>
				<button className="signaly-button primary" disabled={saved || errors.length > 0} onClick={save} type="button">
					{t('signaly.appearance.save')}
				</button>
				<button className="signaly-button" onClick={close} type="button">
					{t('common.close')}
				</button>
			</header>
			<div className="signaly-appearance-body signaly-sounds-body">
				<div className="signaly-appearance-settings">
					<p className="signaly-field-hint">{l('intro')}</p>
					<RangeField
						hint={l('gapHint')}
						label={l('gap')}
						max={60}
						min={0}
						onChange={minutes => {
							setGap(minutes);
							setSaved(false);
						}}
						unit={l('gapUnit')}
						value={gap}
					/>
					{gap !== announceGapDefault && <p className="signaly-field-hint">{l('gapUsual', {n: announceGapDefault})}</p>}
					<div className="signaly-kinds-list">
						{rows.map((a, i) => (
							<button aria-pressed={i === selected} className="signaly-kinds-item" key={i} onClick={() => setSelected(i)} type="button">
								{a.name || l('noName')}
								<span className="signaly-sound-file">{l(`starts.${a.start}`)}</span>
							</button>
						))}
					</div>
					<div className="signaly-sound-actions">
						<button
							className="signaly-button"
							onClick={() => {
								change([...rows, newAnnounce(l('newName', {n: rows.length + 1}))]);
								setSelected(rows.length);
							}}
							type="button"
						>
							{l('add')}
						</button>
						<IconButton disabled={!row || selected === 0} icon={<IconArrowUp />} iconOnly label={t('signaly.logic.up')} onClick={() => move(-1)} />
						<IconButton disabled={!row || selected === rows.length - 1} icon={<IconArrowDown />} iconOnly label={t('signaly.logic.down')} onClick={() => move(1)} />
						<button
							className="signaly-button"
							disabled={!row}
							onClick={() => {
								if (window.confirm(l('confirmDelete', {name: row.name}))) {
									change(rows.filter((_, i) => i !== selected));
									setSelected(Math.max(0, selected - 1));
								}
							}}
							type="button"
						>
							{l('delete')}
						</button>
					</div>
				</div>
				<div className="signaly-sounds-editor">
					{[...errors, ...warnings].map(p => (
						<div className="signaly-notice" key={p}>
							{p}
						</div>
					))}
					{!row && <p className="signaly-field-hint">{l('none')}</p>}
					{row && <AnnounceForm gap={gap} row={row} set={set} story={story} />}
				</div>
			</div>
		</div>
	);
};
