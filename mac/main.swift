// 桌面小海滩 Mac 版：一层透明、鼠标可穿透的画面盖在桌面上。画面和玩法是 web/ 里的网页，这里只负责窗口、鼠标和桌面信息
import AppKit
import WebKit
import Carbon.HIToolbox

let testDir = ProcessInfo.processInfo.environment["BEACH_TEST"]          // 自动测试时写日志用，平时为空
func note(_ s: String) {
    guard let d = testDir else { return }
    let p = d + "/test.log"
    if !FileManager.default.fileExists(atPath: p) { FileManager.default.createFile(atPath: p, contents: nil) }
    if let h = FileHandle(forWritingAtPath: p) { h.seekToEndOfFile(); h.write((s + "\n").data(using: .utf8)!); h.closeFile() }
}
func json(_ o: Any) -> String { String(data: (try? JSONSerialization.data(withJSONObject: o)) ?? Data("null".utf8), encoding: .utf8)! }

/// 不抢键盘焦点的透明窗口
final class Panel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
    override func constrainFrameRect(_ r: NSRect, to s: NSScreen?) -> NSRect { r }
}
/// 盖在网页上接鼠标；只有窗口不穿透的时候才收得到
final class Catcher: NSView {
    var on: ((String) -> Void)?
    var cursor = NSCursor.arrow { didSet { window?.invalidateCursorRects(for: self); cursor.set() } }
    override func acceptsFirstMouse(for e: NSEvent?) -> Bool { true }
    override func hitTest(_ p: NSPoint) -> NSView? { self }
    override func resetCursorRects() { addCursorRect(bounds, cursor: cursor) }
    override func mouseDown(with e: NSEvent) { on?(e.modifierFlags.contains(.control) ? "right" : "down") }
    override func mouseUp(with e: NSEvent) { on?("up") }
    override func rightMouseDown(with e: NSEvent) { on?("right") }
}

final class Beach: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var panel: Panel!, web: WKWebView!, catcher: Catcher!, status: NSStatusItem!, hotKey: EventHotKeyRef?, timer: Timer?, activity: NSObjectProtocol?
    var ready = false, hot = false, off = false, n = 0, last = NSPoint(x: -1, y: -1), winKey = "", hidden: [NSRunningApplication] = []
    let icons = DesktopIcons(), store = UserDefaults.standard
    var screen: NSScreen { NSScreen.screens[0] }
    var scale: CGFloat { panel.backingScaleFactor }

    func applicationDidFinishLaunching(_ a: Notification) {
        panel = Panel(contentRect: screen.frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.isOpaque = false; panel.backgroundColor = .clear; panel.hasShadow = false; panel.hidesOnDeactivate = false
        panel.level = .statusBar; panel.ignoresMouseEvents = true; panel.isReleasedWhenClosed = false
        panel.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]                 // 不进全屏空间，看全屏视频时自然不出现

        let c = WKWebViewConfiguration(); c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(self, name: "host")
        c.userContentController.addUserScript(WKUserScript(source: "window.MACHOST=1;window.chrome={webview:{postMessage:s=>webkit.messageHandlers.host.postMessage(s),addEventListener:(t,f)=>window.__host=f}}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: c)
        web.setValue(false, forKey: "drawsBackground"); web.navigationDelegate = self; web.autoresizingMask = [.width, .height]
        catcher = Catcher(frame: web.frame); catcher.autoresizingMask = [.width, .height]
        catcher.on = { [weak self] k in guard let s = self else { return }; let p = s.mouse(); s.send(["t": "m", "k": k, "x": p.x, "y": p.y]) }
        let v = NSView(frame: web.frame); v.addSubview(web); v.addSubview(catcher); panel.contentView = v; panel.setFrame(screen.frame, display: true); panel.orderFrontRegardless()

        menu(); shortcut(); load()
        activity = ProcessInfo.processInfo.beginActivity(options: .userInitiatedAllowingIdleSystemSleep, reason: "桌面动画")
        let t = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] _ in self?.tick() }; RunLoop.main.add(t, forMode: .common); timer = t
        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { [weak self] _ in guard let s = self else { return }; s.panel.setFrame(s.screen.frame, display: true); s.winKey = "" }
    }
    func load() { ready = false; hot = false; winKey = ""; if let u = Bundle.main.url(forResource: "page", withExtension: "html"), let h = try? String(contentsOf: u, encoding: .utf8) { web.loadHTMLString(h, baseURL: nil) } }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { note("网页进程重启"); load() }

    func menu() {
        status = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let i = NSImage(named: "AppIcon") ?? NSApp.applicationIconImage { let k = i.copy() as! NSImage; k.size = NSSize(width: 18, height: 18); status.button?.image = k }
        labels()
    }
    /// 菜单文字：默认跟随系统语言，页面里切换后会改
    var zh = Locale.preferredLanguages.first?.hasPrefix("zh") ?? false
    func labels() {
        status.button?.toolTip = zh ? "桌面小海滩" : "Desktop Beach"
        let m = NSMenu(); for (t, s) in [(zh ? "显示 / 隐藏（⌃⌥B）" : "Show / Hide (⌃⌥B)", #selector(toggle)), (zh ? "全部复原" : "Restore Everything", #selector(heal)), (zh ? "退出" : "Quit", #selector(quit))] { let i = NSMenuItem(title: t, action: s, keyEquivalent: ""); i.target = self; m.addItem(i) }
        status.menu = m
    }
    func shortcut() {
        var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        InstallEventHandler(GetApplicationEventTarget(), { _, _, p in Unmanaged<Beach>.fromOpaque(p!).takeUnretainedValue().toggle(); return noErr }, 1, &spec, Unmanaged.passUnretained(self).toOpaque(), nil)
        RegisterEventHotKey(UInt32(kVK_ANSI_B), UInt32(controlKey | optionKey), EventHotKeyID(signature: 0x42454143, id: 1), GetApplicationEventTarget(), 0, &hotKey)
    }
    @objc func toggle() { off.toggle(); if off { setHot(false); panel.orderOut(nil) } else { panel.orderFrontRegardless() }; send(["t": "show", "v": !off]); note("显示 \(!off)") }
    @objc func heal() { send(["t": "heal"]) }
    @objc func quit() { NSApp.terminate(nil) }
    func applicationWillTerminate(_ a: Notification) { if !hidden.isEmpty { desk() } }

    /// 露出桌面：隐藏其他软件的窗口，再点一次全部叫回来
    func desk() {
        if !hidden.isEmpty { hidden.forEach { $0.unhide() }; hidden = []; return }
        hidden = NSWorkspace.shared.runningApplications.filter { $0.activationPolicy == .regular && !$0.isHidden && $0.bundleIdentifier != "com.apple.finder" }
        hidden.forEach { $0.hide() }
        let left = windows().count; if left > 0 { note("还剩窗口 \(left)") }
    }

    func send(_ o: [String: Any]) { if ready { web.evaluateJavaScript("__host({data:\(json(o))})", completionHandler: nil) } }
    func mouse() -> NSPoint { let p = NSEvent.mouseLocation, f = screen.frame; return NSPoint(x: (p.x - f.minX) * scale, y: (f.maxY - p.y) * scale) }
    func setHot(_ v: Bool) { if v && off { return }; hot = v; panel.ignoresMouseEvents = !v }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let s = m.body as? String else { return }
        let i = s.firstIndex(of: "|"), k = i.map { String(s[..<$0]) } ?? s, v = i.map { String(s[s.index(after: $0)...]) } ?? ""
        switch k {
        case "ready":
            ready = true; let c = (store.string(forKey: "settings")?.data(using: .utf8)).flatMap { try? JSONSerialization.jsonObject(with: $0) }
            send(["t": "init", "cfg": c ?? NSNull(), "sys": zh ? "zh" : "en", "test": testDir != nil]); winKey = ""; wins()
        case "hot": catcher.cursor = v == "hand" ? .pointingHand : v == "cross" ? .crosshair : .arrow; setHot(true)
        case "cold": setHot(false)
        case "icons": if v != "init" || store.bool(forKey: "iconsOK") { readIcons() }                 // 第一次点“捏图标”时才向系统要权限
        case "lang": zh = v == "zh"; labels(); note("菜单 " + (status.menu?.items.map { $0.title }.joined(separator: " | ") ?? ""))
        case "save": store.set(v, forKey: "settings")
        case "desk": desk()
        case "hide": if !off { toggle() }
        case "quit": quit()
        case "log": note(v)
        default: break
        }
    }
    func readIcons() {
        icons.read(screen: screen, scale: scale) { [weak self] l, err in
            guard let s = self else { return }
            if let e = err { note("图标 " + e); s.send(["t": "icons", "l": []]); s.send(["t": "toast", "k": "noFinder"]); return }
            s.store.set(true, forKey: "iconsOK"); note("图标数 \(l.count)"); if let d = testDir { try? json(l).write(toFile: d + "/icons.json", atomically: true, encoding: .utf8) }
            s.send(["t": "icons", "l": l])
        }
    }

    func tick() {
        guard ready, !off else { return }; n += 1
        let p = NSEvent.mouseLocation; if p != last { last = p; let q = mouse(); send(hot ? ["t": "m", "k": "move", "x": q.x, "y": q.y] : ["t": "cur", "x": q.x, "y": q.y]) }
        if n % 6 == 0 { wins() }
    }
    /// 可见窗口的位置（从上到下），只要矩形，不读标题和内容，所以不需要录屏权限
    func windows() -> [[Double]] {
        let me = getpid(), l = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []; var r: [[Double]] = []
        for w in l where (w[kCGWindowLayer as String] as? Int) == 0 && (w[kCGWindowOwnerPID as String] as? Int32) != me && (w[kCGWindowAlpha as String] as? Double ?? 1) > 0.05 {
            guard let d = w[kCGWindowBounds as String] as? NSDictionary, let b = CGRect(dictionaryRepresentation: d), b.width >= 100, b.height >= 50 else { continue }
            let s = Double(scale); r.append([Double(w[kCGWindowNumber as String] as? Int ?? 0), b.minX * s, b.minY * s, b.maxX * s, b.maxY * s])
        }
        return r
    }
    func wins() {
        let l = windows(), f = screen.frame, v = screen.visibleFrame, s = scale
        let o: [String: Any] = ["t": "wins", "g": (f.maxY - v.minY) * s, "top": (f.maxY - v.maxY) * s, "l": l], k = "\(l)|\(v)"
        if k != winKey { winKey = k; send(o) }
    }
}

let app = NSApplication.shared, beach = Beach()
if let id = Bundle.main.bundleIdentifier, NSRunningApplication.runningApplications(withBundleIdentifier: id).contains(where: { $0.processIdentifier != getpid() }) { exit(0) }
app.setActivationPolicy(.accessory); app.delegate = beach; app.run()
