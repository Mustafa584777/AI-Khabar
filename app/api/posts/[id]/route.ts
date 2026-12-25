import { ServerStorage } from '@/lib/server-storage';
import { sanitizePackForPublic } from '@/lib/pack-security';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    let decodedId = id;
    try {
      decodedId = decodeURIComponent(id);
    } catch {}

    const post =
      (await ServerStorage.getPostById(id)) ||
      (await ServerStorage.getPostById(decodedId)) ||
      (await ServerStorage.getPostBySlug(decodedId)) ||
      (await ServerStorage.getPostBySlug(id));

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        {
          status: 404,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          },
        }
      );
    }
    return NextResponse.json(
      { success: true, post: sanitizePackForPublic(post) },
      {
        headers: {
          'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    let decodedId = id;
    try {
      decodedId = decodeURIComponent(id);
    } catch {}

    const authHeader = req.headers.get('Authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;

    const body = await req.json();

    const existing =
      (await ServerStorage.getPostById(id)) ||
      (await ServerStorage.getPostById(decodedId)) ||
      (await ServerStorage.getPostBySlug(decodedId)) ||
      (await ServerStorage.getPostBySlug(id));

    const targetId = existing?.id || id;

    if (body.action === 'copy') {
      await ServerStorage.incrementCopyCount(targetId, token);
    }

    const updated = await ServerStorage.getPostById(targetId);
    return NextResponse.json({ success: true, post: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
