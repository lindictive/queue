'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignUp() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    setLoading(false)

    if (error) {
      setError(error.message)
    } else if (data.user) {
      // Redirect to profile setup
      router.push('/profile/setup')
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="text-3xl font-bold text-foreground">
            Queue
          </Link>
          <h2 className="mt-6 text-2xl font-semibold text-foreground">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-foreground-muted">
            Start finding your gaming squad
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSignUp} className="mt-8 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-12 w-full rounded-xl bg-surface border border-border px-4 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-accent"
              placeholder="gamer@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="h-12 w-full rounded-xl bg-surface border border-border px-4 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-accent"
              placeholder="••••••••"
            />
            <p className="mt-1 text-xs text-foreground-muted">
              Must be at least 6 characters
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-full bg-accent px-8 font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-sm text-foreground-muted">
          Already have an account?{' '}
          <Link href="/auth/login" className="font-semibold text-accent hover:text-accent-hover">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
