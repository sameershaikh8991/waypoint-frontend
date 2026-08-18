import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../lib/apiClient'
import { useAuth } from '../context/AuthContext'
import RouteLine from '../components/RouteLine'
import StatusBadge from '../components/StatusBadge'
import LiveTrackingCard from '../components/LiveTrackingCard'
import RazorpayPayButton from '../components/RazorpayPayButton'
import ChatThread from '../components/ChatThread'

function formatTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}

export default function RideDetails() {
  const { id } = useParams()
  const { user, session } = useAuth()

  const [ride, setRide] = useState(null)
  const [bookings, setBookings] = useState([])
  const [myBooking, setMyBooking] = useState(null)
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [joinSeats, setJoinSeats] = useState(1)
  const [pickupStop, setPickupStop] = useState('')
  const [txnRef, setTxnRef] = useState('')
  const [busy, setBusy] = useState(false)
  const [showUpiFallback, setShowUpiFallback] = useState(false)
  const [openChatBookingId, setOpenChatBookingId] = useState(null)

  // Guests can view a ride, so isDriver / myBooking only resolve once logged in.
  const isDriver = !!user && ride?.driver?.id === user.id

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const rideData = await api.getRide(id)
      setRide(rideData)
      console.log('Ride data loaded:', rideData)

      if (!user) {
        // Not logged in — public read-only view, no booking/driver data to fetch.
        setBookings([])
        setMyBooking(null)
        setPayment(null)
      } else if (rideData.driver?.id === user.id) {
        const riderList = await api.ridersForRide(id)
        setBookings(riderList)
        setMyBooking(null)
        setPayment(null)
      } else {
        const mine = await api.myBookingForRide(id)
        setMyBooking(mine)
        setBookings([])

        if (mine && mine.status === 'CONFIRMED' && rideData.status === 'COMPLETED') {
          try {
            setPayment(await api.getBookingPayment(mine.id))
          } catch {
            setPayment(null) // not generated yet, or fetch failed — payment card just won't show
          }
        } else {
          setPayment(null)
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id, user])

  useEffect(() => { load() }, [load])

  const handleJoin = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api.joinRide(id, {
        seatsBooked: Number(joinSeats),
        pickupStopId: pickupStop ? Number(pickupStop) : null
      })
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const cancelMyBooking = async () => {
    setBusy(true)
    try {
      await api.updateBookingStatus(myBooking.id, 'CANCELLED')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleMarkPaid = async () => {
    setBusy(true)
    setError('')
    try {
      await api.markPaymentPaid(myBooking.id, txnRef || null)
      setTxnRef('')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const updateBookingStatus = async (bookingId, status) => {
    setBusy(true)
    try {
      await api.updateBookingStatus(bookingId, status)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmPaymentReceived = async (bookingId) => {
    setBusy(true)
    setError('')
    try {
      await api.confirmPaymentReceived(bookingId)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const updateRideStatus = async (status) => {
    setBusy(true)
    try {
      await api.updateRideStatus(id, status)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="page-loading">Loading ride…</div>
  if (error && !ride) return <div className="page"><div className="empty-state">{error}</div></div>

  return (
    <div className="page">
      <Link to="/find" className="back-link">&larr; Back</Link>

      <div className="ride-detail-header">
        <h1>{ride.source} &rarr; {ride.destination}</h1>
        <StatusBadge status={ride.status} />
      </div>

      <p className="page-sub">Departs {formatTime(ride.departureTime)}</p>

      <div className="card">
        <RouteLine source={ride.source} destination={ride.destination} stops={ride.stops || []} />
      </div>

      {ride.status === 'ONGOING' && (isDriver || myBooking) && (
        <LiveTrackingCard rideId={id} isDriver={isDriver} />
      )}

      <div className="detail-grid">
        <div className="card">
          <h3>Driver &amp; car</h3>
          <p><strong>{ride.driver?.fullName}</strong></p>
          <p className="muted">{ride.car?.make} {ride.car?.model} &middot; {ride.car?.color}</p>
          <p className="mono">{ride.car?.plateNumber}</p>
          {ride.notes && <p className="muted">"{ride.notes}"</p>}
        </div>

        <div className="card">
          <h3>Trip details</h3>
          <p>{ride.availableSeats} seat(s) available</p>
          <p>₹{Number(ride.pricePerSeat).toFixed(0)} per seat</p>
        </div>
      </div>

      {isDriver && ride.totalPrice != null && (
        <div className="card payout-card">
          <h3>Payout summary</h3>
          <div className="payout-row">
            <span>Total ride price</span>
            <span className="mono">₹{Number(ride.totalPrice).toFixed(2)}</span>
          </div>
          {/* <div className="payout-row muted">
            <span>Platform commission ({Number(ride.platformCommissionPercent).toFixed(0)}%)</span>
            <span className="mono">&minus; ₹{Number(ride.platformCommissionAmount).toFixed(2)}</span>
          </div> */}
          <div className="payout-row payout-total">
            <span>Your payout</span>
            <span className="mono">₹{Number(ride.driverPayout).toFixed(2)}</span>
          </div>
          <p className="muted payout-note">Estimate based on the ride's total price. Actual per-rider payments (and whether each one paid via UPI or online) show up per booking below once the ride is completed.</p>
        </div>
      )}

      {error && <div className="form-error">{error}</div>}

      {/* Guest viewing a scheduled ride — booking needs an account, browsing doesn't */}
      {!session && ride.status === 'SCHEDULED' && (
        <div className="card book-gate-card">
          <h3>Want this seat?</h3>
          <p className="muted">Sign in to request to join this ride.</p>
          <Link
            to="/login"
            state={{ from: `/ride/${id}` }}
            className="btn btn-primary btn-block"
          >
            Sign in to book
          </Link>
          <Link to="/signup" className="btn btn-ghost btn-block">Create an account</Link>
        </div>
      )}

      {session && !isDriver && ride.status === 'SCHEDULED' && !myBooking && (
        <form className="card form-grid" onSubmit={handleJoin}>
          <h3>Join this ride</h3>
          <div className="form-row">
            <label>
              Seats needed
              <input type="number" min={1} max={ride.availableSeats} value={joinSeats}
                onChange={(e) => setJoinSeats(e.target.value)} />
            </label>
            {ride.stops?.length > 0 && (
              <label>
                Pickup point
                <select value={pickupStop} onChange={(e) => setPickupStop(e.target.value)}>
                  <option value="">Source ({ride.source})</option>
                  {ride.stops.map((s) => (
                    <option key={s.id} value={s.id}>{s.stopName}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <button className="btn btn-primary" disabled={busy || ride.availableSeats < 1}>
            {ride.availableSeats < 1 ? 'Ride is full' : busy ? 'Joining…' : 'Request to join'}
          </button>
        </form>
      )}

      {session && !isDriver && myBooking && (
        <div className="card">
          <h3>Your booking</h3>
          <p>Status: <StatusBadge status={myBooking.status} /></p>
          <p className="muted">{myBooking.seatsBooked} seat(s) booked</p>
          {/* Once the ride is completed (or payment for it has been received),
              there's nothing left to cancel — hide the button rather than let
              the person hit a server error. */}
          {['PENDING', 'CONFIRMED'].includes(myBooking.status) &&
            ride.status !== 'COMPLETED' &&
            myBooking.paymentStatus !== 'PAID' && (
              <button className="btn btn-ghost" onClick={cancelMyBooking} disabled={busy}>Cancel my booking</button>
          )}
        </div>
      )}

      {/* {session && !isDriver && myBooking && myBooking.status !== 'CANCELLED' && (
        <div className="card">
          <h3>Message the driver</h3>
          <ChatThread bookingId={myBooking.id} otherPartyName={ride.driver?.fullName} />
        </div>
      )} */}

      {session && !isDriver && myBooking?.status === 'CONFIRMED' && ride.status !== 'COMPLETED' && (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            💳 Payment will be requested once the driver marks this ride completed.
          </p>
        </div>
      )}

      {session && !isDriver && myBooking?.status === 'CONFIRMED' && ride.status === 'COMPLETED' && payment && (
        <div className="card payment-card">
          <h3>Pay the driver</h3>
          <div className="payout-row payout-total">
            <span>Amount due</span>
            <span className="mono">₹{Number(payment.amount).toFixed(2)}</span>
          </div>

          {/* {payment.status === 'PAID' ? (
            <p className="form-notice">
              {payment.method === 'RAZORPAY'
                ? `Paid online — Razorpay ref ${payment.transactionRef}.`
                : `Marked as paid${payment.transactionRef ? ` — ref ${payment.transactionRef}` : ''}.`}
            </p>
          ) : (
            <>
              <RazorpayPayButton
                bookingId={myBooking.id}
                payerName={user?.fullName}
                payerEmail={user?.email}
                onPaid={load}
              />

              {!showUpiFallback ? (
                <button
                  className="btn btn-ghost"
                  style={{ marginTop: '0.6rem' }}
                  onClick={() => setShowUpiFallback(true)}
                >
                  Pay by UPI directly instead
                </button>
              ) : payment.payeeUpiId ? (
                <div style={{ marginTop: '0.8rem' }}>
                  <p className="muted">
                    Pay <strong>{payment.payeeName}</strong> via UPI: <span className="mono">{payment.payeeUpiId}</span>
                  </p>
                  {payment.upiDeepLink && (
                    <a className="btn btn-secondary" href={payment.upiDeepLink}>Open UPI app</a>
                  )}
                  <div className="form-row" style={{ marginTop: '0.8rem' }}>
                    <label>
                      Transaction ref (optional)
                      <input placeholder="e.g. UPI ref number" value={txnRef} onChange={(e) => setTxnRef(e.target.value)} />
                    </label>
                  </div>
                  <button className="btn btn-primary" onClick={handleMarkPaid} disabled={busy}>
                    {busy ? 'Saving…' : "I've paid"}
                  </button>
                  <p className="muted payout-note">Self-reported — not verified against your bank. The driver is notified when you mark this paid.</p>
                </div>
              ) : (
                <p className="muted" style={{ marginTop: '0.8rem' }}>The driver hasn't set a UPI ID yet — coordinate payment with them directly.</p>
              )}
            </>
          )} */}
        </div>
      )}

      {isDriver && (
        <div className="card">
          <h3>Manage ride status</h3>
          <div className="status-actions">
            {ride.status === 'SCHEDULED' && (
              <>
                <Link to={`/ride/${id}/edit`} className="btn btn-secondary">Edit ride</Link>
                <button className="btn btn-secondary" onClick={() => updateRideStatus('ONGOING')} disabled={busy}>Start ride</button>
                <button className="btn btn-ghost" onClick={() => updateRideStatus('CANCELLED')} disabled={busy}>Cancel ride</button>
              </>
            )}
            {ride.status === 'ONGOING' && (
              <button className="btn btn-secondary" onClick={() => updateRideStatus('COMPLETED')} disabled={busy}>Mark completed</button>
            )}
          </div>

          <h3 className="section-title">Riders</h3>
          {bookings.length === 0 ? (
            <p className="muted">No one has joined yet.</p>
          ) : (
            <div className="booking-list">
              {bookings.map((b) => (
                <div className="booking-row-wrap" key={b.id}>
                  <div className="booking-row">
                    <div>
                      <strong>{b.riderName}</strong>
                      <span className="muted"> &middot; {b.seatsBooked} seat(s)</span>
                    </div>
                    <StatusBadge status={b.status} />
                    {b.status === 'PENDING' && (
                      <div className="booking-actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => updateBookingStatus(b.id, 'CONFIRMED')} disabled={busy}>Confirm</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => updateBookingStatus(b.id, 'CANCELLED')} disabled={busy}>Decline</button>
                      </div>
                    )}
                    {/* Once the ride is completed, let the driver confirm each
                        rider's payment on their own side (independent of the
                        rider self-reporting it as paid). */}
                    {ride.status === 'COMPLETED' && b.status === 'CONFIRMED' && (
                      b.paymentStatus === 'PAID' ? (
                        <span className="muted">✅ Payment received</span>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => confirmPaymentReceived(b.id)}
                          disabled={busy}
                        >
                          Confirm payment received
                        </button>
                      )
                    )}
                    {b.status !== 'CANCELLED' && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => setOpenChatBookingId(openChatBookingId === b.id ? null : b.id)}
                      >
                        {openChatBookingId === b.id ? 'Hide chat' : 'Message'}
                      </button>
                    )}
                  </div>
                  {openChatBookingId === b.id && (
                    <div className="chat-inline">
                      <ChatThread bookingId={b.id} otherPartyName={b.riderName} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
