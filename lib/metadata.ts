import * as cheerio from 'cheerio';
import sizeOf from 'image-size';
import { LinkMetadata, ImageMetadata } from './types';

function formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'kB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function fetchImageMetadata(url: string | null): Promise<ImageMetadata | null> {
    if (!url) return null;
    if (!url.startsWith('http')) return { url };

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout for image

        const response = await fetch(url, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; OGScraper/1.0;)'
            }
        });
        clearTimeout(timeoutId);

        if (!response.ok) return { url };

        const contentType = response.headers.get('content-type');
        const contentLength = response.headers.get('content-length');
        const size = contentLength ? parseInt(contentLength, 10) : 0;

        // If fetch failed or size > 5MB, don't try to parse dimensions deeply if we haven't loaded it
        // But to get dimensions we need the buffer. 
        // Optimization: fetch only first chunk? image-size works with buffers.
        // For now, let's try to fetch relevant bytes.
        // But standard fetch doesn't support easy chunking without streams.
        // We will verify size first.

        if (size > 5 * 1024 * 1024) {
            return {
                url,
                type: contentType?.split('/')[1] || undefined,
                size,
                size_pretty: formatSize(size),
            };
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        let dimensions;
        try {
            dimensions = sizeOf(buffer);
        } catch {
            // Failed to get dimensions, maybe svg or unsupported
        }

        return {
            url,
            type: dimensions?.type || contentType?.split('/')[1] || undefined,
            size: buffer.length,
            height: dimensions?.height,
            width: dimensions?.width,
            size_pretty: formatSize(buffer.length)
        };
    } catch {
        return { url };
    }
}

export async function fetchMetadata(targetUrl: string): Promise<{ data: LinkMetadata; redirects: string[]; statusCode: number; headers: Record<string, string> }> {
    let url = targetUrl;
    if (!url.startsWith('http')) {
        url = `https://${url}`;
    }

    const redirects: string[] = [];
    let response: Response | null = null;
    let html = '';


    // Handle redirects manually up to 5 times
    for (let i = 0; i < 5; i++) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

            response = await fetch(url, {
                redirect: 'manual',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; OGScraper/1.0;)'
                },
                signal: controller.signal
            });
            clearTimeout(timeoutId);



            if (response.status >= 300 && response.status < 400) {
                const location = response.headers.get('location');
                if (location) {
                    redirects.push(url);
                    // Handle relative redirects
                    url = new URL(location, url).toString();
                    continue;
                }
            }

            break;
        } catch {
            throw new Error('Failed to fetch target URL');
        }
    }

    if (!response || !response.ok) {
        if (response && response.status === 404) {
            // Return empty data for 404? PRD says "Fetch Error" logic for errors, 
            // but "Missing Metadata" is not an error.
            // 6.2 Fetch Error message "Failed to fetch target URL" likely applies here
            // But let's look at 6.2 again. If fetch fails (network) throw.
            // If status is 404, is it an error or just empty?
            // PRD section 6.2 says "Failed to fetch target URL" for presumably 500s or network errors.
            // Let's assume non-200 is an error unless we want to parse 404 pages (unlikely).
            // Actually, if we get a 404 response, we can return that status code in the wrapper.
            // The caller will handle sending the JSON error response.
            // Let's just return what we have.
        }
        // We will let the caller handle the final status code application if it's an error. 
        // But we need to return the data structure.
        if (!response) throw new Error('Failed to fetch target URL');
    }

    const headers: Record<string, string> = {};
    if (response && response.headers) {
        response.headers.forEach((value, key) => {
            headers[key] = value;
        });
    }

    // If not HTML (e.g. PDF or Image), return minimal
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
        // Just return what we know
        return {
            data: {
                lang: null,
                author: null,
                title: url,
                publisher: new URL(url).hostname,
                image: null,
                date: null,
                url: url,
                description: null,
                logo: null
            },
            redirects,
            statusCode: response.status,
            headers
        };
    }

    html = await response.text();
    const $ = cheerio.load(html);

    // Extract Metadata
    const getMeta = (prop: string) => $(`meta[property="${prop}"]`).attr('content') || $(`meta[name="${prop}"]`).attr('content');

    const title = getMeta('og:title') || $('title').text() || null;
    const description = getMeta('og:description') || getMeta('description') || null;
    const image = getMeta('og:image');
    const publisher = getMeta('og:site_name') || new URL(url).hostname;
    const author = getMeta('author') || getMeta('article:author') || null;
    const lang = $('html').attr('lang') || getMeta('og:locale') || 'en';
    const date = getMeta('article:published_time') || getMeta('date') || null;

    // Icons
    let logoUrl = $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href');
    if (logoUrl && !logoUrl.startsWith('http')) {
        logoUrl = new URL(logoUrl, url).toString();
    }
    if (!logoUrl) {
        logoUrl = new URL('/favicon.ico', url).toString();
    }

    // Image Metadata
    let imageUrl = image;
    if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = new URL(imageUrl, url).toString();
    }



    const [imageMeta, logoMeta] = await Promise.all([
        fetchImageMetadata(imageUrl || null),
        fetchImageMetadata(logoUrl || null)
    ]);

    return {
        data: {
            lang,
            author,
            title,
            publisher,
            image: imageMeta,
            date,
            url,
            description,
            logo: logoMeta
        },
        redirects,
        statusCode: response.status,
        headers
    };
}

