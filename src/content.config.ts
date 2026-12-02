import { glob } from 'astro/loaders';
import { defineCollection, z } from 'astro:content';

const devotions = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/devotions' }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		date: z.coerce.date(),
		reading: z.string(),
		scripture: z.string().trim().min(1).optional(),
		scriptureVersion: z.string().trim().min(1).default('KJV'),
		thumbnail: z.string().regex(/^\/images\/devotions\/[^/]+\.jpe?g$/i, 'Use a JPG in /images/devotions/.'),
		alt: z.string(),
		featured: z.boolean().default(false),
	}),
});

export const collections = { devotions };
