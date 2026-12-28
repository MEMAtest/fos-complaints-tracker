import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/insights/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/pricing', '/analysis', '/root-causes', '/comparison', '/advisor', '/check', '/cmc', '/articles', '/articles/*', '/insights', '/insights/', '/insights/*'],
      disallow: ['/login', '/register', '/complaints', '/board-pack', '/imports', '/settings', '/api/'],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
