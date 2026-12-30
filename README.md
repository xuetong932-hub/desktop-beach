<p align="center"><img src="docs/icon.png" width="128" alt="桌面小海滩图标"></p>
<h1 align="center">桌面小海滩 · Desktop Beach</h1>
<p align="center">工作学习累了，就捏碎点什么。<br>一层透明的小海滩浮在你的桌面上：捏贝壳、捏碎桌面图标、敲玻璃，还有背着贝壳散步的小蟹。</p>

![一下震碎所有桌面图标](docs/shatter.jpg)

> 上图是演示桌面，下图是 Mac 上的真实截图。

![在 Mac 上捏碎一个文件夹](docs/mac.jpg)

它是**桌面插件，不是壁纸**：不换你的壁纸，也不挡你点击和打字。

## 下载

到 [Releases](../../releases/latest) 下载：

| 系统 | 文件 | 要求 |
| --- | --- | --- |
| Mac | `DesktopBeach-Mac.dmg` | macOS 13 或更高，Intel 和 M 芯片通用 |
| Windows | `DesktopBeach-Windows.zip` | Windows 10 / 11，64 位 |

### 第一次打开

程序没有购买开发者签名，所以系统会拦一下：

- **Mac**：把程序拖进“应用程序”再打开。提示无法验证时先点“完成”，然后到 **系统设置 → 隐私与安全性**，拉到最下面点“仍要打开”。
- **Windows**：弹出蓝色提示时，点“更多信息”→“仍要运行”。

## 怎么玩

点右下角的海螺打开工具盒。

| 玩法 | 说明 |
| --- | --- |
| 捏贝壳 | 点两下捏碎，星星飞到屏幕顶上；集满 7 颗，鲸鱼游过来 |
| 小蟹 | 可以戳，也可以拎起来扔；它会堆沙堡，沙堡能踩碎 |
| 捏图标 | 桌面图标点两下捏碎，约 10 秒后自己拼好 |
| 全部震碎 | 一下震碎所有露出来的桌面图标 |
| 敲玻璃 | 同一个地方敲三下，敲出银河 |
| 撒星沙 | 沙子积在窗口顶上，鼠标划过能扫开 |
| 专注 25 / 45 分钟 | 小蟹陪你把沙堡慢慢堆高，到点鲸鱼来叫你休息 |

- 点鼠标右键退出当前玩法。
- 收起或叫回来：Mac 按 <kbd>⌃</kbd><kbd>⌥</kbd><kbd>B</kbd>，Windows 按 <kbd>Ctrl</kbd><kbd>Alt</kbd><kbd>B</kbd>。
- 图标被窗口挡住时：Mac 点工具盒里的“露出桌面”，Windows 按 <kbd>Win</kbd><kbd>D</kbd>。
- 声音、星沙、小蟹、贝壳的多少都能调；看全屏视频时自动收起。

| 敲玻璃 | 集满星星 |
| --- | --- |
| ![敲玻璃露出银河](docs/glass.jpg) | ![鲸鱼游过桌面](docs/whale.jpg) |

## 隐私

- 碎的只是画面。程序不会移动、修改或删除你的文件。
- 不联网，不上传任何东西。
- 只读取窗口的位置和大小，不读标题和内容，也不需要录屏权限。
- Mac 上第一次捏图标时，系统会问是否允许控制“访达”，用来询问图标的位置；还可能问是否允许访问桌面文件夹，用来显示预览图。不允许也能玩其他玩法。

## 已知限制

- 有多个屏幕时，只在主屏幕上显示。
- Mac 用动态壁纸或视频壁纸时，图标碎掉的地方会露出银河，而不是原来的壁纸。
- Mac 的桌面开启“使用叠放”后，叠起来的图标捏不了。

## 自己编译

需要 Node.js。Mac 还需要 Xcode 命令行工具；Windows 还需要解压好的 [WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2)。

```bash
bash mac/build.sh                                   # Mac → dist/DesktopBeach-Mac.dmg
WEBVIEW2=SDK文件夹 node tools/build.mjs windows      # Windows → dist/桌面小海滩.exe
node tools/build.mjs web                            # dist/page.html，用浏览器打开就能试玩
```

| 目录 | 内容 |
| --- | --- |
| `web/` | 画面、玩法、声音和手绘素材，两个系统共用 |
| `mac/` | Mac 外壳（Swift） |
| `windows/` | Windows 外壳（C#） |
| `tests/` | 在 GitHub 的 Mac 上自动试运行 |

## 版权

© 2026 作者保留所有权利。欢迎下载自用和分享本页链接；未经许可，请不要转售、改名发布，或把其中的画面素材用在别处。

Windows 版包含微软 WebView2 组件，按其许可分发，许可文件在下载包里。
