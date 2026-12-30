#!/bin/bash
# 只在 GitHub 的临时 Mac 上用：放几个示例文件，启动程序，跑一遍主要玩法
echo "SHA $GITHUB_SHA"; T="$PWD/dist/test"; mkdir -p "$T"; printf '便签' > ~/Desktop/便签.txt; mkdir -p ~/Desktop/作业 ~/Desktop/照片; cp docs/icon.png ~/Desktop/贝壳.png; printf 'a,b\n1,2\n' > ~/Desktop/计划表.csv
defaults write com.apple.finder CreateDesktop -bool true; killall Finder; sleep 3
osascript -e "tell application \"System Events\" to set picture of every desktop to \"$PWD/tests/wall.jpg\"" & sleep 5; kill $! 2>/dev/null
open -a TextEdit README.md; sleep 3
swiftc -swift-version 5 tests/mac.swift -o dist/mactest || exit 1
BEACH_TEST="$T" "dist/Desktop Beach.app/Contents/MacOS/DesktopBeach" & P=$!
sleep 4; perl -e 'alarm 150; exec @ARGV' dist/mactest "$T" $P; R=$?; ps -o %cpu,rss -p $P; kill $P 2>/dev/null; grep -v '^{' "$T/test.log" | head; exit $R
