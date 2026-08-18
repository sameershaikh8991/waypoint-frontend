import { useEffect, useRef, useState } from 'react'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

// Renders Google's own "Sign in with Google" button via the Google Identity
// Services script (loaded in index.html). Google requires its button to be
// rendered by their SDK — it can't be a custom-styled <button> — but the
// theme/shape options below keep it close to our pill-shaped, minimal look.
export default function GoogleSignInButton({ onSuccess, onError, text = 'continue_with' }) {
  const divRef = useRef(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    if (!CLIENT_ID || CLIENT_ID.includes('your-google-oauth-client-id')) {
      setUnavailable(true)
      return
    }

    let cancelled = false

    const init = () => {
      if (cancelled || !window.google?.accounts?.id || !divRef.current) return

      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (response) => {
          if (response?.credential) onSuccess?.(response.credential)
          else onError?.(new Error('Google sign-in did not return a credential.'))
        }
      })

      window.google.accounts.id.renderButton(divRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text,
        logo_alignment: 'center',
        width: divRef.current.offsetWidth || 320
      })
    }

    // The GSI script tag loads async — poll briefly until it's ready.
    if (window.google?.accounts?.id) {
      init()
    } else {
      const interval = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(interval)
          init()
        }
      }, 100)
      const timeout = setTimeout(() => {
        clearInterval(interval)
        if (!window.google?.accounts?.id) setUnavailable(true)
      }, 6000)
      return () => {
        cancelled = true
        clearInterval(interval)
        clearTimeout(timeout)
      }
    }

    return () => { cancelled = true }
  }, [onSuccess, onError, text])

  if (unavailable) return null

  return <div className="google-btn-slot" ref={divRef} />
}
