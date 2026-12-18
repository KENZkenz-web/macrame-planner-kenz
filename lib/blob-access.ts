import { createHash } from 'node:crypto'
import { auth } from '@/lib/auth'
import { getPlannerUserId } from '@/lib/planner-auth'

export async function authorizePlannerFiles(request: Request, operation: 'upload' | 'read' | 'delete') {
  const userId = await getPlannerUserId(request)
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (operation !== 'read') {
    const origin = request.headers.get('origin')
    const context = await auth.$context
    if (!origin || !context.trustedOrigins.includes(origin)) return Response.json({ error: 'Forbidden' }, { status: 403 })
  }
  return `users/${createHash('sha256').update(userId).digest('hex')}/`
}

export function ownsPlannerPath(prefix: string, pathname: unknown): pathname is string {
  return typeof pathname === 'string' && pathname.startsWith(prefix) && /^[a-zA-Z0-9_-][a-zA-Z0-9._-]{0,179}$/.test(pathname.slice(prefix.length))
}

export function safeImageFile(file: FormDataEntryValue | null): file is File {
  return file instanceof File && file.size > 0 && file.size <= 4 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
}
