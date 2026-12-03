function wrapText(context: CanvasRenderingContext2D, text: string, width: number): string[] {
	const lines: string[] = [];
	for (const paragraph of text.trim().split(/\n+/)) {
		let line = '';
		for (const word of paragraph.trim().split(/\s+/)) {
			const next = line ? `${line} ${word}` : word;
			if (line && context.measureText(next).width > width) {
				lines.push(line);
				line = word;
			} else line = next;
		}
		if (line) lines.push(line);
	}
	return lines;
}

export async function downloadPrayerImage(banner: HTMLElement, filename: string): Promise<void> {
	const image = banner.querySelector('img');
	if (!(image instanceof HTMLImageElement)) throw new Error('Prayer image is missing.');
	await image.decode();
	await document.fonts.ready;

	const canvas = document.createElement('canvas');
	const size = 1080;
	canvas.width = canvas.height = size;
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Image downloads are unavailable.');

	// Match the square crop and tint shown on the page.
	const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight) * 1.02;
	const width = image.naturalWidth * scale;
	const height = image.naturalHeight * scale;
	context.save();
	context.filter = 'blur(4px)';
	context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
	context.restore();
	const bannerStyle = getComputedStyle(banner);
	const overlay = context.createLinearGradient(0, 0, size, size);
	overlay.addColorStop(0, bannerStyle.getPropertyValue('--prayer-overlay-start').trim());
	overlay.addColorStop(1, bannerStyle.getPropertyValue('--prayer-overlay-end').trim());
	context.fillStyle = overlay;
	context.fillRect(0, 0, size, size);

	const caption = banner.querySelector('.prayer-caption');
	if (!(caption instanceof HTMLElement)) throw new Error('Prayer text is missing.');
	const captionStyle = getComputedStyle(caption);
	const fontFamily = captionStyle.fontFamily;
	const prayer = caption.querySelector('p')?.textContent?.trim() ?? '';
	const label = caption.querySelector('.prayer-label');
	const reference = caption.querySelector('.prayer-reference');
	const domain = caption.querySelector('.prayer-domain');
	const logo = caption.querySelector('svg.prayer-logo');
	let fontSize = 56;
	let lines: string[] = [];
	do {
		context.font = `${fontSize}px ${fontFamily}`;
		lines = prayer ? wrapText(context, prayer, 880) : [];
		if (lines.length * fontSize * 1.4 <= 520) break;
		fontSize -= 2;
	} while (fontSize > 12);

	context.textAlign = 'center';
	context.textBaseline = 'top';
	const lineHeight = fontSize * 1.4;
	const labelHeight = label ? (reference ? 132 : 84) : 0;
	const logoHeight = logo ? 120 : 0;
	const groupTop = Math.max(96, (size - 140 - logoHeight - labelHeight - lines.length * lineHeight) / 2);
	const top = groupTop + logoHeight;
	if (logo) {
		context.save();
		context.translate((size - 88) / 2, groupTop);
		context.scale(88 / 64, 88 / 64);
		logo.querySelectorAll('path').forEach((element) => {
			const path = new Path2D(element.getAttribute('d') ?? '');
			const style = getComputedStyle(element);
			if (style.fill !== 'none') { context.fillStyle = style.fill; context.fill(path); }
			if (style.stroke !== 'none') {
				context.strokeStyle = style.stroke;
				context.lineWidth = parseFloat(style.strokeWidth);
				context.lineCap = 'round';
				context.lineJoin = 'round';
				context.stroke(path);
			}
		});
		context.restore();
	}
	if (label) {
		context.font = `48px ${fontFamily}`;
		context.fillStyle = getComputedStyle(label).color;
		context.fillText(label.textContent ?? "Today's Prayer", size / 2, top);
	}
	if (reference) {
		context.font = `36px ${fontFamily}`;
		context.fillStyle = getComputedStyle(reference).color;
		context.fillText(reference.textContent ?? '', size / 2, top + 62);
	}
	context.font = `${fontSize}px ${fontFamily}`;
	context.fillStyle = captionStyle.color;
	context.textAlign = 'left';
	lines.forEach((line, index) => context.fillText(line, 100, top + labelHeight + index * lineHeight));
	context.fillStyle = label ? getComputedStyle(label).color : '#f6b580';
	context.fillRect((size - 108) / 2, size - 128, 108, 2);
	context.textAlign = 'center';
	context.font = `46px ${fontFamily}`;
	context.textBaseline = 'bottom';
	context.fillStyle = domain ? getComputedStyle(domain).color : captionStyle.color;
	context.fillText(domain?.textContent ?? 'www.spiritarmy.com', size / 2, size - 60);

	const blob = await new Promise<Blob>((resolve, reject) => {
		canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Could not create image.')), 'image/jpeg', .92);
	});
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.append(link);
	link.click();
	link.remove();
	window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
