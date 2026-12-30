import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.object({ gist: z.string(), body: z.array(z.string()) });

const step = z.object({
  title: z.string(),
  why: z.string(),
  code: z.string(),
  /** Optional digit-by-digit explanation, e.g. for `chmod 2775`. */
  digits: z
    .object({
      question: z.string(),
      items: z.array(z.object({ digit: z.string(), meaning: z.string() })),
    })
    .optional(),
});

const learning = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/learning' }),
  schema: z.object({
    title: z.string(),
    seoTitle: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    // Every section may be missing: an unwritten section is shown as unwritten.
    goal: text.optional(),
    environment: z
      .object({
        gist: z.string(),
        items: z.array(z.object({ name: z.string(), value: z.string() })),
      })
      .optional(),
    steps: z.object({ gist: z.string(), items: z.array(step) }).optional(),
    problems: text.optional(),
    lessons: text.optional(),
    next: text.optional(),
  }),
});

export const collections = { learning };
