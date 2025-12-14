export interface ImageMetadata {
    url: string;
    type?: string;
    size?: number;
    height?: number;
    width?: number;
    size_pretty?: string;
}

export interface LinkMetadata {
    lang: string | null;
    author: string | null;
    title: string | null;
    publisher: string | null;
    image: ImageMetadata | null;
    date: string | null;
    url: string;
    description: string | null;
    logo: ImageMetadata | null;
}

export interface LinkPreviewResponse {
    status: 'success' | 'error';
    data?: LinkMetadata;
    message?: string;
    statusCode: number;
    redirects?: string[];
    headers?: Record<string, string>;
}
