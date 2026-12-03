import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const width = 1200;
const height = 630;
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
	'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[character] ?? character);

function wrapTitle(title: string, maxCharacters: number): string[] {
	const lines: string[] = [];
	for (const word of title.split(/\s+/)) {
		const last = lines.length - 1;
		if (last >= 0 && `${lines[last]} ${word}`.length <= maxCharacters) lines[last] += ` ${word}`;
		else lines.push(word);
	}
	return lines;
}

function cardOverlay(title: string, date?: Date): Buffer {
	let lines = wrapTitle(title, 29);
	if (lines.length > 2) lines = wrapTitle(title, 38);
	if (lines.length > 3) lines = wrapTitle(title, 46);
	const fontSize = lines.length > 3 ? 42 : lines.length > 2 ? 50 : 64;
	const lineHeight = Math.round(fontSize * 1.16);
	const firstBaseline = 488 - (lines.length - 1) * lineHeight;
	const label = date
		? date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
		: 'DAILY DEVOTIONS';
	const titleLines = lines.map((line, index) => `<tspan x="72" y="${firstBaseline + index * lineHeight}">${escapeXml(line)}</tspan>`).join('');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
		<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="30%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".6"/></linearGradient></defs>
		<rect width="${width}" height="${height}" fill="#000" opacity=".38"/>
		<rect width="${width}" height="${height}" fill="url(#shade)"/>
		<text x="180" y="122" fill="#fff8f0" font-family="Arial, DejaVu Sans, sans-serif" font-size="36" font-weight="700" letter-spacing="3">SPIRIT ARMY</text>
		<text fill="#fff8f0" font-family="Arial, DejaVu Sans, sans-serif" font-size="${fontSize}" font-weight="700">${titleLines}</text>
		<rect x="72" y="521" width="92" height="4" rx="2" fill="#f6b580"/>
		<text x="72" y="574" fill="#f6b580" font-family="Arial, DejaVu Sans, sans-serif" font-size="32" font-weight="700">${escapeXml(label)}</text>
	</svg>`;
	return Buffer.from(svg);
}

export const getStaticPaths = (async () => {
	const devotions = await getCollection('devotions');
	return [
		{ params: { name: 'home' }, props: { image: '/images/devotions/tb5.jpg', title: 'Knowing The Holy Spirit' } },
		...devotions.map((devotion) => ({
			params: { name: devotion.id },
			props: { image: devotion.data.thumbnail, title: devotion.data.title, date: devotion.data.date },
		})),
	];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
	const { image, title, date } = props as { image: string; title: string; date?: Date };
	const source = await readFile(resolve('public', image.slice(1)));
	const logo = await sharp(await readFile(resolve('public/favicon.svg'))).resize(88, 88).png().toBuffer();
	const preview = await sharp(source)
		.resize(width, height, { fit: 'cover', position: 'centre' })
		.composite([
			{ input: cardOverlay(title, date), blend: 'over' },
			{ input: logo, left: 72, top: 64, blend: 'over' },
		])
		.jpeg({ quality: 85 })
		.toBuffer();

	return new Response(new Uint8Array(preview), { headers: { 'Content-Type': 'image/jpeg' } });
};
