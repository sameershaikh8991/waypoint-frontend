-- =========================================================
-- CarPool App - Supabase Schema
-- Run this in Supabase SQL Editor (Project > SQL Editor > New query)
-- =========================================================

-- ---------- PROFILES ----------
-- One row per auth user. Anyone can be a rider; becomes a "driver"
-- the moment they register a car (is_driver is just a convenience flag).
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  is_driver boolean not null default false,
  avg_rating numeric(2,1) default 5.0,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on profiles for select using (true);

create policy "Users can insert their own profile"
  on profiles for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on profiles for update using (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', 'New User'));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- CARS ----------
create table if not exists cars (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  make text not null,
  model text not null,
  color text,
  plate_number text not null,
  seats int not null check (seats between 1 and 8),
  created_at timestamptz not null default now()
);

alter table cars enable row level security;

create policy "Cars are viewable by everyone"
  on cars for select using (true);

create policy "Owners can insert their own cars"
  on cars for insert with check (auth.uid() = owner_id);

create policy "Owners can update their own cars"
  on cars for update using (auth.uid() = owner_id);

create policy "Owners can delete their own cars"
  on cars for delete using (auth.uid() = owner_id);

-- ---------- RIDES ----------
create table if not exists rides (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references profiles(id) on delete cascade,
  car_id uuid not null references cars(id) on delete cascade,
  source text not null,
  destination text not null,
  departure_time timestamptz not null,
  available_seats int not null check (available_seats >= 0),
  price_per_seat numeric(10,2) not null default 0,
  status text not null default 'scheduled'
    check (status in ('scheduled','ongoing','completed','cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

alter table rides enable row level security;

create policy "Rides are viewable by everyone"
  on rides for select using (true);

create policy "Drivers can insert their own rides"
  on rides for insert with check (auth.uid() = driver_id);

create policy "Drivers can update their own rides"
  on rides for update using (auth.uid() = driver_id);

create policy "Drivers can delete their own rides"
  on rides for delete using (auth.uid() = driver_id);

-- ---------- RIDE STOPS (mid-stops along a ride) ----------
create table if not exists ride_stops (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references rides(id) on delete cascade,
  stop_name text not null,
  stop_order int not null default 0,
  estimated_time timestamptz,
  created_at timestamptz not null default now()
);

alter table ride_stops enable row level security;

create policy "Ride stops are viewable by everyone"
  on ride_stops for select using (true);

create policy "Drivers manage stops for their own rides"
  on ride_stops for all using (
    exists (select 1 from rides r where r.id = ride_id and r.driver_id = auth.uid())
  ) with check (
    exists (select 1 from rides r where r.id = ride_id and r.driver_id = auth.uid())
  );

-- ---------- RIDE BOOKINGS (riders joining a ride) ----------
create table if not exists ride_bookings (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references rides(id) on delete cascade,
  rider_id uuid not null references profiles(id) on delete cascade,
  pickup_stop_id uuid references ride_stops(id) on delete set null,
  seats_booked int not null default 1 check (seats_booked > 0),
  status text not null default 'pending'
    check (status in ('pending','confirmed','cancelled','completed')),
  created_at timestamptz not null default now(),
  unique (ride_id, rider_id)
);

alter table ride_bookings enable row level security;

create policy "Riders view their own bookings, drivers view bookings on their rides"
  on ride_bookings for select using (
    auth.uid() = rider_id
    or exists (select 1 from rides r where r.id = ride_id and r.driver_id = auth.uid())
  );

create policy "Riders can create their own bookings"
  on ride_bookings for insert with check (auth.uid() = rider_id);

create policy "Riders cancel own bookings, drivers update bookings on their rides"
  on ride_bookings for update using (
    auth.uid() = rider_id
    or exists (select 1 from rides r where r.id = ride_id and r.driver_id = auth.uid())
  );

-- ---------- Helpful indexes ----------
create index if not exists idx_rides_source on rides (lower(source));
create index if not exists idx_rides_destination on rides (lower(destination));
create index if not exists idx_rides_departure on rides (departure_time);
create index if not exists idx_bookings_ride on ride_bookings (ride_id);
create index if not exists idx_stops_ride on ride_stops (ride_id, stop_order);
