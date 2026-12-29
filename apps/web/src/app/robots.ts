import type { MetadataRoute } from 'next';
import { site } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // Filtered lists repeat the same jobs endlessly. The jobs themselves are in the sitemap.
    rules: { userAgent: '*', allow: '/', disallow: ['/*?', '/saved'] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
