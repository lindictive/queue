'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const MAX_PHOTOS = 6

export default function EditProfile() {
  const [authLoading, setAuthLoading] = useState(true)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  // Profile data
  const [userId, setUserId] = useState<string>('')
  const [photos, setPhotos] = useState<string[]>([])

  // Load existing profile
  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      setUserId(user.id)

      const { data: profile } = await supabase
        .from('profiles')
        .select('photos')
        .eq('id', user.id)
        .single()

      if (profile?.photos) {
        setPhotos(profile.photos)
      }

      setAuthLoading(false)
    }
    loadProfile()
  }, [supabase, router])

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be less than 5MB')
      return
    }

    setUploadingIndex(index)
    setError(null)

    try {
      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/${Date.now()}.${fileExt}`

      const { error: uploadError, data } = await supabase.storage
        .from('profile-photos')
        .upload(fileName, file)

      if (uploadError) throw uploadError

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(fileName)

      // Update photos array
      const newPhotos = [...photos]
      newPhotos[index] = publicUrl
      setPhotos(newPhotos)

      // Save to database
      await supabase
        .from('profiles')
        .update({ photos: newPhotos })
        .eq('id', userId)

    } catch (err: any) {
      setError(err.message)
    } finally {
      setUploadingIndex(null)
    }
  }

  const handleRemovePhoto = async (index: number) => {
    const newPhotos = [...photos]
    const photoUrl = newPhotos[index]

    // Extract file path from URL and delete from storage
    if (photoUrl) {
      const path = photoUrl.split('/profile-photos/')[1]
      if (path) {
        await supabase.storage.from('profile-photos').remove([path])
      }
    }

    // Remove from array
    newPhotos.splice(index, 1)
    setPhotos(newPhotos)

    // Update database
    await supabase
      .from('profiles')
      .update({ photos: newPhotos })
      .eq('id', userId)
  }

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
          <Link href="/dashboard" className="text-3xl font-bold text-foreground">
            Queue
          </Link>
          <h2 className="mt-6 text-2xl font-semibold text-foreground">
            Edit Your Photos
          </h2>
          <p className="mt-2 text-sm text-foreground-muted">
            Add up to 6 photos (first photo is your main photo)
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Photo Grid */}
        <div className="grid grid-cols-2 gap-4">
          {[...Array(MAX_PHOTOS)].map((_, index) => (
            <div key={index} className="relative aspect-[3/4] rounded-2xl border-2 border-dashed border-border bg-surface overflow-hidden">
              {photos[index] ? (
                <>
                  {/* Photo Preview */}
                  <img
                    src={photos[index]}
                    alt={`Photo ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {/* Remove Button */}
                  <button
                    onClick={() => handleRemovePhoto(index)}
                    className="absolute top-2 right-2 h-8 w-8 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                  >
                    ✕
                  </button>
                  {index === 0 && (
                    <div className="absolute bottom-2 left-2 bg-accent px-2 py-1 rounded text-xs font-semibold text-white">
                      Main Photo
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Upload Button */}
                  <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload(e, index)}
                      className="hidden"
                      disabled={uploadingIndex !== null}
                    />
                    {uploadingIndex === index ? (
                      <p className="text-sm text-foreground-muted">Uploading...</p>
                    ) : (
                      <>
                        <div className="text-4xl text-foreground-muted mb-2">+</div>
                        <p className="text-sm text-foreground-muted">
                          {index === 0 ? 'Add main photo' : 'Add photo'}
                        </p>
                      </>
                    )}
                  </label>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Done Button */}
        <div className="flex gap-4">
          <Link
            href="/dashboard"
            className="h-14 flex-1 rounded-full border-2 border-border px-8 font-semibold text-foreground transition-colors hover:bg-surface flex items-center justify-center"
          >
            Cancel
          </Link>
          <Link
            href="/dashboard"
            className="h-14 flex-1 rounded-full bg-accent px-8 font-semibold text-white transition-colors hover:bg-accent-hover flex items-center justify-center"
          >
            Done
          </Link>
        </div>
      </div>
    </div>
  )
}
