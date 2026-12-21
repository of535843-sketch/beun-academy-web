import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { isValidIsoDate } from './utils/format-date';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const announcements = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/announcements' }),
  schema: z.object({
    title: z.string().trim().min(1, 'Duyuru başlığı zorunludur.'),
    slug: z
      .string()
      .trim()
      .regex(SLUG_PATTERN, 'Slug yalnızca küçük harf, rakam ve tire içermelidir.')
      .optional(),
    date: z
      .string()
      .trim()
      .refine((value) => isValidIsoDate(value), {
        message: 'Tarih geçerli ISO YYYY-MM-DD biçiminde olmalıdır.',
      }),
    updatedAt: z
      .string()
      .trim()
      .refine((value) => isValidIsoDate(value), {
        message: 'Güncelleme tarihi geçerli ISO YYYY-MM-DD biçiminde olmalıdır.',
      })
      .nullable()
      .optional(),
    summary: z.string().trim().min(1, 'Duyuru özeti zorunludur.'),
    category: z.enum(['Uygulama', 'Sürüm', 'Bakım', 'Duyuru']),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    version: z.string().trim().min(1).optional(),
    coverImage: z
      .object({
        src: z.string().trim().min(1, 'Kapak görseli yolu zorunludur.'),
        alt: z.string().trim().min(1, 'Kapak görseli alt metni zorunludur.'),
      })
      .optional(),
  }),
});

export const collections = {
  announcements,
};
