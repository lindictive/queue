'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const GAME_OPTIONS = [
  { id: 'valorant', name: 'Valorant' },
  { id: 'league-sr', name: 'League of Legends (SR)' },
  { id: 'league-tft', name: 'Teamfight Tactics' },
  { id: 'league-aram', name: 'League of Legends (ARAM)' },
]

const PLATFORM_OPTIONS = ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Mobile']

const VALORANT_RANKS = ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ascendant', 'Immortal', 'Radiant']
const LEAGUE_RANKS = ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Emerald', 'Diamond', 'Master', 'Grandmaster', 'Challenger']

const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary', 'Prefer not to say']

export default function ProfileSetup() {
  const [authLoading, setAuthLoading] = useState(true)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  // Check authentication and existing profile on load
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      // Check if user already has a profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single()

      if (profile) {
        // Profile already exists, redirect to dashboard
        router.push('/dashboard')
      } else {
        setAuthLoading(false)
      }
    }
    checkAuth()
  }, [supabase, router])

  // Form state
  const [displayName, setDisplayName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('')
  const [bio, setBio] = useState('')
  const [selectedGames, setSelectedGames] = useState<string[]>([])
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [gameRanks, setGameRanks] = useState<Record<string, string>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitLoading(true)
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Insert profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          display_name: displayName,
          age: parseInt(age),
          gender,
          bio,
          games: selectedGames,
          platforms: selectedPlatforms,
        })

      if (profileError) throw profileError

      // Insert game ranks
      for (const game of selectedGames) {
        if (gameRanks[game]) {
          await supabase
            .from('game_ranks')
            .insert({
              user_id: user.id,
              game,
              rank: gameRanks[game],
            })
        }
      }

      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message)
      setSubmitLoading(false)
    }
  }

  const toggleGame = (gameId: string) => {
    setSelectedGames(prev =>
      prev.includes(gameId)
        ? prev.filter(g => g !== gameId)
        : [...prev, gameId]
    )
  }

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    )
  }

  // Show loading state while checking auth
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-foreground-muted">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-2xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground">Set Up Your Profile</h1>
          <p className="mt-2 text-foreground-muted">
            Tell us about yourself and your gaming preferences
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Display Name */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Display Name *
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              className="h-12 w-full rounded-xl bg-surface border border-border px-4 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-accent"
              placeholder="GamerTag123"
            />
          </div>

          {/* Age & Gender */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Age *
              </label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
                min="18"
                max="100"
                className="h-12 w-full rounded-xl bg-surface border border-border px-4 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-accent"
                placeholder="25"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Gender *
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                required
                className="h-12 w-full rounded-xl bg-surface border border-border px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="">Select...</option>
                {GENDER_OPTIONS.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Bio (Optional)
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              className="w-full rounded-xl bg-surface border border-border px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-accent resize-none"
              placeholder="Tell others about your playstyle, favorite roles, or what you're looking for in teammates..."
            />
          </div>

          {/* Games */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              What games do you play? *
            </label>
            <div className="space-y-2">
              {GAME_OPTIONS.map(game => (
                <div key={game.id}>
                  <button
                    type="button"
                    onClick={() => toggleGame(game.id)}
                    className={`h-12 w-full rounded-xl border px-4 text-left font-medium transition-colors ${
                      selectedGames.includes(game.id)
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border bg-surface text-foreground hover:bg-surface-hover'
                    }`}
                  >
                    {game.name}
                  </button>

                  {/* Rank selection for ranked games */}
                  {selectedGames.includes(game.id) && game.id !== 'league-aram' && (
                    <div className="mt-2 ml-4">
                      <label className="block text-xs text-foreground-muted mb-1">
                        Your {game.name} rank
                      </label>
                      <select
                        value={gameRanks[game.id] || ''}
                        onChange={(e) => setGameRanks(prev => ({ ...prev, [game.id]: e.target.value }))}
                        className="h-10 w-full rounded-lg bg-surface border border-border px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                      >
                        <option value="">Select rank...</option>
                        {(game.id === 'valorant' ? VALORANT_RANKS : LEAGUE_RANKS).map(rank => (
                          <option key={rank} value={rank}>{rank}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Platforms */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              What platforms do you use? *
            </label>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_OPTIONS.map(platform => (
                <button
                  key={platform}
                  type="button"
                  onClick={() => togglePlatform(platform)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    selectedPlatforms.includes(platform)
                      ? 'bg-accent text-white'
                      : 'bg-surface text-foreground border border-border hover:bg-surface-hover'
                  }`}
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitLoading || selectedGames.length === 0 || selectedPlatforms.length === 0}
            className="h-14 w-full rounded-full bg-accent px-8 text-lg font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitLoading ? 'Creating profile...' : 'Complete Profile'}
          </button>
        </form>
      </div>
    </div>
  )
}
