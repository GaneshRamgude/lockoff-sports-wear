import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, revokeAllUserSessions, revokeCurrentSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const all = req.nextUrl.searchParams.get('all') === 'true';
  if (all) {
    const user = await getCurrentUser();
    if (user) {
      await revokeAllUserSessions(user.id);
    } else {
      await revokeCurrentSession();
    }
  } else {
    await revokeCurrentSession();
  }
  return NextResponse.json({ loggedOut: true });
}
