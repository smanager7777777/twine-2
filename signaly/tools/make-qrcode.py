# СИГНАЛЫ: показ QR на терминале («Показать код», экспресс Т15; 06, 886, 916).
# python3 signaly/tools/make-qrcode.py <qrcode.min.js>
#   qrcode.min.js: npx terser node_modules/qrcode-generator/qrcode.js -c -m --comments false (qrcode-generator из npm)
import json, sys
src = open(sys.argv[1], encoding='utf-8').read().strip()
head = ('// «Twine СИГНАЛЫ»: QR Code Generator for JavaScript (https://github.com/kazuhikoarase/qrcode-generator, лицензия MIT,\n'
        '// © 2009 Kazuhiko Arase) — «Показать код» на терминале (экспресс Т15).\n'
        '// Файл собирается скриптом signaly/tools/make-qrcode.py, руками не править.\n'
        '/* eslint-disable */\n')
open('src/util/signaly/signaly-qrcode.ts', 'w', encoding='utf-8').write(head + 'export const signalyQrCode = ' + json.dumps(src, ensure_ascii=True) + ';\n')
print('ok', len(src))
