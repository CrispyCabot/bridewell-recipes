async function toJpeg(bitmap: ImageBitmap, maxSide: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('This device cannot prepare photos');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob === null ? reject(new Error('Could not read that photo')) : resolve(blob)), 'image/jpeg', quality),
  );
}

export async function resizePhoto(file: File): Promise<{ full: Blob; thumb: Blob }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    return { full: await toJpeg(bitmap, 2000, 0.85), thumb: await toJpeg(bitmap, 600, 0.8) };
  } finally {
    bitmap.close();
  }
}
