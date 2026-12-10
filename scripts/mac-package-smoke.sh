#!/usr/bin/env bash
# 맥 배포 zip 을 실제로 풀어서 앱을 띄워 본다(macOS 에서만. CI 의 mac-package 작업이 부른다).
# 소스로 띄우는 스모크(npm run smoke)는 배포 zip 의 이름·헬퍼 앱 구성이 틀려도 통과해서, 맥에서 아예 안 켜지는 것을 잡지 못했다.
set -euo pipefail

VERSION=$(node -p "require('./package.json').version")
ARCH=$(uname -m)
[ "$ARCH" = "arm64" ] || ARCH=x64
OUT=$(mktemp -d)
ditto -x -k "release-mac/Desktop-Tamagotchi-$VERSION-mac-$ARCH.zip" "$OUT"
APP="$OUT/Desktop Tamagotchi.app"
BIN="$APP/Contents/MacOS/Desktop Tamagotchi"

echo "== 번들 이름과 헬퍼 앱"
/usr/libexec/PlistBuddy -c "Print :CFBundleName" "$APP/Contents/Info.plist"
ls "$APP/Contents/Frameworks" | grep -i helper
echo "== 서명 상태(참고)"
codesign -dv "$BIN" 2>&1 || true

echo "== 실행"
LOG=$(mktemp)
"$BIN" --smoke >"$LOG" 2>&1 || echo "종료 코드 $?"
tail -n 30 "$LOG"
grep -q SMOKE_OK "$LOG"
