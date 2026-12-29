#!/bin/sh
# Builds index.html from src/. Run: sh build.sh
cd "$(dirname "$0")"
{ cat src/head.html src/body.html; printf '<script>{\n'; cat src/i18n.js src/data.js src/food.js src/xl.js src/gl.js src/human.js src/app.js; printf '\n}</script>\n</body>\n</html>\n'; } > index.html
