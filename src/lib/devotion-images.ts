import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';

/** One uploaded JPG supplies both the page image and its social preview. */
export async function getDevotionImage(src: string) {
	if (!/^\/images\/devotions\/[^/]+\.jpe?g$/i.test(src)) {
		throw new Error(`Devotion images must be JPG files in public/images/devotions: ${src}`);
	}
	const bytes = await readFile(resolve('public', src.slice(1)));
	const metadata = await imageMetadata(bytes, src);
	if (metadata.format !== 'jpg' && metadata.format !== 'jpeg') {
		throw new Error(`Expected a JPEG image: ${src}`);
	}
	const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
	return {
		src,
		previewSrc: `${src}?v=${version}`,
		width: metadata.width,
		height: metadata.height,
	};
}
