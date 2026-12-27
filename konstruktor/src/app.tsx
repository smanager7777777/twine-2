// Конструктор СИГНАЛЫ: сборка программы из общих частей Twine — настройки, форматы, хранилище истории.

import * as React from 'react';
import useThunkReducer from 'react-hook-thunk-reducer';
import {GlobalErrorBoundary} from '../../src/components/error';
import {LoadingCurtain} from '../../src/components/loading-curtain/loading-curtain';
import {DialogsContextProvider} from '../../src/dialogs';
import {LocaleSwitcher} from '../../src/store/locale-switcher';
import {PrefsContextProvider} from '../../src/store/prefs';
import {StateLoader} from '../../src/store/state-loader';
import {StoriesContext} from '../../src/store/stories';
import {reducer} from '../../src/store/stories/reducer';
import {StoryFormatsContextProvider} from '../../src/store/story-formats';
import {ThemeSetter} from '../../src/store/theme-setter';
import {UndoableStoriesContext} from '../../src/store/undoable-stories';
import {CondEditorContext} from '../../src/dialogs/passage-edit/signaly-logic-form';
import {MarkupContext} from '../../src/dialogs/passage-edit/signaly-markup-context';
import '../../src/styles/typography.css';
import {CondEditor} from './cond-editor';
import {MarkupField} from './markup-field';
import {Workspace} from './workspace';
import './konstruktor.css';

/** Одна открытая история; в файл её пишет project.ts, а не хранилище Twine. */
const OneStoryProvider: React.FC = ({children}) => {
	const [stories, dispatch] = useThunkReducer(reducer, []);
	const value = React.useMemo(() => ({dispatch, stories}), [dispatch, stories]);

	return (
		<StoriesContext.Provider value={value}>
			<UndoableStoriesContext.Provider value={value}>{children}</UndoableStoriesContext.Provider>
		</StoriesContext.Provider>
	);
};

export const App: React.FC = () => (
	<GlobalErrorBoundary>
		<PrefsContextProvider>
			<LocaleSwitcher />
			<ThemeSetter />
			<StoryFormatsContextProvider>
				<OneStoryProvider>
					<StateLoader>
						<React.Suspense fallback={<LoadingCurtain />}>
							<MarkupContext.Provider value={MarkupField}>
								<CondEditorContext.Provider value={CondEditor}>
									<DialogsContextProvider>
										<Workspace />
									</DialogsContextProvider>
								</CondEditorContext.Provider>
							</MarkupContext.Provider>
						</React.Suspense>
					</StateLoader>
				</OneStoryProvider>
			</StoryFormatsContextProvider>
		</PrefsContextProvider>
	</GlobalErrorBoundary>
);
