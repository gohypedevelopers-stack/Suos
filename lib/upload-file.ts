/**
 * Makes a picked/dropped file safe to upload.
 *
 * Browsers guess `file.type` from the file name and the operating system's
 * settings. On Windows that guess is sometimes empty or wrong (WebP/AVIF
 * especially), and files in a synced cloud folder (Google Drive, OneDrive)
 * that haven't finished downloading can't be read at all on the first try, so
 * the same image would fail a few times and then upload. Here the file's
 * first bytes decide the real type, and an unreadable file gets a clear
 * message instead of "wrong file type".
 */
export type PreparedUpload = { file: File; error?: undefined } | { file?: undefined; error: string }

export const UNREADABLE_FILE_MESSAGE =
  "This file couldn't be read yet. If it's in Google Drive or OneDrive, wait for it to finish downloading (or make it available offline), then try again."

function ascii(bytes: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...bytes.subarray(start, end))
}

/** The real media type from the file's first bytes, or null when unrecognised. */
export function sniffMediaType(bytes: Uint8Array): string | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(bytes, 1, 4) === "PNG") return "image/png"
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg"
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "image/webp"
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm"
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === "ftyp") {
    // ISO media: the "ftyp" box lists brands that say what's inside.
    const boxSize = Math.min(bytes.length, (bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3])
    const brands: string[] = [ascii(bytes, 8, 12)]
    for (let offset = 16; offset + 4 <= boxSize; offset += 4) brands.push(ascii(bytes, offset, offset + 4))
    if (brands.some((brand) => brand === "avif" || brand === "avis")) return "image/avif"
    // HEIC (iPhone photos) and QuickTime (.mov) aren't supported uploads.
    if (brands.some((brand) => ["heic", "heix", "hevc", "mif1", "msf1"].includes(brand))) return null
    if (brands[0] === "qt  ") return null
    return "video/mp4"
  }
  return null
}

export async function prepareUploadFile(file: File): Promise<PreparedUpload> {
  if (file.size === 0) return { error: UNREADABLE_FILE_MESSAGE }

  let head: Uint8Array
  try {
    head = new Uint8Array(await file.slice(0, 64).arrayBuffer())
  } catch {
    return { error: UNREADABLE_FILE_MESSAGE }
  }

  const detected = sniffMediaType(head)
  if (!detected || detected === file.type) return { file }
  // Same bytes, corrected type (wrapping a File doesn't copy its data).
  return { file: new File([file], file.name, { type: detected, lastModified: file.lastModified }) }
}
