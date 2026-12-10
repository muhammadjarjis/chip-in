export const MAX_SIDE = 1600

export function targetSize(w: number, h: number, maxSide = MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(w, h))
  return { w: Math.round(w * scale), h: Math.round(h * scale) }
}

export class UnsupportedImageError extends Error {}

/** Browser only. Shrinks photos to JPEG before upload; PDFs pass through untouched. */
export async function prepareImage(file: File): Promise<File> {
  if (file.type === 'application/pdf') return file
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // Typically HEIC on browsers that cannot decode it.
    throw new UnsupportedImageError('Foto tidak bisa dibuka')
  }
  const { w, h } = targetSize(bitmap.width, bitmap.height)
  const canvas = new OffscreenCanvas(w, h)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
  return new File([blob], 'struk.jpg', { type: 'image/jpeg' })
}
