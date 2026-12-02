export function getDevotionReflection(body: string | undefined): string {
	const section = body?.split(/^#{1,3}\s+/m).find((part) => /^Reflection\s*\r?\n/i.test(part));
	return section?.replace(/^Reflection\s*\r?\n/i, '').trim() ?? '';
}
