import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const source = await readFile(new URL('../public/favicon.svg', import.meta.url));
const publicFile = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

function icoBitmap(rgba, size) {
	const maskStride = Math.ceil(size / 32) * 4;
	const bitmap = Buffer.alloc(40 + size * size * 4 + maskStride * size);
	bitmap.writeUInt32LE(40, 0);
	bitmap.writeInt32LE(size, 4);
	bitmap.writeInt32LE(size * 2, 8);
	bitmap.writeUInt16LE(1, 12);
	bitmap.writeUInt16LE(32, 14);
	bitmap.writeUInt32LE(size * size * 4, 20);

	for (let row = 0; row < size; row++) {
		for (let x = 0; x < size; x++) {
			const sourcePixel = ((size - row - 1) * size + x) * 4;
			const targetPixel = 40 + (row * size + x) * 4;
			bitmap[targetPixel] = rgba[sourcePixel + 2];
			bitmap[targetPixel + 1] = rgba[sourcePixel + 1];
			bitmap[targetPixel + 2] = rgba[sourcePixel];
			bitmap[targetPixel + 3] = rgba[sourcePixel + 3];
			if (rgba[sourcePixel + 3] < 128) {
				bitmap[40 + size * size * 4 + row * maskStride + Math.floor(x / 8)] |= 0x80 >> (x % 8);
			}
		}
	}
	return bitmap;
}

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(async (size) => {
	const rgba = await sharp(source).resize(size, size).ensureAlpha().raw().toBuffer();
	return icoBitmap(rgba, size);
}));
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
for (const [index, bitmap] of images.entries()) {
	const entry = 6 + index * 16;
	header[entry] = sizes[index];
	header[entry + 1] = sizes[index];
	header.writeUInt16LE(1, entry + 4);
	header.writeUInt16LE(32, entry + 6);
	header.writeUInt32LE(bitmap.length, entry + 8);
	header.writeUInt32LE(offset, entry + 12);
	offset += bitmap.length;
}
const ico = Buffer.concat([header, ...images]);
await Promise.all([
	writeFile(publicFile('favicon.ico'), ico),
	writeFile(publicFile('favicon-dove.ico'), ico),
	sharp(source).resize(48, 48).png().toFile(publicFile('favicon-dove-48.png')),
	sharp(source).resize(180, 180).png().toFile(publicFile('apple-touch-icon.png')),
]);
