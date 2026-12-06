import {app} from 'electron';
import {join} from 'path';
import {initApp} from './init-app';
import {loadAppPrefs} from './app-prefs';
import {initHardwareAcceleration} from './hardware-acceleration';

// «Twine СИГНАЛЫ»: своё имя программы — значит, свои настройки
// (%APPDATA%\Twine СИГНАЛЫ 2) отдельно от обычного Twine. Должно стоять до
// первого обращения к app.getPath('userData').

// Терминал-03 (Т45-1 а): «Twine СИГНАЛЫ 2» — отдельно и от старой «Twine СИГНАЛЫ».
app.setName('Twine СИГНАЛЫ 2');
app.setPath('userData', join(app.getPath('appData'), 'Twine СИГНАЛЫ 2'));

// We need to load prefs here *and block* because disabling hardware
// acceleration has to happen before the app is ready.
// @see https://github.com/electron/electron/issues/21370

loadAppPrefs();
initHardwareAcceleration();

// Continue initialization that needs to happen after Electron is ready.

app.whenReady().then(initApp);
app.on('window-all-closed', () => app.quit());
