import { NextResponse } from 'next/server';

// Vercel Functions do not support a process-owned WebSocket server. Keeping
// this route as a fast response prevents upgrade attempts from holding a
// serverless function open. There are no in-app WebSocket clients.
export async function GET() {
    return NextResponse.json(
        { message: 'WebSocket connections are not available on this deployment.' },
        { status: 426, headers: { Allow: 'GET' } },
    );
}
