#!/bin/bash
# 在 Mac 上运行：bash mac/build.sh → dist/Desktop Beach.app 和 dist/DesktopBeach-Mac.dmg（Intel 和 M 芯片通用）
set -euo pipefail; cd "$(dirname "$0")/.."; node tools/build.mjs web
A="dist/Desktop Beach.app"; rm -rf "$A" dist/dmg; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources" dist/dmg
for t in arm64 x86_64; do swiftc -O -swift-version 5 -target $t-apple-macos13.0 mac/main.swift mac/DesktopIcons.swift -o dist/beach-$t; done
lipo -create dist/beach-arm64 dist/beach-x86_64 -output "$A/Contents/MacOS/DesktopBeach"
cp mac/Info.plist "$A/Contents/"; cp mac/AppIcon.icns dist/page.html "$A/Contents/Resources/"; cp -R mac/*.lproj "$A/Contents/Resources/"; plutil -lint "$A/Contents/Info.plist" "$A"/Contents/Resources/*.lproj/InfoPlist.strings
codesign --force --sign - "$A"; codesign --verify --strict "$A"
cp -R "$A" dist/dmg/; ln -s /Applications dist/dmg/Applications; cp mac/readme-first.txt "dist/dmg/先看这里 Read me first.txt"
hdiutil create -volname "Desktop Beach" -srcfolder dist/dmg -ov -format UDZO dist/DesktopBeach-Mac.dmg >/dev/null; ls -la dist
