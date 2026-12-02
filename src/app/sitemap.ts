import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Bạn có thể query thêm danh sách slug tướng/trang bị từ Supabase ở đây
    return [
        { url: 'https://namlav.me', lastModified: new Date(), priority: 1 },
        { url: 'https://namlav.me/tuong', lastModified: new Date(), priority: 0.8 },
        { url: 'https://namlav.me/trang-bi', lastModified: new Date(), priority: 0.8 },
        { url: 'https://namlav.me/khac-che', lastModified: new Date(), priority: 0.8 },
    ];
}