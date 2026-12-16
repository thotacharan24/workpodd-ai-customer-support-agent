import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const allowedMethods: Record<string, string[]> = {
  customers: ["GET"],
  metrics: ["GET"],
  logs: ["GET"],
  refund: ["POST"],
  chat: ["POST"],
};

/**
 * Proxies only the frontend's required API operations to the private FastAPI
 * service. Administrative endpoints such as /seed and framework endpoints
 * such as /docs are deliberately not exposed through this public proxy.
 */
async function forwardToBackend(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const { path } = await context.params;
  const route = path.join("/");
  const methods = allowedMethods[route];

  if (!methods) {
    return NextResponse.json({ error: "API route not found." }, { status: 404 });
  }

  if (!methods.includes(request.method)) {
    return NextResponse.json(
      { error: "Method not allowed." },
      { status: 405, headers: { Allow: methods.join(", ") } }
    );
  }

  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return NextResponse.json(
      { error: "The backend service binding (BACKEND_URL) is not configured." },
      { status: 503 }
    );
  }

  const target = new URL(
    route.split("/").map((segment) => encodeURIComponent(segment)).join("/"),
    `${backendUrl.replace(/\/+$/, "")}/`
  );
  target.search = request.nextUrl.search;

  const headers = new Headers();
  for (const name of ["accept", "content-type", "authorization"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "POST" ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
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
      headers: responseHeaders,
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
export const POST = forwardToBackend;
