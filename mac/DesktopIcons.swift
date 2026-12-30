// 向访达询问桌面图标的位置，再取图标图片。只读，不移动、不修改任何文件
import AppKit
import QuickLookThumbnailing

final class DesktopIcons {
    private var cache: [String: String] = [:], busy = false
    private let script = "const f=Application('Finder'),i=f.desktop.items;JSON.stringify([i.url(),i.desktopPosition()])"

    func read(screen: NSScreen, scale: CGFloat, done: @escaping ([[String: Any]], String?) -> Void) {
        if busy { return }; busy = true
        let f = screen.frame, wall = Wallpaper(screen: screen, scale: scale)
        DispatchQueue.global(qos: .userInitiated).async {
            let p = Process(), o = Pipe(), e = Pipe(); p.executableURL = URL(fileURLWithPath: "/usr/bin/osascript"); p.arguments = ["-l", "JavaScript", "-e", self.script]; p.standardOutput = o; p.standardError = e
            func end(_ l: [[String: Any]], _ s: String?) { DispatchQueue.main.async { self.busy = false; done(l, s) } }
            do { try p.run() } catch { return end([], error.localizedDescription) }
            let d = o.fileHandleForReading.readDataToEndOfFile(), er = e.fileHandleForReading.readDataToEndOfFile(); p.waitUntilExit()
            guard p.terminationStatus == 0, let a = try? JSONSerialization.jsonObject(with: d) as? [Any], a.count == 2, let u = a[0] as? [String], let q = a[1] as? [Any] else { return end([], String(data: er, encoding: .utf8) ?? "?") }
            note("访达返回 " + (String(data: d, encoding: .utf8) ?? "").prefix(400))
            let v = Self.view(), S = v.size, W = max(S + 36, min(v.grid + S * 0.55, S + 70)), H = S + v.text * 2 + 18; var r: [[String: Any]] = []
            for (i, s) in u.enumerated() where i < q.count && r.count < 200 {
                guard let url = URL(string: s), let c = Self.point(q[i]) else { continue }  // 图标中心，主屏左上角为原点
                guard c.x > 0, c.y > 0, c.x < f.width, c.y < f.height, let img = self.image(url, S, scale) else { continue }
                let cell = CGRect(x: c.x - W / 2, y: c.y - S / 2 - 4, width: W, height: H), k = scale
                r.append(["id": "\(Int(c.x))_\(Int(c.y))_\(url.lastPathComponent.hashValue)", "x": (c.x - S / 2) * k, "y": (c.y - S / 2) * k, "s": S * k, "img": img, "c": [cell.minX * k, cell.minY * k, cell.width * k, cell.height * k], "patch": wall.patch(cell) as Any? ?? NSNull()])
            }
            end(r, nil)
        }
    }
    private static func point(_ v: Any) -> CGPoint? {                                        // 访达可能给 {x,y}，也可能给 [x,y]
        if let d = v as? [String: Any], let x = d["x"] as? Double, let y = d["y"] as? Double { return CGPoint(x: x, y: y) }
        if let a = v as? [Double], a.count == 2 { return CGPoint(x: a[0], y: a[1]) }; return nil
    }
    /// 访达里设置的桌面图标大小、间距、文字大小
    private static func view() -> (size: CGFloat, grid: CGFloat, text: CGFloat) {
        let d = UserDefaults(suiteName: "com.apple.finder")?.dictionary(forKey: "DesktopViewSettings")?["IconViewSettings"] as? [String: Any]
        func n(_ k: String, _ v: Double) -> CGFloat { CGFloat((d?[k] as? NSNumber)?.doubleValue ?? v) }
        return (n("iconSize", 64), n("gridSpacing", 54), n("textSize", 12))
    }
    private func image(_ u: URL, _ s: CGFloat, _ k: CGFloat) -> String? {
        let key = "\(u.path)|\(s)|\(k)"; if let c = cache[key] { return c }
        var img: CGImage?
        if u.isFileURL, !u.hasDirectoryPath {                                                       // 图片、视频等显示预览图，和访达一致
            let q = QLThumbnailGenerator.Request(fileAt: u, size: CGSize(width: s, height: s), scale: k, representationTypes: .thumbnail), w = DispatchSemaphore(value: 0); q.iconMode = true
            QLThumbnailGenerator.shared.generateBestRepresentation(for: q) { t, _ in img = t?.cgImage; w.signal() }; _ = w.wait(timeout: .now() + 3)
        }
        let n = Int(s * k); guard let c = CGContext(data: nil, width: n, height: n, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        c.interpolationQuality = .high
        if let i = img { let z = min(CGFloat(n) / CGFloat(i.width), CGFloat(n) / CGFloat(i.height)), w = CGFloat(i.width) * z, h = CGFloat(i.height) * z; c.draw(i, in: CGRect(x: (CGFloat(n) - w) / 2, y: (CGFloat(n) - h) / 2, width: w, height: h)) }
        else { let i = NSWorkspace.shared.icon(forFile: u.path); var r = NSRect(x: 0, y: 0, width: n, height: n); if let g = i.cgImage(forProposedRect: &r, context: nil, hints: nil) { c.draw(g, in: CGRect(x: 0, y: 0, width: n, height: n)) } }
        guard let g = c.makeImage(), let s = png(g) else { return nil }; cache[key] = s; return s
    }
}
func png(_ i: CGImage) -> String? { NSBitmapImageRep(cgImage: i).representation(using: .png, properties: [:]).map { "data:image/png;base64," + $0.base64EncodedString() } }

/// 按系统的铺法重画一份壁纸，图标捏碎时垫在下面。动态壁纸和视频壁纸对不准，就不垫，由画面露出银河
final class Wallpaper {
    private var img: CGImage?; private let k: CGFloat
    init(screen: NSScreen, scale: CGFloat) {
        k = scale; let ws = NSWorkspace.shared, o = ws.desktopImageOptions(for: screen) ?? [:]
        guard let u = ws.desktopImageURL(for: screen), let s = CGImageSourceCreateWithURL(u as CFURL, nil), CGImageSourceGetCount(s) == 1, let i = CGImageSourceCreateImageAtIndex(s, 0, nil) else { note("壁纸无法直接读取，改用银河"); return }
        let W = screen.frame.width * scale, H = screen.frame.height * scale, w = CGFloat(i.width), h = CGFloat(i.height)
        guard let c = CGContext(data: nil, width: Int(W), height: Int(H), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return }
        if let f = (o[.fillColor] as? NSColor)?.usingColorSpace(.sRGB) { c.setFillColor(f.cgColor); c.fill(CGRect(x: 0, y: 0, width: W, height: H)) }
        let m = (o[.imageScaling] as? NSNumber).flatMap { NSImageScaling(rawValue: $0.uintValue) } ?? .scaleProportionallyUpOrDown, clip = (o[.allowClipping] as? NSNumber)?.boolValue ?? true
        var a = W, b = H; if m == .scaleNone { a = w; b = h } else if m != .scaleAxesIndependently { let z = clip ? max(W / w, H / h) : min(W / w, H / h); a = w * z; b = h * z }
        c.interpolationQuality = .high; c.draw(i, in: CGRect(x: (W - a) / 2, y: (H - b) / 2, width: a, height: b)); img = c.makeImage()
    }
    func patch(_ r: CGRect) -> String? { img?.cropping(to: CGRect(x: r.minX * k, y: r.minY * k, width: r.width * k, height: r.height * k).integral).flatMap(png) }
}
