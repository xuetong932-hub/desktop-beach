/* 界面文字：[中文, English]。默认跟随系统语言，工具盒里可以切换 */
const M_=!!window.MACHOST;let sysZh=/^zh/i.test(navigator.language||'');
const TX={
 title:['桌面小海滩','Desktop Beach'],fab:['打开工具盒','Open the menu'],
 how:['怎么玩','Play'],focus:['专注','Focus'],tune:['调一调','Settings'],
 hand:['捏贝壳','Crack shells'],hand2:['贝壳、小蟹、沙堡','Crabs, castles'],
 icon:['捏图标','Smash icons'],icon2:['桌面图标捏碎再复原','They rebuild'],
 glass:['敲玻璃','Tap the glass'],glass2:['敲三下看见银河','3 taps to a galaxy'],
 rain:['撒星沙','Pour stardust'],rain2:['跟着鼠标往下撒','Move to pour'],
 boom:['全部震碎','Smash it all'],boom2:['一下震碎所有图标','Every icon at once'],
 desk:['露出桌面','Show desktop'],desk2:['再点一次窗口都回来','Click again to undo'],
 clean:['扫沙子','Sweep up'],clean2:['桌面和窗口顶都扫净','Clear all the sand'],
 stop:['结束专注','End focus'],m25:['25 分钟','25 min'],m45:['45 分钟','45 min'],
 vol:['声音','Sound'],sand:['星沙','Sand'],crab:['小蟹','Crabs'],shell:['贝壳','Shells'],
 lv0:['关','Off'],lv1:['小','Low'],lv2:['中','Mid'],lv3:['大','High'],few:['少','Low'],many:['多','High'],
 nc:[' 只',''],ns:[' 枚',''],hide:['收起来','Hide'],quit:['退出','Quit'],
 need:M_?['图标被窗口挡住了，点工具盒里的“露出桌面”再捏','Your icons are behind windows. Choose “Show desktop” in the menu first.']:['桌面图标被窗口挡住了，按 Win + D 露出桌面再捏','Your icons are behind windows. Press Win + D to show the desktop first.'],
 tHand:['捏贝壳、戳小蟹、踩沙堡','Crack shells, poke crabs, crush sandcastles'],
 tIcon:['点桌面图标：点两下捏碎，会自己拼好。点鼠标右键退出','Click a desktop icon twice to smash it. It rebuilds itself. Right-click to stop.'],
 tGlass:['同一个地方敲三下，敲出银河。点鼠标右键退出','Tap the same spot three times to reveal a galaxy. Right-click to stop.'],
 tRain:['移动鼠标撒星沙。点鼠标右键退出','Move the mouse to pour stardust. Right-click to stop.'],
 swept:['沙子扫干净了','All swept up'],focusing:['专注中 ','Focus '],
 done:['专注了 # 分钟，休息一下吧。沙堡可以踩碎解压。','# minutes done. Time for a break. Click the sandcastle to crush it.'],
 noFinder:['读不到桌面图标：请在 系统设置→隐私与安全性→自动化 里，允许桌面小海滩控制“访达”','Can’t find your desktop icons. In System Settings → Privacy & Security → Automation, allow Desktop Beach to control Finder.']
};
const isEn=()=>cfg.lang?cfg.lang===2:!sysZh,L=k=>TX[k][isEn()?1:0];
