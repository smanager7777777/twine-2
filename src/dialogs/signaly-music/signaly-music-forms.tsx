// «Twine СИГНАЛЫ»: настройки одного трека и общие настройки музыки (шаг 7.1).
// Конструктор-09: вынесены из окна «Музыка» — те же формы стоят в окне конструктора.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story} from '../../store/stories';
import {writeExpr} from '../../util/signaly/signaly-logic';
import {MusicCatalog, MusicSection, MusicSettings, MusicTrack} from '../../util/signaly/signaly-music';
import {radioTag, readRadios} from '../../util/signaly/signaly-radio';
import {needsReverse} from '../../util/signaly/signaly-reverse';
import {newsConds} from '../../util/signaly/signaly-ticker';
import {knownVariables} from '../../util/signaly/signaly-variables';
import {useLists} from '../passage-edit/signaly-block-panel';
import {CondField, CondListsContext, CondRows, useCondLists} from '../passage-edit/signaly-logic-form';
import {CheckField, ChoiceField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {pendingTemplateMusic} from '../signaly-upgrade';
import {SstvShowPick} from './signaly-sstv-show';

/** Трек: файл, условие, предзвук; у «Эфира» и «Помех» — ещё ширина и куда попадает. */
export const TrackForm: React.FC<{
	catalog: MusicCatalog;
	section: MusicSection;
	set: (patch: Partial<MusicTrack>) => void;
	story: Story;
	track: MusicTrack;
}> = ({catalog, section, set, story, track}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.music.${key}`, options);
	const {media} = useLists(story);
	const condLists = useCondLists(story);
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	const reversing = React.useMemo(
		() => needsReverse(readRadios(story.passages.find(p => p.tags.includes(radioTag))?.text ?? (pendingTemplateMusic(story)?.radio || ''))),
		[story]
	);
	const radioFolders = catalog.folders.filter(f => f.section === 'radio').map(f => f.name);
	const s = t('signaly.appearance.units.seconds');
	const parsed = newsConds(track.when);
	const air = section === 'air';
	const jam = section === 'jam';
	const audioChoice = (label: string, value: string, onChange: (v: string) => void, none?: string) => (
		<ChoiceField
			hint={media.audio.length === 0 ? t('signaly.blocks.noFiles') : undefined}
			label={label}
			onChange={onChange}
			options={[
				...(none !== undefined ? [{label: none, value: ''}] : []),
				...[...new Set([value, ...media.audio])].filter(Boolean).map(f => ({label: f, value: f}))
			]}
			value={value}
		/>
	);

	return (
		<>
			<TextField label={l('trackName')} onChange={name => set({name})} value={track.name} />
			{audioChoice(l('file'), track.src, src => set({src}), l('chooseFile'))}
			{/* Сессия 41 (Т32-3 А): своя картинка в окне декодера вместо расшифрованной. */}
			{track.src !== '' && <SstvShowPick src={track.src} story={story} />}
			<RangeField hint={l('gainHint')} label={l('gain')} max={100} min={1} onChange={gain => set({gain})} unit="%" value={track.gain} />
			{jam && (
				<RangeField
					hint={l('jamWidthHint')}
					label={l('width')}
					max={10}
					min={0.1}
					onChange={width => set({width})}
					step={0.1}
					unit={l('mhz')}
					value={track.width}
				/>
			)}
			{air && (
				<>
					<ChoiceField
						hint={l('toHint')}
						label={l('to')}
						onChange={to => set({to})}
						options={[
							{label: l('toNone'), value: ''},
							...[...new Set([...radioFolders, ...(track.to ? [track.to] : [])])].map(name => ({label: name, value: name}))
						]}
						value={track.to}
					/>
					<RangeField
						hint={l('widthHint')}
						label={l('width')}
						max={10}
						min={0.1}
						onChange={width => set({width})}
						step={0.1}
						unit={l('mhz')}
						value={track.width}
					/>
					{track.to !== '' && <TextField hint={l('textHint')} label={l('text')} onChange={text => set({text})} value={track.text} />}
				</>
			)}
			<h4 className="signaly-block-subtitle">{air ? l('whenAir') : jam ? l('whenJam') : l('when')}</h4>
			<CondField expr={track.when} label="" lists={condLists} onChange={when => set({when})} variables={variables}>
				{parsed ? (
					<CondListsContext.Provider value={condLists}>
						<div className="signaly-field-hint">{l('whenHint')}</div>
						<CondRows
							conds={parsed.conds}
							join={parsed.join}
							onChange={(conds, join) => set({when: writeExpr(conds, join)})}
							variables={variables}
						/>
					</CondListsContext.Provider>
				) : (
					<TextField label={t('signaly.logic.cond.expr')} onChange={when => set({when})} value={track.when} />
				)}
			</CondField>
			{reversing && section !== 'ambient' && (!air || track.to !== '') && (
				<ChoiceField
					hint={l('reverseHint')}
					label={l('reverse')}
					onChange={reverse => set({reverse})}
					options={[
						{label: l('reverseAuto'), value: ''},
						...[...new Set([track.reverse, ...media.audio])].filter(Boolean).map(f => ({label: f, value: f}))
					]}
					value={track.reverse}
				/>
			)}
			{!air && (
				<CheckField
					hint={l('preHint')}
					label={l('pre')}
					onChange={on => set(on ? {pre: media.audio[0] ?? 'media/audio/'} : {pre: ''})}
					value={track.pre !== ''}
				/>
			)}
			{!air && track.pre !== '' && (
				<>
					{audioChoice(l('preFile'), track.pre, pre => set({pre}))}
					<RangeField label={l('wait')} max={30} min={0} onChange={wait => set({wait})} step={0.5} unit={s} value={track.wait} />
					<RangeField label={l('tail')} max={30} min={0} onChange={tail => set({tail})} step={0.5} unit={s} value={track.tail} />
					<RangeField label={l('preVolume')} max={100} min={0} onChange={preVolume => set({preVolume})} unit="%" value={track.preVolume} />
				</>
			)}
			{!air && (
				<CheckField
					hint={l('startHint')}
					label={l('start')}
					onChange={on => set({start: on ? catalog.settings.volume : undefined})}
					value={track.start !== undefined}
				/>
			)}
			{!air && track.start !== undefined && (
				<RangeField label={l('startVolume')} max={99} min={0} onChange={start => set({start})} unit="" value={track.start} />
			)}
		</>
	);
};

/** Общее: громкость в начале игры, «АВТО», голосование телефонами. */
export const MusicSettingsForm: React.FC<{catalog: MusicCatalog; set: (patch: Partial<MusicSettings>) => void}> = ({catalog, set}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.music.${key}`, options);
	const s = t('signaly.appearance.units.seconds');

	return (
		<>
			<RangeField
				hint={l('volumeHint')}
				label={l('volume')}
				max={99}
				min={0}
				onChange={volume => set({volume})}
				unit=""
				value={catalog.settings.volume}
			/>
			<RangeField
				hint={l('spinHint')}
				label={l('spin')}
				max={5}
				min={0}
				onChange={spin => set({spin})}
				step={0.1}
				unit={s}
				value={catalog.settings.spin}
			/>
			<CheckField
				hint={l('autoHint')}
				label={l('auto')}
				onChange={auto => set({auto})}
				value={catalog.settings.auto}
			/>
			{/* Экспресс Т25 (06, 525, 885): голосование телефонами по окончании плейлиста. */}
			<RangeField
				hint={l('voteHint')}
				label={l('vote')}
				max={6}
				min={0}
				onChange={v => set({vote: v === 1 ? 2 : v})}
				unit=""
				value={catalog.settings.vote ?? 0}
			/>
			{(catalog.settings.vote ?? 0) > 0 && (
				<>
					{!catalog.settings.auto && <div className="signaly-notice">{l('voteAuto')}</div>}
					{catalog.folders.filter(f => f.section === 'ambient' && f.tracks.length).length < 3 && <div className="signaly-notice">{l('voteFew')}</div>}
					<RangeField
						label={l('voteSec')}
						max={120}
						min={5}
						onChange={voteSec => set({voteSec})}
						unit={s}
						value={catalog.settings.voteSec ?? 30}
					/>
					<TextField label={l('voteTitle')} onChange={voteTitle => set({voteTitle})} value={catalog.settings.voteTitle ?? 'МУЗЫКА'} />
					<TextField hint={l('voteChHint')} label={l('voteCh')} onChange={voteCh => set({voteCh})} value={catalog.settings.voteCh ?? ''} />
				</>
			)}
		</>
	);
};
