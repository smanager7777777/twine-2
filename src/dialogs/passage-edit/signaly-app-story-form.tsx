// «Twine СИГНАЛЫ», Терминал-02 (блок К2 плана claude/21): часть формы «Блок приложения» — «Сюжетный файл».
// Поля — как у сюжетного файла приложения (П32–П33): запись того же текста, вспышка (видео перед первым
// чтением), «Прочтено» через N с, действия после «Прочтено» и их задержка, пара «М» (только по полю),
// ожидаемая минута главы. Всё пишется в слово more первой строки <<app-block …>> (signaly-app-story.ts).
// Терминал-07 (06, 833): отметка публикации «ОпубМож» / «ОпубСраз» / снята (pub); у любого блока — «объявление цикла»
// и «редакция того же» (cycle, revOf; П45 — app/05, П-131) — NewsFields.
// Терминал-08 (06, 860 — меняет 838; 836): «Раздел» (docSec — номер 1…9, пусто — по умолчанию; названия — вкладка
// «Сюжетные файлы») и «Имя на экранах» (showName; без номера персонажа, с датой в мире игры) — для терминала и
// телефонов; у искажённого файла — подсказка 836.

import * as React from 'react';
import {Story} from '../../store/stories';
import {appSettingsName, readSettings} from '../../util/signaly/signaly-app';
import {BlockHead} from '../../util/signaly/signaly-app-model';
import {defaultDocSec, docSecNames, docSecOrder, headMore, looksLikeM, mBase, normStoryBlock, revOfOptions, storyToggle, withHeadMore, worldDays} from '../../util/signaly/signaly-app-story';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AppActions, AppRefsContext, NumField, usePhoneL} from '../signaly-app/signaly-app-fields';
import {TabletFields} from '../signaly-app/signaly-app-late-fields';
import {AppMediaPick} from '../signaly-app/signaly-app-media-pick';

/** «Кому» совпадает (порядок не важен; пусто — у всех). */
const sameWho = (a: string[], b: string[]) => a.length === b.length && a.every(x => b.includes(x));

export const StoryFileFields: React.FC<{
	head: BlockHead;
	story: Story;
	/** Название блока (из названия пассажа) — для подсказки о файле «М». */
	title: string;
	write: (head: BlockHead) => void;
}> = ({head, story, title, write}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const more = headMore(head);
	const s = normStoryBlock(more);
	const set = (patch: Record<string, unknown>) => write(withHeadMore(head, patch));
	const pairName = refs.blocks.find(b => b.id === s.mOf)?.name;
	// Т49-2 б: в списке пары — только сюжетные файлы с теми же «кому» (у «М» — только владелец, 198).
	const pairs = refs.blocks.filter(b => b.id !== head.id && b.story && sameWho(b.who ?? [], head.who));
	const pairOther = s.mOf && pairName && !pairs.some(b => b.id === s.mOf);
	const stray = !s.story && (s.audio || s.flash || s.readActions.length > 0);
	// названия разделов — из пассажа «Приложение» (game.story.docSecNames)
	const secNames = docSecNames(readSettings(story.passages.find(p => p.name === appSettingsName)?.text ?? '').game.story);

	return (
		<div className="signaly-app-story-file">
			<h5 className="signaly-block-subtitle">{l('storyFile.title')}</h5>
			<CheckField hint={l('storyFile.onHint')} label={l('storyFile.on')} onChange={on => write(withHeadMore(on ? {...head, share: false} : head, storyToggle(more, on)))} value={s.story} />
			{stray && <div className="signaly-notice">{l('storyFile.stray')}</div>}
			{s.story && (
				<>
					{head.share && <div className="signaly-notice">{l('storyFile.noShare')}</div>}
					<AppMediaPick
						hint={l('storyFile.audioHint')}
						label={l('storyFile.audio')}
						onChange={audio => set({audio: audio || undefined})}
						story={story}
						type="audio"
						value={s.audio}
					/>
					{/* Терминал-06 (Т63-1 а; 06, 828): запись — на ползунке «Тихий» (шёпот), а не «Текст». */}
					{s.audio && (
						<CheckField hint={l('storyFile.audioQuietHint')} label={l('storyFile.audioQuiet')} onChange={q => set({audioQuiet: q || undefined})} value={s.audioQuiet === true} />
					)}
					<AppMediaPick
						hint={l('storyFile.flashHint')}
						label={l('storyFile.flash')}
						onChange={flash => set({flash: flash || undefined})}
						story={story}
						type="video"
						value={s.flash}
					/>
					<NumField
						hint={l('storyFile.readSecHint')}
						label={l('storyFile.readSec')}
						max={3600}
						onChange={v => set({readSec: Math.round(v)})}
						value={s.readSec}
					/>
					<div className="signaly-field">
						<div className="signaly-field-label">{l('storyFile.after')}</div>
						<div className="signaly-field-hint">{l('storyFile.afterHint')}</div>
						<AppActions actions={s.readActions} onChange={readActions => set({readActions: readActions.length ? readActions : undefined})} self />
					</div>
					<NumField
						hint={l('storyFile.readDelayHint')}
						label={l('storyFile.readDelay')}
						max={3600}
						onChange={v => set({readDelay: Math.round(v)})}
						value={s.readDelay}
					/>
					<ChoiceField
						hint={l('storyFile.pairHint')}
						label={l('storyFile.pair')}
						onChange={mOf => set({mOf: mOf || undefined})}
						options={[
							{label: l('storyFile.pairNone'), value: ''},
							...pairs.map(b => ({label: b.name, value: b.id})),
							...(pairOther ? [{label: l('storyFile.pairOther', {name: pairName}), value: s.mOf}] : []),
							...(s.mOf && !pairName ? [{label: l('storyFile.pairMissing', {id: s.mOf}), value: s.mOf}] : [])
						]}
						value={s.mOf}
					/>
					{!s.mOf && looksLikeM(title) && refs.blocks.some(b => b.id !== head.id && (b.title ?? '').trim() === mBase(title)) && (
						<div className="signaly-notice">{l('storyFile.pairByName')}</div>
					)}
					{/* Терминал-07 (06, 833): «ОпубМож» по умолчанию, «ОпубСраз», снята; «М» — всегда «ОпубМож». */}
					{s.mOf ? (
						<div className="signaly-field">
							<div className="signaly-field-label">{l('storyFile.pub')}</div>
							<div className="signaly-field-hint">{l('storyFile.pubM')}</div>
						</div>
					) : (
						<ChoiceField
							hint={l(`storyFile.pubHint.${s.pub || 'can'}`)}
							label={l('storyFile.pub')}
							onChange={pub => set({pub: pub === 'now' || pub === 'no' ? pub : undefined})}
							options={[
								{label: l('storyFile.pubCan'), value: ''},
								{label: l('storyFile.pubNow'), value: 'now'},
								{label: l('storyFile.pubNo'), value: 'no'}
							]}
							value={s.pub}
						/>
					)}
					{/* Терминал-08 (06, 860; 838): раздел и имя — одни на терминале и у всех в телефонах. */}
					<ChoiceField
						hint={l('storyFile.secHint')}
						label={l('storyFile.sec')}
						onChange={docSec => set({docSec: Number(docSec) || undefined})}
						options={[
							{label: l('storyFile.secDefault', {sec: secNames[defaultDocSec(more, title) - 1]}), value: ''},
							...docSecOrder.map(n => ({label: `${n}. ${secNames[n - 1]}`, value: String(n)}))
						]}
						value={s.docSec ? String(s.docSec) : ''}
					/>
					<TextField
						hint={l(worldDays(s.showName, title) === null ? 'storyFile.showNameNoDate' : 'storyFile.showNameHint', {title})}
						label={l('storyFile.showName')}
						onChange={v => set({showName: v.trim() ? v : undefined})}
						value={String(more.showName ?? '')}
					/>
					{/* Терминал-11 (Т83-16 а — П-144): что держит «конец дня» персонажа. У выданного до игры не действует. */}
					{head.chapter === 0 ? (
						<div className="signaly-field-hint">{l('storyFile.preHint')}</div>
					) : (
						<>
							<NumField hint={l('storyFile.openMinHint')} label={l('storyFile.openMin')} onChange={v => set({openMin: Math.max(0, v || 0) || undefined})} value={s.openMin} />
							<CheckField label={l('storyFile.opt')} onChange={opt => set({opt: opt || undefined})} value={s.opt} />
						</>
					)}
					{/* Экспресс Т25 (П-163; 06, 695): файл лежит в планшете. */}
					{!s.mOf && head.chapter !== 0 && <TabletFields id={head.id} onChange={tablet => set({tablet})} value={more.tablet} who={head.who} />}
					{/* Экспресс Т21 (П-157; 06, 432): запись может попасть на радио других персонажей. */}
					{!!s.audio && head.chapter !== 0 && <CheckField hint={l('storyFile.airHint')} label={l('storyFile.air')} onChange={air => set({air: air || undefined})} value={s.air} />}
					{head.garble > 0 && <div className="signaly-field-hint">{l('storyFile.garbleHint', {n: head.garble})}</div>}
					<NumField
						hint={l('storyFile.expectMinHint')}
						label={l('storyFile.expectMin')}
						max={1440}
						onChange={v => set({expectMin: Math.round(v) || undefined})}
						value={s.expectMin}
					/>
					<div className="signaly-field-hint">{l('storyFile.folderHint')}</div>
				</>
			)}
		</div>
	);
};

/**
 * Терминал-07 (Т67-3 а, Т67-4 б; app/05, П-131): у любого блока — «объявление цикла» (в НОВОСТЯХ первым, прежнее такое же
 * скрывается) и «редакция того же» (id прежней новости — блока или события; прежняя скрыта). Пишется в слово more.
 */
export const NewsFields: React.FC<{head: BlockHead; write: (head: BlockHead) => void}> = ({head, write}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const s = normStoryBlock(headMore(head));
	const set = (patch: Record<string, unknown>) => write(withHeadMore(head, patch));
	const options = revOfOptions(refs.blocks, refs.notices, head.id);
	const missing = s.revOf && !options.some(o => o.id === s.revOf);

	return (
		<div className="signaly-app-news-fields">
			<h5 className="signaly-block-subtitle">{l('news.title')}</h5>
			<CheckField hint={l('news.cycleHint')} label={l('news.cycle')} onChange={cycle => set({cycle: cycle || undefined})} value={s.cycle} />
			<ChoiceField
				hint={l('news.revOfHint')}
				label={l('news.revOf')}
				onChange={revOf => set({revOf: revOf || undefined})}
				options={[
					{label: l('news.revOfNone'), value: ''},
					...options.map(o => ({label: l(o.kind === 'block' ? 'news.revOfBlock' : 'news.revOfEvent', {name: o.label}), value: o.id})),
					...(missing ? [{label: l('news.revOfMissing', {id: s.revOf}), value: s.revOf}] : [])
				]}
				value={s.revOf}
			/>
		</div>
	);
};
