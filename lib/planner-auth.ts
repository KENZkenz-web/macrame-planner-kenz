import { auth } from '@/lib/auth'

export async function getPlannerUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers })
  return session?.user?.id ?? null
}

export async function isTrustedPlannerMutation(request: Request): Promise<boolean> {
  const origin = request.headers.get('origin')
  if (!origin || origin === 'null') return false
  const context = await auth.$context
  return context.trustedOrigins.includes(origin)
}
