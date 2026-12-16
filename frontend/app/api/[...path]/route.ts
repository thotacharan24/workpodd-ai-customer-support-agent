import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

/**
 * Proxies same-origin /api/* requests to the private FastAPI service.
 * BACKEND_URL is injected at runtime by the Vercel service binding.
 */
async function forwardToBackend(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    return NextResponse.json(
      { error: "The backend service binding (BACKEND_URL) is not configured." },
      { status: 503 }
    );
  }

  const { path } = await context.params;
  const target = new URL(
    path.map((segment) => encodeURIComponent(segment)).join("/"),
    `${backendUrl.replace(/\/+$/, "")}/`
  );
  target.search = request.nextUrl.search;

  const headers = new Headers();
  for (const name of ["accept", "content-type", "authorization"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual"
    });

    const responseHeaders = new Headers();
    for (const name of ["content-type", "content-disposition", "cache-control", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }

    const body =
      upstream.status === 204 || upstream.status === 304
        ? null
        : await upstream.arrayBuffer();

    return new NextResponse(body, {
      status: upstream.status,
      headers: responseHeaders
    });
  } catch (error) {
    console.error("Private backend proxy request failed:", error);
    return NextResponse.json(
      { error: "Unable to reach the backend service." },
      { status: 502 }
    );
  }
}

export const GET = forwardToBackend;
export const HEAD = forwardToBackend;
export const POST = forwardToBackend;
export const PUT = forwardToBackend;
export const PATCH = forwardToBackend;
export const DELETE = forwardToBackend;
export const OPTIONS = forwardToBackend;
