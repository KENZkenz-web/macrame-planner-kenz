'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Flower2, Leaf } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

export function AuthScreen() {
  const router = useRouter()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const result = mode === 'sign-up'
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })
      if (result.error) throw new Error('Unable to sign in with those details.')
      router.replace('/')
      router.refresh()
    } catch {
      setError('We could not complete that request. Check your details and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card paper-card">
        <div className="auth-mark"><Flower2 size={25} strokeWidth={1.25} /></div>
        <span className="small-cap">A LIFE, WELL TENDED</span>
        <h1>{mode === 'sign-in' ? 'Welcome back.' : 'A little space of your own.'}</h1>
        <p className="auth-copy">Your 2027 planner and personal memories, kept safely together.</p>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'sign-up' && <label>Your name<input autoComplete="name" maxLength={80} required value={name} onChange={(event) => setName(event.target.value)} /></label>}
          <label>Email address<input autoComplete="email" type="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} type="password" minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-action auth-submit" disabled={pending} type="submit">{pending ? 'One moment…' : mode === 'sign-in' ? 'Sign in to your planner' : 'Create my account'}<Leaf size={15} /></button>
        </form>
        <button className="auth-switch" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError('') }}>
          {mode === 'sign-in' ? 'New here? Create your private planner' : 'Already have an account? Sign in'}
        </button>
        <p className="auth-privacy">Your entries and photos are only available to your account.</p>
      </section>
    </main>
  )
}
