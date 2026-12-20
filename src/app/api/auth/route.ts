import { NextResponse } from 'next/server';

// 관리자 인증 비밀번호
const ADMIN_CODE = '1120';

export async function POST(request: Request) {
  try {
    const { code } = await request.json();
    if (code === ADMIN_CODE) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'Invalid code' }, { status: 401 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
