import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://cronkit.io', lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    { url: 'https://cronkit.io/login', lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: 'https://cronkit.io/signup', lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
  ]
}
