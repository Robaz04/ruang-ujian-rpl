import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (path === '/admin') {
    return NextResponse.redirect(new URL('/admin/dashboard', request.url))
  }
  if (path.startsWith('/admin') && path !== '/admin/login' && !request.cookies.has('admin_session')) {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }
  const studentPages = path === '/' || path === '/ujian' || path === '/selesai'
  if (studentPages && (!request.cookies.has('mhs_session') || request.cookies.has('admin_session'))) {
    return NextResponse.redirect(new URL(request.cookies.has('admin_session') ? '/admin/dashboard' : '/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/', '/admin/:path*', '/ujian', '/selesai'],
}
