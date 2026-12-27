// «Twine СИГНАЛЫ 2» и конструктор: карточки окна «Задания» — «Назначение и влияние», «Сроки» — и ошибки заданий.
// Вынесены из signaly-tasks-window.tsx (Конструктор-07): формы у обеих программ одни.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {AppGame} from '../../util/signaly/signaly-app';
import {
	dayProblems,
	defaultFileMins,
	defaultTaskMins,
	fileMinsOf,
	infCfg,
	influenceKeys,
	normTaskMins,
	taskMinsOf,
	taskProblems,
	withTaskMins
} from '../../util/signaly/signaly-app-tasks';
import {NumField} from '../signaly-app/signaly-app-fields';
import {ChoiceField} from '../signaly-appearance/signaly-appearance-fields';

/** Общее у заданий, кроме самого списка: поля пакета с теми же именами. */
export interface BossPart {
	taskBoss?: string;
	influence?: AppGame;
	ideo?: AppGame;
	taskMins?: AppGame;
	fileMins?: AppGame;
}

export type TaskProblem = {level: 'error' | 'warn'; text: string};

/** Т81-5 а: ошибки заданий — как «Проверка истории» (taskProblems, dayProblems), но по тому, что в окне. */
export function taskProblemMap(whole: AppGame): {defs: Record<string, number>; problems: Record<string, TaskProblem[]>} {
	const out: Record<string, TaskProblem[]> = {};
	const game = withTaskMins(whole);
	const add = (level: 'error' | 'warn') => (text: string, id?: string) => {
		if (id) {
			(out[id] = out[id] ?? []).push({level, text});
		}
	};

	taskProblems(game, add('error'), add('warn'));
	dayProblems(game, (text, ref) => add('error')(text, ref?.task), (text, ref) => add('warn')(text, ref?.task));
	// Т87-1 б: у задания в цепочке срок — свой, позже срока главы
	return {problems: out, defs: Object.fromEntries((game.tasks as AppGame[]).map(t => [String(t.id), Number(t.openDef) || 0]))};
}

export const BossCard: React.FC<{accounts: Array<{id: string; name: string}>; boss: BossPart; onChange: (patch: BossPart) => void}> = ({accounts, boss, onChange}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.tasksWindow.${key}`, options);
	const inf = infCfg(boss);

	return (
		<fieldset className="signaly-block-row signaly-tasks-boss">
			<legend>{l('boss')}</legend>
			<ChoiceField
				hint={l('bossHint')}
				label={l('taskBoss')}
				onChange={taskBoss => onChange({taskBoss})}
				options={[
					{label: l('bossNone'), value: ''},
					...accounts.map(a => ({label: String(a.name || '?'), value: String(a.id)})),
					...(boss.taskBoss && !accounts.some(a => String(a.id) === boss.taskBoss) ? [{label: l('bossGone'), value: String(boss.taskBoss)}] : [])
				]}
				value={String(boss.taskBoss ?? '')}
			/>
			<div className="signaly-tasks-inf">
				{influenceKeys.map(key => (
					<NumField
						hint={l(`infHint.${key}`)}
						key={key}
						label={l(`inf.${key}`)}
						max={key === 'share' ? 100 : undefined}
						min={key === 'top' ? 1 : 0}
						onChange={v => onChange({influence: {...inf, [key]: v}})}
						value={inf[key]}
					/>
				))}
			</div>
			<p className="signaly-field-hint">{l('infNote')}</p>
		</fieldset>
	);
};

export const MinsCard: React.FC<{boss: BossPart; chapters: number[]; onChange: (patch: BossPart) => void}> = ({boss, chapters, onChange}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.tasksWindow.${key}`, options);
	const mins = taskMinsOf(boss);
	const fileMins = fileMinsOf(boss);

	return (
		<fieldset className="signaly-block-row signaly-tasks-mins">
			<legend>{l('mins')}</legend>
			<p className="signaly-field-hint">{l('minsHint')}</p>
			{chapters.map(n => (
				<NumField
					key={n}
					label={l('minsChapter', {n})}
					min={0}
					onChange={v => onChange({taskMins: normTaskMins({...mins, [n]: v})})}
					value={mins[String(n)] ?? 0}
				/>
			))}
			<p className="signaly-field-hint">{l('fileMinsHint')}</p>
			{chapters.map(n => (
				<NumField
					key={n}
					label={l('fileMinsChapter', {n})}
					min={0}
					onChange={v => onChange({fileMins: normTaskMins({...fileMins, [n]: v})})}
					value={fileMins[String(n)] ?? 0}
				/>
			))}
			<button className="signaly-button" onClick={() => onChange({taskMins: {...defaultTaskMins}, fileMins: {...defaultFileMins}})} type="button">
				{l('minsDefault')}
			</button>
		</fieldset>
	);
};
