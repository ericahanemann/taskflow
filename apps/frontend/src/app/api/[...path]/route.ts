import { type NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:3001/api";

/**
 * API Route Handler - Proxies all /api/* requests to the NestJS backend
 * This avoids CORS issues and allows httpOnly cookies to work seamlessly
 */
async function handler(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const { path } = await params;
    const pathname = path.join("/");

    // Build target URL
    const url = new URL(`${BACKEND_URL}/${pathname}`);

    // Forward query parameters
    request.nextUrl.searchParams.forEach((value, key) => {
      url.searchParams.append(key, value);
    });

    // Forward headers
    const headers = new Headers();
    request.headers.forEach((value, key) => {
      // Skip host and connection headers
      if (!["host", "connection"].includes(key.toLowerCase())) {
        headers.set(key, value);
      }
    });

    // Build request options
    const options: RequestInit = {
      method: request.method,
      headers,
      credentials: "include",
    };

    // Forward body for non-GET requests
    if (request.method !== "GET" && request.method !== "HEAD") {
      const contentType = request.headers.get("content-type");

      if (contentType?.includes("multipart/form-data")) {
        // Forward FormData as-is
        options.body = await request.formData();
      } else if (contentType?.includes("application/json")) {
        // Forward JSON body
        const body = await request.text();
        if (body) {
          options.body = body;
        }
      } else {
        // Forward raw body
        const body = await request.arrayBuffer();
        if (body.byteLength > 0) {
          options.body = body;
        }
      }
    }

    // Make request to backend
    const response = await fetch(url.toString(), options);

    // Forward response headers
    const responseHeaders = new Headers();
    response.headers.forEach((value, key) => {
      responseHeaders.set(key, value);
    });

    // Get response body
    const body = await response.arrayBuffer();

    // Return proxied response
    return new NextResponse(body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("[API Proxy] Error:", error);
    return NextResponse.json(
      { error: "Internal proxy error", message: String(error) },
      { status: 500 },
    );
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
