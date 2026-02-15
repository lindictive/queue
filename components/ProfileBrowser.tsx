'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Profile {
  id: string
  display_name: string
  age: number
  gender: string
  bio: string | null
  photos: string[]
  games: string[]
  platforms: string[]
}

interface ProfileBrowserProps {
  currentUserId: string
}

export default function ProfileBrowser({ currentUserId }: ProfileBrowserProps) {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [photoIndex, setPhotoIndex] = useState(0)
  const supabase = createClient()

  // Filters
  const [selectedGame, setSelectedGame] = useState<string>('')
  const [selectedGender, setSelectedGender] = useState<string>('')

  useEffect(() => {
    fetchProfiles()
  }, [selectedGame, selectedGender])

  const fetchProfiles = async () => {
    setLoading(true)

    // Get profiles the user hasn't interacted with yet
    const { data: existingConnections } = await supabase
      .from('connections')
      .select('target_user_id')
      .eq('user_id', currentUserId)

    const excludedIds = existingConnections?.map(c => c.target_user_id) || []

    // Fetch profiles excluding self and already-connected users
    let query = supabase
      .from('profiles')
      .select('*')
      .neq('id', currentUserId)

    // Only add exclusion if there are IDs to exclude
    if (excludedIds.length > 0) {
      query = query.not('id', 'in', `(${excludedIds.join(',')})`)
    }

    // Apply filters
    if (selectedGame) {
      query = query.contains('games', [selectedGame])
    }

    if (selectedGender) {
      query = query.eq('gender', selectedGender)
    }

    const { data, error } = await query.limit(20)

    if (data) {
      setProfiles(data)
    }

    setLoading(false)
  }

  const handleInterested = async () => {
    const currentProfile = profiles[currentIndex]
    if (!currentProfile) return

    // Save the connection
    await supabase.from('connections').insert({
      user_id: currentUserId,
      target_user_id: currentProfile.id,
      status: 'interested'
    })

    // Check if they're interested in us too (mutual match)
    const { data: theirConnection } = await supabase
      .from('connections')
      .select('*')
      .eq('user_id', currentProfile.id)
      .eq('target_user_id', currentUserId)
      .eq('status', 'interested')
      .single()

    if (theirConnection) {
      // It's a match! Update both connections
      await supabase
        .from('connections')
        .update({ status: 'matched' })
        .eq('user_id', currentUserId)
        .eq('target_user_id', currentProfile.id)

      await supabase
        .from('connections')
        .update({ status: 'matched' })
        .eq('user_id', currentProfile.id)
        .eq('target_user_id', currentUserId)

      alert(`🎉 It's a match! You and ${currentProfile.display_name} both want to play together!`)
    }

    // Move to next profile
    nextProfile()
  }

  const handlePass = async () => {
    const currentProfile = profiles[currentIndex]
    if (!currentProfile) return

    // Save the pass
    await supabase.from('connections').insert({
      user_id: currentUserId,
      target_user_id: currentProfile.id,
      status: 'passed'
    })

    nextProfile()
  }

  const nextProfile = () => {
    setPhotoIndex(0)
    setCurrentIndex(prev => prev + 1)
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-foreground-muted">Loading profiles...</p>
      </div>
    )
  }

  if (profiles.length === 0 || currentIndex >= profiles.length) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4">
        <p className="text-xl font-semibold text-foreground">No more profiles!</p>
        <p className="text-foreground-muted">
          {selectedGame || selectedGender
            ? 'Try adjusting your filters or check back later'
            : 'Check back later for new gamers'}
        </p>
        <div className="flex gap-3">
          {(selectedGame || selectedGender) && (
            <button
              onClick={() => {
                setSelectedGame('')
                setSelectedGender('')
                setCurrentIndex(0)
              }}
              className="rounded-full border-2 border-border bg-surface px-6 py-3 font-semibold text-foreground hover:bg-surface-hover"
            >
              Clear Filters
            </button>
          )}
          <button
            onClick={() => { setCurrentIndex(0); fetchProfiles(); }}
            className="rounded-full bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-hover"
          >
            Refresh
          </button>
        </div>
      </div>
    )
  }

  const currentProfile = profiles[currentIndex]
  const currentPhoto = currentProfile.photos?.[photoIndex] || null

  return (
    <div className="mx-auto w-full max-w-md">
      {/* Filters */}
      <div className="mb-6 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {/* Game Filter */}
          <select
            value={selectedGame}
            onChange={(e) => {
              setSelectedGame(e.target.value)
              setCurrentIndex(0)
            }}
            className="h-10 rounded-lg bg-surface border border-border px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="">All Games</option>
            <option value="valorant">Valorant</option>
            <option value="league-sr">League (SR)</option>
            <option value="league-tft">TFT</option>
            <option value="league-aram">League (ARAM)</option>
          </select>

          {/* Gender Filter */}
          <select
            value={selectedGender}
            onChange={(e) => {
              setSelectedGender(e.target.value)
              setCurrentIndex(0)
            }}
            className="h-10 rounded-lg bg-surface border border-border px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Non-binary">Non-binary</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>
        </div>

        {/* Clear Filters Button */}
        {(selectedGame || selectedGender) && (
          <button
            onClick={() => {
              setSelectedGame('')
              setSelectedGender('')
              setCurrentIndex(0)
            }}
            className="w-full h-8 rounded-lg bg-surface-hover text-foreground-muted hover:text-foreground text-sm transition-colors"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Profile Card */}
      <div className="relative mb-6 aspect-[3/4] overflow-hidden rounded-2xl bg-surface">
        {/* Photo */}
        {currentPhoto ? (
          <img
            src={currentPhoto}
            alt={currentProfile.display_name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface">
            <p className="text-4xl">🎮</p>
          </div>
        )}

        {/* Photo navigation dots */}
        {currentProfile.photos && currentProfile.photos.length > 1 && (
          <div className="absolute top-4 left-0 right-0 flex justify-center gap-2">
            {currentProfile.photos.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setPhotoIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === photoIndex ? 'w-8 bg-white' : 'w-2 bg-white/50'
                }`}
              />
            ))}
          </div>
        )}

        {/* Profile Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
          <h2 className="text-2xl font-bold text-white">
            {currentProfile.display_name}, {currentProfile.age}
          </h2>
          {currentProfile.bio && (
            <p className="mt-2 text-sm text-white/90">{currentProfile.bio}</p>
          )}

          {/* Games Tags */}
          {currentProfile.games && currentProfile.games.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {currentProfile.games.map((game, idx) => (
                <span
                  key={idx}
                  className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white"
                >
                  {game}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4">
        <button
          onClick={handlePass}
          className="flex-1 h-16 rounded-full border-2 border-border bg-surface text-foreground-muted hover:bg-surface-hover transition-colors font-semibold"
        >
          ✕ Pass
        </button>
        <button
          onClick={handleInterested}
          className="flex-1 h-16 rounded-full bg-accent text-white hover:bg-accent-hover transition-colors font-semibold"
        >
          ⭐ Interested
        </button>
      </div>

      {/* Counter */}
      <p className="mt-4 text-center text-sm text-foreground-muted">
        {currentIndex + 1} of {profiles.length}
      </p>
    </div>
  )
}
