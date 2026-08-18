const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'
const TOKEN_KEY = 'waypoint_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

class ApiError extends Error {
  constructor(message, status, fieldErrors) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })

  if (res.status === 204) return null

  const isJson = res.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await res.json() : null

  if (!res.ok) {
    const message = data?.message || `Request failed (${res.status})`
    throw new ApiError(message, res.status, data?.fieldErrors)
  }

  return data
}

export const api = {
  // ---- auth ----
  register: (body) => request('/auth/register', { method: 'POST', body, auth: false }),
  login: (body) => request('/auth/login', { method: 'POST', body, auth: false }),
  // Sends the Google ID token (JWT credential) from Google Identity Services.
  // Backend must verify it with Google, then find-or-create the user and
  // return the same { token, user } shape as /auth/login.
  loginWithGoogle: (idToken) => request('/auth/google', { method: 'POST', body: { idToken }, auth: false }),
  me: () => request('/auth/me'),
  // ---- forgot password (email OTP) ----
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email }, auth: false }),
  resetPassword: (email, code, newPassword) =>
    request('/auth/reset-password', { method: 'POST', body: { email, code, newPassword }, auth: false }),

  // ---- cars ----
  myCars: () => request('/cars/mine'),
  addCar: (body) => request('/cars', { method: 'POST', body }),
  deleteCar: (id) => request(`/cars/${id}`, { method: 'DELETE' }),

  // ---- rides ----
  searchRides: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v != null)
    ).toString()
    return request(`/rides/search-ride${query ? `?${query}` : ''}`)
  },
  getRide: (id) => request(`/rides/${id}`),
  myDrivingRides: () => request('/rides/mine/driving'),
  createRide: (body) => request('/rides', { method: 'POST', body }),
  updateRide: (id, body) => request(`/rides/${id}`, { method: 'PATCH', body }),
  updateRideStatus: (id, status) => request(`/rides/${id}/status`, { method: 'PATCH', body: { status } }),
  updateRideLocation: (id, lat, lng) => request(`/rides/${id}/location`, { method: 'PUT', body: { lat, lng } }),
  getRideLocation: (id) => request(`/rides/${id}/location`),

  // ---- bookings ----
  joinRide: (rideId, body) => request(`/rides/${rideId}/bookings`, { method: 'POST', body }),
  ridersForRide: (rideId) => request(`/rides/${rideId}/bookings`),
  myBookingForRide: (rideId) => request(`/rides/${rideId}/bookings/mine`),
  myRidingHistory: () => request('/bookings/mine'),
  updateBookingStatus: (id, status) => request(`/bookings/${id}/status`, { method: 'PATCH', body: { status } }),

  // ---- notifications ----
  myNotifications: () => request('/notifications'),
  unreadNotificationCount: () => request('/notifications/unread-count'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' }),

  // ---- payments (self-reported, UPI-style) ----
  updateUpiId: (upiId) => request('/auth/me/upi', { method: 'PATCH', body: { upiId } }),
  getBookingPayment: (bookingId) => request(`/bookings/${bookingId}/payment`),
  markPaymentPaid: (bookingId, transactionRef) =>
    request(`/bookings/${bookingId}/payment/mark-paid`, { method: 'POST', body: { transactionRef } }),
  // ---- payments (driver confirms a rider's self-reported/UPI payment) ----
  confirmPaymentReceived: (bookingId, transactionRef) =>
    request(`/bookings/${bookingId}/payment/confirm-received`, { method: 'POST', body: { transactionRef } }),

  // ---- payments (Razorpay Checkout — real money) ----
  createRazorpayOrder: (bookingId) =>
    request(`/bookings/${bookingId}/payment/razorpay-order`, { method: 'POST' }),
  verifyRazorpayPayment: (bookingId, { razorpayOrderId, razorpayPaymentId, razorpaySignature }) =>
    request(`/bookings/${bookingId}/payment/razorpay-verify`, {
      method: 'POST',
      body: { razorpayOrderId, razorpayPaymentId, razorpaySignature }
    }),

  // ---- chat (per-booking messages between rider and driver) ----
  getMessages: (bookingId) => request(`/bookings/${bookingId}/messages`),
  sendMessage: (bookingId, content) =>
    request(`/bookings/${bookingId}/messages`, { method: 'POST', body: { content } }),
  unreadMessageCount: () => request('/messages/unread-count')
}

export { ApiError }
