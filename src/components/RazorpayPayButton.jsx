import { useState } from 'react'
import { api } from '../lib/apiClient'

/**
 * "Pay online" button for a booking's payment. Opens Razorpay Checkout,
 * and on success sends the payment id + signature to the backend to be
 * verified server-side (never trust the browser's word alone that a
 * payment succeeded).
 */
export default function RazorpayPayButton({ bookingId, payerName, payerEmail, onPaid }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pay = async () => {
    setError('')
    if (typeof window.Razorpay === 'undefined') {
      setError("Payment couldn't load — check your connection and try again.")
      return
    }
    setBusy(true)
    try {
      const order = await api.createRazorpayOrder(bookingId)

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: order.name,
        description: order.description,
        order_id: order.razorpayOrderId,
        prefill: { name: payerName || '', email: payerEmail || '' },
        theme: { color: '#14213D' },
        handler: async (response) => {
          try {
            await api.verifyRazorpayPayment(bookingId, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            })
            onPaid?.()
          } catch (err) {
            setError(err.message || 'Payment succeeded but verification failed — contact support with your payment id: ' + response.razorpay_payment_id)
          } finally {
            setBusy(false)
          }
        },
        modal: {
          ondismiss: () => setBusy(false)
        }
      })

      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed — please try again.')
        setBusy(false)
      })

      rzp.open()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div>
      <button className="btn btn-primary" onClick={pay} disabled={busy}>
        {busy ? 'Opening payment…' : 'Pay online (Razorpay)'}
      </button>
      {error && <p className="form-error" style={{ marginTop: '0.5rem' }}>{error}</p>}
    </div>
  )
}
