import { NextResponse } from 'next/server';

// There are no in-app WebSocket clients or a configured WebSocket server.
export async function GET() {
    return NextResponse.json(
        { message: 'WebSocket connections are not available on this deployment.' },
        { status: 426, headers: { Allow: 'GET' } },
    );
}
