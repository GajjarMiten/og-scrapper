# Link Metadata Preview API (OG Scraper)

A robust Next.js backend API that allows you to extract Open Graph metadata (title, description, image, logo, etc.) from any URL. It normalizes the data into a standardized JSON format, making it ideal for link previews in applications (e.g., Flutter apps, sharing extensions).

## 🚀 Features

- **Metadata Extraction**: Scrapes `og:title`, `og:description`, `og:image`, and more.
- **Fail-safe Fallbacks**: Falls back to standard HTML tags (`<title>`, `meta description`) if OG tags are missing.
- **Image Analysis**: Calculates image dimensions and size (with a 5MB safety limit).
- **Redirect Handling**: Follows up to 5 redirects to reach the final destination.
- **Secure**: Simple token-based authentication via headers.
- **Standardized Response**: Response structure follows a standardized JSON format.

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **HTML Parsing**: [Cheerio](https://cheerio.js.org/)
- **Image Processing**: `image-size`
- **Language**: TypeScript

## 📂 Project Structure

```bash
├── app
│   └── api
│       └── preview
│           └── route.ts    # Main API endpoint handler (GET /api/preview)
├── lib
│   ├── auth.ts             # Authentication logic (API Key validation)
│   ├── metadata.ts         # Core logical: fetching, parsing, and normalizing data
│   └── types.ts            # TypeScript definitions for the response schema
├── prd                     # Project requirements and documentation
├── .env                    # Environment variables (API Keys)
└── package.json
```

## 🏁 Getting Started

### 1. Installation

Clone the repository and install dependencies:

```bash
git clone <repo-url>
cd og-scrapper
npm install
```

### 2. Environment Setup

Create a `.env` file in the root directory and add your API Key:

```env
API_KEY=your_secure_password_here
```

### 3. Run Locally

Start the development server:

```bash
npm run dev
```

The API will be available at `http://localhost:3000/api/preview`.

## 🔌 API Reference

### Get Link Preview

**Endpoint**: `GET /api/preview`

**Query Parameters**:

| Parameter | Type   | Required | Description |
| :-------- | :----- | :------- | :---------- |
| `url`     | string | Yes      | The target URL to extract metadata from. |

**Authentication**:

You must provide the API key in one of the following headers:
- `x-api-key`: `your_secure_password_here`
- `Authorization`: `Bearer your_secure_password_here`

### Response Schema

The API returns a JSON object containing the normalized metadata.

**Example Request:**

```bash
curl -H "x-api-key: your_secret_key" "http://localhost:3000/api/preview?url=https://flutter.dev"
```

**Example Response:**

```json
{
  "status": "success",
  "data": {
    "lang": "en",
    "author": null,
    "title": "Flutter - Build apps for any screen",
    "publisher": "flutter.dev",
    "image": {
      "url": "https://storage.googleapis.com/cms-storage-bucket/704dd....png",
      "type": "png",
      "size": 9625,
      "height": 461,
      "width": 937,
      "size_pretty": "9.63 kB"
    },
    "date": null,
    "url": "https://flutter.dev/",
    "description": "Flutter transforms the entire app development process. Build, test, and deploy beautiful mobile, web, desktop, and embedded apps from a single codebase.",
    "logo": {
      "url": "https://flutter.dev/favicon.ico",
      "type": "ico",
      "size": 15086,
      "height": 32,
      "width": 32,
      "size_pretty": "14.73 kB"
    }
  },
  "statusCode": 200,
  "redirects": [],
  "headers": {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "max-age=3600"
  }
}
```

### Error Handling

| Status Code | Message | Description |
| :--- | :--- | :--- |
| `400` | `Invalid URL` | The `url` parameter is missing. |
| `401` | `API key required` | Missing or invalid API key. |
| `500` | `Failed to fetch target URL` | Unable to reach the target URL or other internal error. |
