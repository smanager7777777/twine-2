# Конструктор СИГНАЛЫ

Программа для Windows, где игра собирается из готовых деталей. Внутри — движок терминала «Twine СИГНАЛЫ 2»
(`src/util/signaly/signaly-engine.ts`), файл истории — тот же `.twee`.

| Где | Что |
|---|---|
| `src/model/` | без окон: разбор экрана на детали (`parts`), условия (`cond`), правки (`edit`), фразы (`names`), метки живого экрана (`annotate`), подготовка пробы (`satisfy`), главы (`chapters`), файл (`story-file`) |
| `src/live-screen.tsx` | живой экран: игра во фрейме, выбор, правка на месте, перетаскивание, размер за уголок |
| `src/markup-field.tsx`, `src/live-dom.ts` | поле «текст и детали»: слова и плашки ↔ разметка; команд в полях нет |
| `locales/ru.json` | подсказки конструктора поверх общих (без команд и без слов одной игры); накладывает `tools/build.mjs` |
| `src/properties.tsx`, `cond-editor.tsx` | правый столбец; блоки, кнопки и эффекты правят формы Twine из `src/dialogs/passage-edit` |
| `src/catalog-items.tsx` | каталог деталей с картинками |
| `src/library-view.tsx`, `library-files.tsx`, `library-tasks.tsx`, `library-people.tsx`, `library-items.tsx`, `library-codes.tsx`, `library-rules.tsx`, `library-events.tsx` | окна вверху: список, карточка словами, форма Twine (`items` — предметы и отсеки, `rules` — правила и мини-игры); общее — `library.tsx`, черновик записи — `use-draft.ts`, списки внутри «Приложения» — `use-list.ts` |
| `src/library-music.tsx`, `library-announce.tsx`, `library-news.tsx`, `library-looks.tsx`, `library-notices.tsx` | «Музыка» и «Радио», «Объявления», «Строка событий», «Оформление», «Уведомления»; общее — `library-service.tsx`, прослушать звук — `listen.tsx` |
| `src/model/services.ts`, `styles.ts`, `event-chapter.ts` | общие списки терминала (запись без чужих правок, реклама «по очереди»); стили истории — настройками; в какой главе случается событие |
| `src/phone-field.tsx`, `src/phone-dom.ts` | текст телефона так, как его видит игрок: кнопки «Ж», «К», «З», заголовки, плашки; разметка приложения ↔ строки поля. В формы Twine приходит через `PhoneRichContext` |
| `src/model/uses.ts`, `phone-phrases.ts`, `try-start.ts` | «где используется»; действия, условия и карточки телефона словами; проба любой записи телефона |
| `src/places.tsx` | места без своего окна в конструкторе (вкладки «Приложения», объявления, музыка…) — окном Twine на нужной записи |
| `src/try-panel.tsx` | «Попробовать»: терминал с этого экрана и рядом настоящий телефон (`public/signaly-app/player.html`), журнал между ними |
| `src/try-net.ts` | сеть пробы: «сокет», память и камера страниц, вход телефона, состояние «до» (глава, прежние задания, события) |
| `src/model/try-story.ts`, `phone-side.ts`, `wire.ts` | копия истории для пробы; чей телефон нужен детали и чем присылают событие; журнал словами |
| `src/net/center-java.ts` | центр сети телефона мастера (`SgCenter.java` из signaly-app) на JavaScript — переводит `tools/center.mjs`, руками не править; библиотека Java — `java.ts`, обёртка — `center.ts` |
| `src/build-view.tsx`, `print-view.tsx`, `take-view.tsx` | «Собрать игру», «QR-коды для печати», «Взять новое из файла агента» |
| `src/model/assemble.ts`, `build-check.ts`, `prints.ts` | сборка терминала и пакета (одна на программу и на `tools/story.mjs`: из одного файла — одно и то же, байт в байт); проверка словами; что печатать, лист A4 |
| `src/model/pieces.ts`, `take.ts` | история кусками (экран, файл, запись списка) и обратно буква в букву; сравнение двух файлов с тем, что было общим, сложение правок, номер выпуска — экран «Для конструктора» с меткой `annotation` (в игру не идёт) |
| `src/check-view.tsx`, `src/model/unfinished.ts` | «Проверка»: ошибки, недоделки и «посмотрите» — один список на это окно, на «Собрать игру» и на `story.mjs problems`; у каждой строки — её место |
| `src/find-view.tsx`, `src/model/search.ts` | поиск и замена по всей игре: видимый текст, а не разметка; имена, на которые ссылаются, — только показывает; замена — одной отменой |
| `src/run-view.tsx`, `run-driver.ts`, `run-clock.ts` | «Прогнать главу»: след прогона телефонов (`signaly-app-run.ts`: `onStart`, `onAct`) повторяется на живых терминале и телефоне; часы ускорены и стоят, пока страницы рисуют |
| `src/library-chapters.tsx` | окна «Главы», «Вещества», «Психотесты» |
| `src/help-pages.ts`, `help-view.tsx`, `help/*.webp` | справка: страница на окно (F1 или «?»); картинки снимает `tools/help-shots.mjs` с придуманной истории — вид окна поменялся, переснять |
| `src/model/change-words.ts`, `field-words.ts`, `words-context.ts` | отличия словами; названия настроек |
| `src/new-game-window.tsx`, `src/model/new-game.ts` | «Новая игра»: файл истории, который уже играется (экраны, персонажи, файл, задание, код); папку заводит главный процесс; `fonts/` — цифры таймера (DSEG7, SIL OFL), кладутся в папку игры |
| `src/new-screen.tsx`, `src/model/samples.ts`, `src/samples/*.webp` | «+ экран»: образцы — текст из тех же деталей; картинки снимает `tools/help-shots.mjs образцы` |
| `src/catalog.tsx`, `src/use-own-parts.ts`, `src/model/own-parts.ts` | «Свои детали»: что едет вместе с деталью (рамки, виды, величины), как она встаёт в другую игру, файл «Свои детали.json» |
| `src/model/base-styles.ts` | общие рамки и виды экранов: на них стоят каталог, образцы и новая игра; нет в истории — добавляются |
| `src/model/home.ts` | главный экран и пульт — по тому, что на них стоит, а не по названиям |
| `src/model/first-game.ts` | названия рамок первой игры: у неё в стилях только служебные имена |
| `tools/words.mjs` | общие подсказки → слова конструктора: без номеров решений, «сотрудник» → «персонаж» |
| `src/project.ts` | открытый файл: автосохранение, отмена, чужая правка |
| `electron/` | главный процесс: файл, копии, меню; папка игры — функции Twine |
| `tools/story.mjs` | то же без окон: `build`, `take`, `release`, `diff`, `edit`, `list`, `problems`, `prints`, `check`, `engine` — описание в начале `tools/story-cli.ts` |
| `tools/razbor.mjs` | что в истории ещё правится только кодом: `node konstruktor/tools/razbor.mjs <файл.twee> [--full]` |

Главное правило: текст экрана — единственный источник; деталь — его кусок. Нетронутое пишется буква в букву.
Чего разбор не понял — деталь «Вставка кода»; новая деталь — строка в `parts.ts`, форма и, если нужно, команда движка.

```
node konstruktor/tools/build.mjs                                     # сборка
npx electron konstruktor/build/app/konstruktor/electron/main.js      # запуск
npx jest konstruktor                                                 # разбор
LC_ALL=C.UTF-8 xvfb-run -a -s "-screen 0 1920x1080x24" node konstruktor/tools/help-shots.mjs   # картинки справки; «образцы» — картинки образцов
LC_ALL=C.UTF-8 xvfb-run -a -s "-screen 0 1920x1080x24" node konstruktor/tests/e2e.mjs   # программа целиком
```

Приложение или его центр поменялись — обновить пробу (нужен клон signaly-app и JDK 17+):

```
python3 signaly/tools/sync-app-player.py ../signaly-app              # телефон (после node tools/build.mjs в клоне); общий с Twine
node konstruktor/tools/center.mjs ../signaly-app                     # центр; --check — не отстал ли
node konstruktor/tests/center-parity.mjs ../signaly-app              # проверки настоящего центра — по нашему, ~1 мин
```

Релизы — `konstruktor-<номер>` (`.github/workflows/konstruktor.yml`); «последним» остаётся релиз «Twine СИГНАЛЫ 2».
