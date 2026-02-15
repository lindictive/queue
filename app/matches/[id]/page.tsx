'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Message {
  id: string
  sender_id: string
  receiver_id: string
  content: string
  created_at: string
  read: boolean
}

interface Profile {
  id: string
  display_name: string
  photos: string[]
  bio: string | null
  games: string[]
}

export default function ChatPage({ params }: { params: { id: string } }) {
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [userId, setUserId] = useState<string>('')
  const [matchProfile, setMatchProfile] = useState<Profile | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const supabase = createClient()
  const matchId = params.id

  useEffect(() => {
    loadChat()

    // Set up real-time subscription for new messages
    const channel = supabase
      .channel('messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `sender_id=eq.${matchId},receiver_id=eq.${userId}`
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [matchId])

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadChat = async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }
      setUserId(user.id)

      // Verify this is a match
      const { data: connection } = await supabase
        .from('connections')
        .select('*')
        .eq('status', 'matched')
        .or(`user_id.eq.${user.id},target_user_id.eq.${user.id}`)
        .or(`user_id.eq.${matchId},target_user_id.eq.${matchId}`)
        .single()

      if (!connection) {
        router.push('/matches')
        return
      }

      // Get match profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', matchId)
        .single()

      setMatchProfile(profile)

      // Get all messages
      const { data: messagesData } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .or(`sender_id.eq.${matchId},receiver_id.eq.${matchId}`)
        .order('created_at', { ascending: true })

      setMessages(messagesData || [])

      // Mark messages as read
      await supabase
        .from('messages')
        .update({ read: true })
        .eq('receiver_id', user.id)
        .eq('sender_id', matchId)
        .eq('read', false)

      setLoading(false)
    } catch (error) {
      console.error('Error loading chat:', error)
      setLoading(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || !userId || !matchId) return

    setSending(true)

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: userId,
          receiver_id: matchId,
          content: newMessage.trim()
        })
        .select()
        .single()

      if (error) throw error

      setMessages(prev => [...prev, data])
      setNewMessage('')
    } catch (error: any) {
      console.error('Error sending message:', error)
      alert('Failed to send message: ' + error.message)
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-foreground-muted">Loading chat...</p>
      </div>
    )
  }

  if (!matchProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-foreground-muted">Match not found</p>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-4 px-6">
          <Link
            href="/matches"
            className="text-foreground-muted hover:text-foreground"
          >
            ← Back
          </Link>

          <div className="flex flex-1 items-center gap-3">
            {matchProfile.photos && matchProfile.photos.length > 0 ? (
              <img
                src={matchProfile.photos[0]}
                alt={matchProfile.display_name}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-hover">
                <p className="text-lg">🎮</p>
              </div>
            )}
            <div>
              <h2 className="font-semibold text-foreground">
                {matchProfile.display_name}
              </h2>
              {matchProfile.games && matchProfile.games.length > 0 && (
                <p className="text-xs text-foreground-muted">
                  {matchProfile.games.join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-4xl space-y-4">
          {messages.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <p className="text-lg font-semibold text-foreground">
                  🎉 It's a match!
                </p>
                <p className="mt-2 text-sm text-foreground-muted">
                  Say hi to {matchProfile.display_name}
                </p>
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const isOwn = message.sender_id === userId
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs rounded-2xl px-4 py-2 ${
                      isOwn
                        ? 'bg-accent text-white'
                        : 'bg-surface text-foreground'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                    <p
                      className={`mt-1 text-xs ${
                        isOwn ? 'text-white/70' : 'text-foreground-muted'
                      }`}
                    >
                      {new Date(message.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Message Input */}
      <footer className="border-t border-border bg-surface p-4">
        <div className="mx-auto max-w-4xl">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              disabled={sending}
              className="h-12 flex-1 rounded-full bg-background border border-border px-4 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <button
              type="submit"
              disabled={sending || !newMessage.trim()}
              className="h-12 rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </form>
        </div>
      </footer>
    </div>
  )
}
