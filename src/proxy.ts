export { auth as proxy } from "@/lib/auth"

export const config = {
  matcher: ["/books/:path*", "/profile/:path*", "/api/books/:path*", "/api/chapters/:path*", "/api/knowledge-points/:path*"],
}
