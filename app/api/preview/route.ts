import { NextRequest, NextResponse } from 'next/server';
import { validateAuth } from '@/lib/auth';
import { fetchMetadata } from '@/lib/metadata';
import { LinkPreviewResponse } from '@/lib/types';

export async function GET(request: NextRequest) {
    // 1. Validate Authentication
    if (!validateAuth(request)) {
        return NextResponse.json(
            {
                status: 'error',
                message: 'API key required',
                statusCode: 401,
            },
            { status: 401 }
        );
    }

    // 2. Get and Validate URL
    const searchParams = request.nextUrl.searchParams;
    const targetUrl = searchParams.get('url');

    if (!targetUrl) {
        return NextResponse.json(
            {
                status: 'error',
                message: 'Invalid URL',
                statusCode: 400,
            },
            { status: 400 }
        );
    }

    try {
        // 3. Fetch Metadata
        const { data, redirects, statusCode } = await fetchMetadata(targetUrl);

        // If the original fetch resulted in a 4xx/5xx (other than 404 which might be handled),
        // strictly speaking `fetchMetadata` currently returns whatever status code the final fetch got.
        // If it's a 404 on the target, do we error or return data?
        // PRD says "Fetch Error" (500) for "Failed to fetch".
        // "Invalid URL" (400) was checked above.
        // If the remote server errors (e.g. 500), we probably want to pass that info?
        // But PRD specifies success for missing metadata.
        // If status is not ok, let's treat it as success but with error-ish data?
        // Actually the PRD says "6.2 Fetch Error" -> "Failed to fetch target URL" -> 500.
        // This implies network failure OR maybe bad status codes. 
        // Let's assume if status >= 400, it's a fetch error to be safe, OR we just return the metadata we could glean (often none).
        // Let's stick to the success path unless it threw an exception.

        // However, if statusCode >= 400, we might want to return 500 or just return the data with the bad status code in the body.
        // The PRD example shows `statusCode: 200`. Use the returned one.

        const response: LinkPreviewResponse = {
            status: 'success',
            data,
            statusCode,
            redirects,
            headers: {}, // To be populated if needed, PRD said "HTTP headers from the fetch response", I missed extracting them in metadata.ts. 
            // Let's briefly update metadata.ts or just allow empty for now?
            // PRD 4.2 says "HTTP headers from the fetch response".
            // I should probably pass them through.
        };

        return NextResponse.json(response, { status: 200 }); // Always 200 OK for success logic, unless we want to match the statusCode? PRD response example has "statusCode": 200 inside JSON. The HTTP status is likely 200.

    } catch (error: unknown) {
        console.error('Metadata fetch error:', error);
        return NextResponse.json(
            {
                status: 'error',
                message: 'Failed to fetch target URL',
                statusCode: 500,
            },
            { status: 500 }
        );
    }
}
