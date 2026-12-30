#!/bin/bash
# 只在 GitHub 的临时 Mac 上用：放几个示例文件，启动程序，跑一遍主要玩法
T="$PWD/dist/test"; mkdir -p "$T"; printf '便签' > ~/Desktop/便签.txt; mkdir -p ~/Desktop/作业 ~/Desktop/照片; cp docs/icon.png ~/Desktop/贝壳.png; printf 'a,b\n1,2\n' > ~/Desktop/计划表.csv
defaults write com.apple.finder CreateDesktop -bool true; killall Finder; sleep 3; open -a TextEdit docs/../README.md; sleep 3
swiftc -swift-version 5 tests/mac.swift -o dist/mactest || exit 1
BEACH_TEST="$T" "dist/桌面小海滩.app/Contents/MacOS/DesktopBeach" & P=$!
sleep 4; dist/mactest "$T" $P; R=$?; ps -o %cpu,rss -p $P; kill $P 2>/dev/null; grep -v '^{' "$T/test.log" | head; exit $R
