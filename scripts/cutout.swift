import Vision; import CoreImage; import AppKit
// Lifts the cat out of each photo with the on-device model in macOS 14 or later. Used by make-cutouts.py: cutout <out dir> <images...>
let out = URL(fileURLWithPath: CommandLine.arguments[1]), ctx = CIContext()
for path in CommandLine.arguments.dropFirst(2) {
  let url = URL(fileURLWithPath: path), name = url.deletingPathExtension().lastPathComponent
  autoreleasepool {
    guard let img = CIImage(contentsOf: url) else { print(name, "unreadable"); return }
    let h = VNImageRequestHandler(ciImage: img), animals = VNRecognizeAnimalsRequest(), mask = VNGenerateForegroundInstanceMaskRequest()
    do {
      try h.perform([mask, animals])
      guard let r = mask.results?.first else { print(name, "none"); return }
      let a = animals.results?.first
      // keep only the instance that overlaps the detected cat, so hands and toys are left behind when possible
      var keep = r.allInstances
      if r.allInstances.count > 1, let box = a?.boundingBox {
        var best = (0, 0.0)
        for i in r.allInstances {
          let m = try r.generateScaledMaskForImage(forInstances: IndexSet(integer: i), from: h), c = CIImage(cvPixelBuffer: m)
          let W: CGFloat = c.extent.width, H: CGFloat = c.extent.height
          let rect: CGRect = CGRect(x: box.minX * W, y: box.minY * H, width: box.width * W, height: box.height * H)
          var px = [Float](repeating: 0, count: 4)
          let avg = c.cropped(to: rect).applyingFilter("CIAreaAverage", parameters: [kCIInputExtentKey: CIVector(cgRect: rect)])
          ctx.render(avg, toBitmap: &px, rowBytes: 16, bounds: CGRect(x: avg.extent.minX, y: avg.extent.minY, width: 1, height: 1), format: .RGBAf, colorSpace: nil)
          if Double(px[0]) > best.1 { best = (i, Double(px[0])) }
        }
        if best.0 > 0 { keep = IndexSet(integer: best.0) }
      }
      let buf = try r.generateMaskedImage(ofInstances: keep, from: h, croppedToInstancesExtent: false), ci = CIImage(cvPixelBuffer: buf)
      try ctx.writePNGRepresentation(of: ci, to: out.appendingPathComponent(name + ".png"), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
      var line = "\(name) instances \(r.allInstances.count)"
      if let an = a {
        let label: String = an.labels.first?.identifier ?? "-", bb: CGRect = an.boundingBox
        let x: Double = Double(bb.minX), y: Double = 1.0 - Double(bb.maxY), w: Double = Double(bb.width), hh: Double = Double(bb.height)
        line += " animal \(label) \(x) \(y) \(w) \(hh)"
      }
      print(line)
    } catch { print(name, "error", error.localizedDescription) }
  }
}
