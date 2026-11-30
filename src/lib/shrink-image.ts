'use client';

import type { ChangeEvent } from 'react';
import { checkFiles } from './input-limits';

/**
 * not in legacy (2026-11-30): big photos are scaled down in the browser before upload, so a
 * phone photo over the API's size cap still goes through and the upload is smaller. The API
 * still checks and resizes every image (bodhiraai-api src/storage/image-fit.ts); this only saves
 * the user a rejection and the bandwidth. GIFs (animation) and small images are left alone.
 */

const DEFAULT_SIDE = 2560;

const RESIZABLE = ['image/jpeg', 'image/png', 'image/webp'];

/** The file scaled to fit `maxSide` (same type and name), or the original when nothing to do. */
export async function shrinkImage(file: File, maxSide: number = DEFAULT_SIDE): Promise<File> {
  if (!RESIZABLE.includes(file.type)) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file; // not decodable here: let the API say what's wrong
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, file.type, 0.85));
  return blob && blob.size < file.size ? new File([blob], file.name, { type: file.type, lastModified: file.lastModified }) : file;
}

/**
 * `onChange` for an image `<input type="file">` (FILE.avatar, FILE.image, ...): the chosen images are
 * replaced by their scaled-down copies, then checked against the size cap like checkFiles(). The form
 * (and its Server Action) sends the smaller files.
 */
export function checkImage(spec: { kb: number; side: number }, maxFiles = 1) {
  return async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const files = [...(input.files ?? [])];
    if (files.length) {
      const out = await Promise.all(files.map((f) => shrinkImage(f, spec.side)));
      if (out.some((f, i) => f !== files[i])) {
        const dt = new DataTransfer();
        out.forEach((f) => dt.items.add(f));
        input.files = dt.files;
      }
    }
    checkFiles(spec.kb, maxFiles)({ currentTarget: input } as ChangeEvent<HTMLInputElement>);
  };
}
