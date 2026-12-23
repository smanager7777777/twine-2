# СИГНАЛЫ (сессия 33): плеер приложения для предпросмотра телефона в окне «Приложение».
# Терминал-03 (ответ автора Т46-2 а): сессия «Терминал» обновляет этим скриптом только собранный плеер (dist), без исходников.
# Копирует собранный плеер из клона signaly-app (MIT; сборка — `npm ci --ignore-scripts && node tools/build.mjs`)
# в public/signaly-app/player.html (программа открывает его в iframe с name="sg-preview").
# python3 signaly/tools/sync-app-player.py ../signaly-app
import os, re, sys
src = open(sys.argv[1] + '/dist/www/index.html', encoding='utf-8').read()
version = (re.search(r'<meta name="generator" content="([^"]+)"', src) or [None, '?'])[1]
# Терминал-03 (Т46-2 а): ещё и коммит клона — по нему видно, какой сборке приложения соответствует плеер.
import subprocess
try:
    version += ', коммит ' + subprocess.check_output(['git', '-C', sys.argv[1], 'rev-parse', '--short', 'HEAD'], text=True).strip()
except Exception:
    pass
os.makedirs('public/signaly-app', exist_ok=True)
open('public/signaly-app/player.html', 'w', encoding='utf-8').write(src)
# Экспресс Т24: логика приложения (блок SG собранного плеера) отдельным файлом — «Карта занятости» и «Прогнать главу» идут по тем же
# правилам, что телефоны; из iframe её не взять (у file:// страницы друг друга не видят).
def write_logic(html):
    logic = [x for x in re.findall(r'<script>(.*?)</script>', html, re.S) if 'centerRules: centerRules' in x and 'taskChoice: taskChoice' in x]
    if len(logic) != 1:
        sys.exit('логика приложения (SG) в плеере не найдена: блоков ' + str(len(logic)))
    open('public/signaly-app/logic.js', 'w', encoding='utf-8').write(logic[0].strip() + '\n')
write_logic(src)
open('public/signaly-app/README.txt', 'w', encoding='utf-8').write(
    'Плеер приложения СИГНАЛЫ для предпросмотра телефона в окне «Приложение» Twine СИГНАЛЫ 2.\n'
    'Источник: https://github.com/smanager7777777/signaly-app (лицензия MIT), ' + version + '.\n'
    'logic.js — логика того же плеера (SG) отдельным файлом: по ней считают «Карта занятости» и «Прогнать главу».\n'
    'Обновить: python3 signaly/tools/sync-app-player.py <клон signaly-app> (после node tools/build.mjs).\n')
print('ok public/signaly-app/player.html', len(src) // 1024, 'КБ', version)
