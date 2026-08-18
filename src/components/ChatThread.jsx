import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { api } from '../lib/apiClient'

const POLL_INTERVAL_MS = 4000

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

/**
 * Chat thread for a single booking. Polls for new messages while mounted
 * (matches the polling pattern LiveTrackingCard uses for driver location —
 * no WebSocket infra needed for something this low-frequency).
 */
export default function ChatThread({ bookingId, otherPartyName }) {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)
  const pollRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    const poll = async () => {
      try {
        const data = await api.getMessages(bookingId)
        if (!cancelled) {
          setMessages(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    poll()
    pollRef.current = setInterval(poll, POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(pollRef.current)
    }
  }, [bookingId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' })
  }, [messages.length])

  const handleSend = async (e) => {
    e.preventDefault()
    const content = draft.trim()
    if (!content || sending) return
    setSending(true)
    setError('')
    try {
      const sent = await api.sendMessage(bookingId, content)
      setMessages((prev) => [...prev, sent])
      setDraft('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="chat-thread">
      <div className="chat-messages">
        {loading ? (
          <p className="muted">Loading messages…</p>
        ) : messages.length === 0 ? (
          <p className="muted">
            No messages yet — say hi to {otherPartyName || 'them'}.
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`chat-bubble-row ${m.mine ? 'chat-bubble-row-mine' : ''}`}>
              <div className={`chat-bubble ${m.mine ? 'chat-bubble-mine' : ''}`}>
                <p className="chat-bubble-text">{m.content}</p>
                <span className="chat-bubble-time">{formatTime(m.createdAt)}</span>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {error && <div className="form-error">{error}</div>}

      <form className="chat-input-row" onSubmit={handleSend}>
        <input
          type="text"
          placeholder={`Message ${otherPartyName || ''}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={2000}
        />
        <button type="submit" className="btn btn-primary chat-send-btn" disabled={sending || !draft.trim()} aria-label="Send">
          <Send size={17} />
        </button>
      </form>
    </div>
  )
}
