// Конструктор СИГНАЛЫ (КН-07): действия и условия телефона — фразами. Программа, которая умеет сказать словами, что
// делает действие, даёт сюда свои функции — тогда AppActions и WhenList показывают строку-фразу, а форма открывается
// щелчком. Twine их не даёт: там формы раскрыты, как раньше.

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';

export interface PhoneWords {
	/** Что сделать и кому; self — есть «тот, кто ввёл код». */
	action: (a: AppGame, self: boolean) => {what: string; whom: string};
	/** «Тот, кто ввёл код» — своими словами: у задания это тот, чьё оно. */
	self: string;
	/** «Давление» не меньше 1 за последние 10 мин. */
	when: (w: AppGame) => string;
}

export const PhoneWordsContext = React.createContext<PhoneWords | undefined>(undefined);

/** Название общей переменной в списках: с «$имя» — только там, где пишут код (Twine). */
export function useVarLabel() {
	const words = React.useContext(PhoneWordsContext);

	return (v: {label?: string; name: string}) => (words ? v.label || v.name : `${v.label || v.name} ($${v.name})`);
}

/** Поле с разметкой телефона (Конструктор-08): слова так, как их увидит игрок. В Twine его нет — там обычное поле. */
export const PhoneRichContext = React.createContext<React.ComponentType<{hint?: string; label: string; onChange: (value: string) => void; value: string}> | undefined>(undefined);
