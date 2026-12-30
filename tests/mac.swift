// 在 GitHub 的 Mac 上试运行：真实点击、截图、读程序写的状态
import AppKit
let dir = CommandLine.arguments[1], pid = Int32(CommandLine.arguments[2])!
func log() -> [String] { ((try? String(contentsOfFile: dir + "/test.log", encoding: .utf8)) ?? "").split(separator: "\n").map(String.init) }
func st() -> [String: Any] { log().last { $0.hasPrefix("{") }.flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) as? [String: Any] } ?? [:] }
func nap(_ t: Double) { Thread.sleep(forTimeInterval: t) }
let K = Double(NSScreen.screens[0].backingScaleFactor)
func ev(_ t: CGEventType, _ p: CGPoint) { let e = CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left); e?.flags = []; e?.post(tap: .cghidEventTap) }
func move(_ q: [Double]) { ev(.mouseMoved, CGPoint(x: q[0] / K, y: q[1] / K)); nap(0.35) }
func click(_ q: [Double], _ n: Int = 1) { move(q); let p = CGPoint(x: q[0] / K, y: q[1] / K); for _ in 0..<n { ev(.leftMouseDown, p); nap(0.06); ev(.leftMouseUp, p); nap(0.16) } }
func shot(_ n: String) { let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture"); p.arguments = ["-x", dir + "/" + n + ".png"]; try? p.run(); p.waitUntilExit() }
func arr(_ k: String) -> [[Any]] { st()[k] as? [[Any]] ?? [] }
func d(_ a: [Any]) -> [Double] { a.prefix(2).compactMap { ($0 as? NSNumber)?.doubleValue } }
func btn(_ k: String) -> [Double]? { ((st()["btn"] as? [String: Any])?[k] as? [Any]).map(d) }
func fab() -> [Double] { d(st()["fab"] as? [Any] ?? []) }
func open(_ k: String) { if btn(k) == nil { click(fab()); nap(1.3) }; if let b = btn(k) { click(b); nap(1.2) } else { bad("找不到按钮 " + k) } }
func ints(_ k: String) -> [Int] { (st()[k] as? [Any] ?? []).compactMap { ($0 as? NSNumber)?.intValue } }
var fails = 0; func bad(_ s: String) { fails += 1; print("❌ " + s) }; func ok(_ c: Bool, _ s: String) { c ? print("✅ " + s) : bad(s) }
func shown() -> Bool { (CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as? [[String: Any]] ?? []).contains { ($0[kCGWindowOwnerPID as String] as? Int32) == pid && (($0[kCGWindowBounds as String] as? [String: Any])?["Width"] as? Double ?? 0) > 600 } }

for _ in 0..<40 { nap(0.5); if !arr("shells").isEmpty { break } }; nap(5)
print("状态", st()); shot("1-启动"); ok(!st().isEmpty, "画面启动"); ok((st()["ac"] as? String) == "running", "声音已就绪"); ok(((st()["fps"] as? NSNumber)?.intValue ?? 0) >= 15, "帧率 \(st()["fps"] ?? "?")")
let front = NSWorkspace.shared.frontmostApplication?.processIdentifier
// 小蟹站在贝壳前面时点到的是小蟹，所以挑一个旁边没有小蟹的贝壳
func freeShell() -> [Any]? { let cx = arr("crabs").map { d($0)[0] }; return arr("shells").first { s in (s[2] as? NSNumber)?.intValue == 0 && !cx.contains { abs($0 - d(s)[0]) < 75 * K } } }
for _ in 0..<20 where freeShell() == nil { nap(0.5) }
if let s = freeShell() { let q = d(s); click(q, 2); nap(0.3); shot("2-捏贝壳"); nap(1); ok(arr("shells").contains { abs(d($0)[0] - q[0]) < 3 && ($0[2] as! NSNumber).intValue >= 2 } || (st()["lamps"] as? Int ?? 0) > 0, "贝壳捏碎") } else { bad("没有贝壳") }
ok(NSWorkspace.shared.frontmostApplication?.processIdentifier == front, "没有抢走焦点")
click(fab()); nap(1.2); shot("3-工具盒")
for i in 0..<2 { let en = st()["en"] as? Bool; ok(btn("quit") != nil && (st()["over"] as? [Any])?.isEmpty == true, "工具盒文字放得下（\(en == true ? "英文" : "中文")）\(st()["over"] ?? "")"); shot("3-语言\(i)"); open("lang"); nap(0.6); ok(en != nil && st()["en"] as? Bool != en, "切换语言") }
print("窗口数", st()["wins"] ?? "?"); open("desk"); nap(1.5); print("露出桌面后窗口数", st()["wins"] ?? "?"); ok((st()["wins"] as? NSNumber)?.intValue == 0, "露出桌面")
open("tool:icon"); for _ in 0..<30 where ints("icons").isEmpty { nap(0.5) }; nap(1); print(log().filter { !$0.hasPrefix("{") }); ok(!ints("icons").isEmpty, "读到桌面图标 \(ints("icons").count) 个"); shot("4-捏图标前")
if let q = arr("free").first { let i = (q[0] as! NSNumber).intValue; click(Array(d(Array(q.dropFirst()))), 2); nap(0.25); shot("5-捏碎"); nap(1); ok(ints("icons")[i] == 2, "图标捏碎"); nap(3); shot("6-碎后"); nap(8); ok(ints("icons")[i] == 0, "图标复原"); shot("7-复原") } else { bad("没有露出来的图标") }
let free = arr("free").count; open("boom"); nap(0.6); ok(free > 0 && ints("icons").filter { $0 == 2 }.count >= free, "全部震碎"); shot("8-全部震碎")
open("tool:glass"); let c = [NSScreen.screens[0].frame.width * K / 2, NSScreen.screens[0].frame.height * K * 0.4]; click(c, 3); nap(0.3); shot("9-敲玻璃"); open("tool:hand")
open("desk"); nap(1); print("恢复后窗口数", st()["wins"] ?? "?")
open("hide"); nap(0.5); ok(!shown(), "收起"); for k in [true, false] { let e = CGEvent(keyboardEventSource: nil, virtualKey: 11, keyDown: k); e?.flags = [.maskControl, .maskAlternate]; e?.post(tap: .cghidEventTap); nap(0.1) }; nap(1.5); ok(shown(), "快捷键 ⌃⌥B 叫回来")
open("quit"); nap(1.5); ok(kill(pid, 0) != 0, "退出")
print(fails == 0 ? "全部通过" : "失败 \(fails) 项"); exit(fails == 0 ? 0 : 1)
