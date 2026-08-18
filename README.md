# Waypoint — React frontend (Spring Boot backend variant)

Same app, same design, as `waypoint-carpool-app` — but this one talks to the
Spring Boot REST API (`carpool-api`) instead of Supabase. JWT is stored in
`localStorage` and sent as `Authorization: Bearer <token>`.

## Run it

1. Start the backend first (see `carpool-api/README.md`):
   ```bash
   cd ../carpool-api
   mvn spring-boot:run -Dspring-boot.run.profiles=h2   # quick trial
   ```
2. Point this app at it:
   ```bash
   cp .env.example .env
   # VITE_API_BASE_URL=http://localhost:8080/api  (already the default)
   ```
3. Install and run:
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:5173.

## What's different from the Supabase version

- `src/lib/apiClient.js` replaces `supabaseClient.js` — a small `fetch`
  wrapper that attaches the JWT and throws a typed `ApiError` on non-2xx
  responses.
- `src/context/AuthContext.jsx` calls `/api/auth/register`, `/api/auth/login`,
  `/api/auth/me` instead of Supabase Auth, and keeps the token in
  `localStorage` under `waypoint_token`.
- Field names follow the API's camelCase JSON (`fullName`, `availableSeats`,
  `pricePerSeat`, `departureTime`, `stopName`, driver as `ride.driver`, car as
  `ride.car`, stops as `ride.stops`) instead of Supabase's snake_case
  columns/joins.
- Status values from the backend are uppercase enum names (`SCHEDULED`,
  `PENDING`, etc.); `StatusBadge` lowercases them for display and CSS classes.
- No `is_driver` update from the client — the backend flips it automatically
  the first time a car is registered.

Everything else — pages, the route-line signature visual, the CSS design
system — is identical to the Supabase version.

## New in this update

- **In-app notifications** — a bell icon in the nav (polls every 20s) shows
  an unread count; `/notifications` lists them. Riders get notified when
  their booking is confirmed/declined; drivers get notified on new join
  requests and when a rider cancels a confirmed seat.
- **Driver-set total ride price** — alongside the existing per-seat price,
  drivers now enter what the whole trip is worth to them. A ride's own
  details page shows the driver a "Payout summary" card: total price,
  platform commission, and payout. This data is only visible to the
  ride's driver (search results and other riders never see it).
- **UPI-style payment tracking (self-reported, not a real gateway)** —
  drivers set a UPI ID under "My cars → Payment details". Once a driver
  marks a ride **completed**, every confirmed rider gets a payment request:
  amount due, the driver's UPI ID, an "Open UPI app" deep link, and an
  "I've paid" button. Marking it paid notifies the driver. Payment is
  deliberately requested only after the ride happens, not right after
  booking confirmation — safer for the rider. No money actually moves
  through the app — see `carpool-api/README.md` for the full explanation
  of what this does and doesn't do.

## Project structure

```
src/
  components/   RouteLine, RideCard, NavBar, StatusBadge, ProtectedRoute
  context/      AuthContext (JWT + current user)
  lib/          apiClient.js
  pages/        Home, Login, Signup, MyCars, PostRide, FindRides, MyRides, RideDetails
  styles/       index.css (same design system as the Supabase version)
```
