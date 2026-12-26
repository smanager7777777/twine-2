# Конструктор СИГНАЛЫ

Программа для Windows, где игра собирается из готовых деталей. Внутри — движок терминала «Twine СИГНАЛЫ 2»
(`src/util/signaly/signaly-engine.ts`), файл истории — тот же `.twee`.

| Где | Что |
|---|---|
| `src/model/` | без окон: разбор экрана на детали (`parts`), условия (`cond`), правки (`edit`), фразы (`names`), метки живого экрана (`annotate`), подготовка пробы (`satisfy`), главы (`chapters`), файл (`story-file`) |
| `src/live-screen.tsx` | живой экран: игра во фрейме, выбор, правка на месте, перетаскивание, размер за уголок |
| `src/markup-field.tsx`, `src/live-dom.ts` | поле «текст и детали»: слова и плашки ↔ разметка; команд в полях нет |
| `locales/ru.json` | подсказки конструктора поверх общих (без команд); накладывает `tools/build.mjs` |
| `src/properties.tsx`, `cond-editor.tsx` | правый столбец; блоки, кнопки и эффекты правят формы Twine из `src/dialogs/passage-edit` |
| `src/catalog-items.tsx` | каталог деталей с картинками |
| `src/try-panel.tsx` | «Попробовать»: настоящая игра с этого экрана и журнал команд телефонам |
| `src/project.ts` | открытый файл: автосохранение, отмена, чужая правка |
| `electron/` | главный процесс: файл, копии, меню; папка игры — функции Twine |
| `tools/razbor.mjs` | что в истории ещё правится только кодом: `node konstruktor/tools/razbor.mjs <файл.twee> [--full]` |

Главное правило: текст экрана — единственный источник; деталь — его кусок. Нетронутое пишется буква в букву.
Чего разбор не понял — деталь «Вставка кода»; новая деталь — строка в `parts.ts`, форма и, если нужно, команда движка.

```
node konstruktor/tools/build.mjs                                     # сборка
npx electron konstruktor/build/app/konstruktor/electron/main.js      # запуск
npx jest konstruktor                                                 # разбор
LC_ALL=C.UTF-8 xvfb-run -a -s "-screen 0 1920x1080x24" node konstruktor/tests/e2e.mjs   # программа целиком
```

Релизы — `konstruktor-<номер>` (`.github/workflows/konstruktor.yml`); «последним» остаётся релиз «Twine СИГНАЛЫ 2».
