import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';

/** One uploaded JPG supplies the page image and a generated social preview. */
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
		version,
		width: metadata.width,
		height: metadata.height,
	};
}

export function getSocialPreviewSrc(key: string, imageVersion: string, title: string, date?: Date) {
	const version = createHash('sha256')
		.update(JSON.stringify([imageVersion, title, date?.toISOString(), 'social-card-v4']))
		.digest('hex').slice(0, 12);
	return `/images/social/${key}.jpg?v=${version}`;
}
