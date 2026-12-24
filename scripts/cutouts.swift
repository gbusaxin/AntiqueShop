// Cuts the piece out of its photo with the model built into macOS (14 or newer). Run by cutouts.mjs:
//   swift cutouts.swift photo.webp piece.png [photo.webp piece.png …]
import CoreImage
import Foundation
import Vision

let context = CIContext()
let srgb = CGColorSpace(name: CGColorSpace.sRGB)!

func cutOut(_ photo: String, to file: String) throws -> String {
  guard let image = CIImage(contentsOf: URL(fileURLWithPath: photo), options: [.applyOrientationProperty: true]) else { return "unreadable" }
  let handler = VNImageRequestHandler(ciImage: image)
  let request = VNGenerateForegroundInstanceMaskRequest()
  try handler.perform([request])
  guard let result = request.results?.first else { return "no piece found" }
  let piece = CIImage(cvPixelBuffer: try result.generateMaskedImage(ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: false))

  let width = Int(piece.extent.width), height = Int(piece.extent.height)
  var pixels = [UInt8](repeating: 0, count: width * height * 4)
  context.render(piece, toBitmap: &pixels, rowBytes: width * 4, bounds: piece.extent, format: .RGBA8, colorSpace: srgb)
  var left = width, right = -1, top = height, bottom = -1
  for y in 0..<height {
    for x in 0..<width where pixels[(y * width + x) * 4 + 3] > 24 {
      left = min(left, x); right = max(right, x); top = min(top, y); bottom = max(bottom, y)
    }
  }
  if right < 0 { return "no piece found" }
  // A piece that runs out of the photo would end in a straight cut
  if left < 2 || top < 2 || right > width - 3 || bottom > height - 3 { return "cropped by the photo's edge" }

  // Bitmap rows count from the top, Core Image from the bottom
  let box = CGRect(x: left, y: height - 1 - bottom, width: right - left + 1, height: bottom - top + 1)
  try context.writePNGRepresentation(of: piece.cropped(to: box), to: URL(fileURLWithPath: file), format: .RGBA8, colorSpace: srgb)
  return "ok"
}

let arguments = Array(CommandLine.arguments.dropFirst())
for i in stride(from: 0, to: arguments.count - 1, by: 2) {
  autoreleasepool {
    let outcome = (try? cutOut(arguments[i], to: arguments[i + 1])) ?? "failed"
    if outcome != "ok" { print("\(arguments[i]): \(outcome)") }
  }
}
