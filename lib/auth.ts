export function validateAuth(req: Request): boolean {
    const apiKey = process.env.API_KEY;

    if (!apiKey) {
        console.warn('API_KEY is not set in environment variables. Denying all requests.');
        return false;
    }

    // Check x-api-key header
    const headerApiKey = req.headers.get('x-api-key');
    if (headerApiKey === apiKey) {
        return true;
    }

    // Check Authorization Bearer token
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        if (token === apiKey) {
            return true;
        }
    }

    return false;
}
