// Конструктор СИГНАЛЫ (КН-07): место, которое открывают щелчком в «Где используется» и у которого в конструкторе ещё нет
// своего окна, — готовым окном Twine сразу на нужной записи.

import * as React from 'react';
import {createPortal} from 'react-dom';
import type {AppTab} from '../../src/dialogs/signaly-app/signaly-app-tabs';
import {SignalyAppWindow} from '../../src/dialogs/signaly-app/signaly-app-window';
import {SignalyBusyWindow} from '../../src/dialogs/signaly-busy/signaly-busy-window';
import {SignalyKeysWindow} from '../../src/dialogs/signaly-keys/signaly-keys-window';
import {SignalyVariablesWindow} from '../../src/dialogs/signaly-variables/signaly-variables-window';
import {Story} from '../../src/store/stories';
import {Place} from './model/uses';

export type OutPlace = Extract<Place, {kind: 'app' | 'window'}>;

/** Вкладки «Приложения», у которых в конструкторе свои окна: «Файлы», «Предметы», «Отсеки», «Главы», «Вещества». */
export const ownTabs: AppTab[] = ['apps', 'blocks', 'chapters', 'deps', 'res', 'rooms'];

export const PlaceWindow: React.FC<{onClose: () => void; place: OutPlace; story: Story}> = ({onClose, place, story}) => {
	switch (place.kind) {
		case 'app':
			return createPortal(<SignalyAppWindow onClose={onClose} start={place} story={story} without={ownTabs} />, document.body);
		default:
			if (place.name === 'keys') {
				return createPortal(<SignalyKeysWindow onClose={onClose} story={story} />, document.body);
			}
			if (place.name === 'variables') {
				return createPortal(<SignalyVariablesWindow onClose={onClose} story={story} />, document.body);
			}
			return createPortal(<SignalyBusyWindow onClose={onClose} story={story} />, document.body);
	}
};
