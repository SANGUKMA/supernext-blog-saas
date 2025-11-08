-- Core domain schema for blog experience SaaS

-- Ensure required extensions --------------------------------------------------
create extension if not exists "pgcrypto" with schema public;

-- 1. Enumerated types --------------------------------------------------------

create type user_role as enum ('advertiser', 'influencer');
create type sns_platform as enum ('naver_blog', 'youtube', 'instagram', 'threads', 'other');
create type campaign_status as enum ('draft', 'recruiting', 'closed', 'selected');
create type application_status as enum ('submitted', 'selected', 'rejected');

-- 2. Profiles ----------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  name text not null,
  phone text not null,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_phone_key on public.profiles (phone);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by owner" on public.profiles
  for select using (auth.uid() = id);

create policy "Profiles are insertable by owner" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Profiles are updatable by owner" on public.profiles
  for update using (auth.uid() = id);

-- 3. Advertiser details -------------------------------------------------------

create table if not exists public.advertiser_profiles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  company_name text not null,
  business_number text not null,
  location text,
  category text,
  homepage_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists advertiser_profiles_business_number_key
  on public.advertiser_profiles (business_number);

alter table public.advertiser_profiles enable row level security;

create policy "Advertiser detail accessible by owner" on public.advertiser_profiles
  for select using (auth.uid() = profile_id);

create policy "Advertiser detail insertable by owner" on public.advertiser_profiles
  for insert with check (auth.uid() = profile_id);

create policy "Advertiser detail updatable by owner" on public.advertiser_profiles
  for update using (auth.uid() = profile_id);

-- 4. Influencer details -------------------------------------------------------

create table if not exists public.influencer_profiles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  birthdate date,
  primary_channel sns_platform,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.influencer_profiles enable row level security;

create policy "Influencer detail accessible by owner" on public.influencer_profiles
  for select using (auth.uid() = profile_id);

create policy "Influencer detail insertable by owner" on public.influencer_profiles
  for insert with check (auth.uid() = profile_id);

create policy "Influencer detail updatable by owner" on public.influencer_profiles
  for update using (auth.uid() = profile_id);

-- 4-1. SNS channels

create table if not exists public.influencer_channels (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.influencer_profiles(profile_id) on delete cascade,
  platform sns_platform not null,
  handle text not null,
  url text not null,
  created_at timestamptz not null default now()
);

create index if not exists influencer_channels_profile_idx on public.influencer_channels (profile_id);

alter table public.influencer_channels enable row level security;

create policy "Channels visible to owner" on public.influencer_channels
  for select using (auth.uid() = profile_id);

create policy "Channels insertable by owner" on public.influencer_channels
  for insert with check (auth.uid() = profile_id);

create policy "Channels updatable by owner" on public.influencer_channels
  for update using (auth.uid() = profile_id);

create policy "Channels deletable by owner" on public.influencer_channels
  for delete using (auth.uid() = profile_id);

-- 5. Campaigns ----------------------------------------------------------------

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  summary text,
  description text,
  mission text not null,
  benefits text not null,
  store_info text,
  recruitment_start date not null,
  recruitment_end date not null,
  capacity integer not null check (capacity > 0),
  status campaign_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists campaigns_advertiser_status_idx on public.campaigns (advertiser_id, status);
create index if not exists campaigns_status_idx on public.campaigns (status);

alter table public.campaigns enable row level security;

create policy "Campaigns public visibility" on public.campaigns
  for select using (status <> 'draft');

create policy "Campaign owner visibility" on public.campaigns
  for select using (auth.uid() = advertiser_id);

create policy "Campaign owner insert" on public.campaigns
  for insert with check (
    auth.uid() = advertiser_id
    and exists (
      select 1 from public.profiles p
      where p.id = advertiser_id and p.role = 'advertiser'
    )
  );

create policy "Campaign owner update" on public.campaigns
  for update using (auth.uid() = advertiser_id);

create policy "Campaign owner delete" on public.campaigns
  for delete using (auth.uid() = advertiser_id);

-- 5-1. Campaign categories

create table if not exists public.campaign_categories (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  category text not null,
  primary key (campaign_id, category)
);

alter table public.campaign_categories enable row level security;

create policy "Campaign categories visible publicly" on public.campaign_categories
  for select using (true);

create policy "Campaign categories manageable by owner" on public.campaign_categories
  for all using (
    auth.uid() = (
      select advertiser_id from public.campaigns c where c.id = campaign_id
    )
  ) with check (
    auth.uid() = (
      select advertiser_id from public.campaigns c where c.id = campaign_id
    )
  );

-- 5-2. Campaign media

create table if not exists public.campaign_media (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  url text not null,
  media_type text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists campaign_media_campaign_idx on public.campaign_media (campaign_id);

alter table public.campaign_media enable row level security;

create policy "Campaign media visible publicly" on public.campaign_media
  for select using (true);

create policy "Campaign media manageable by owner" on public.campaign_media
  for all using (
    auth.uid() = (
      select advertiser_id from public.campaigns c where c.id = campaign_id
    )
  ) with check (
    auth.uid() = (
      select advertiser_id from public.campaigns c where c.id = campaign_id
    )
  );

-- 6. Applications -------------------------------------------------------------

create table if not exists public.campaign_applications (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  influencer_id uuid not null references public.profiles(id) on delete cascade,
  status application_status not null default 'submitted',
  motivation text,
  planned_visit_date date,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, influencer_id)
);

create index if not exists campaign_applications_campaign_idx on public.campaign_applications (campaign_id);
create index if not exists campaign_applications_influencer_idx on public.campaign_applications (influencer_id);

alter table public.campaign_applications enable row level security;

create policy "Applications visible to influencer" on public.campaign_applications
  for select using (auth.uid() = influencer_id);

create policy "Applications visible to campaign owner" on public.campaign_applications
  for select using (
    auth.uid() = (
      select advertiser_id from public.campaigns c where c.id = campaign_id
    )
  );

create policy "Applications insertable by influencer" on public.campaign_applications
  for insert with check (
    auth.uid() = influencer_id
    and exists (
      select 1
      from public.profiles p
      where p.id = influencer_id and p.role = 'influencer'
    )
    and exists (
      select 1
      from public.campaigns c
      where c.id = campaign_id and c.status = 'recruiting'
    )
  );

create policy "Applications updatable by campaign owner" on public.campaign_applications
  for update using (
    auth.uid() = (
      select advertiser_id from public.campaigns c where c.id = campaign_id
    )
  );

-- 7. Selection logs -----------------------------------------------------------

create table if not exists public.campaign_selection_logs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.campaign_applications(id) on delete cascade,
  previous_status application_status,
  new_status application_status not null,
  changed_by uuid not null references public.profiles(id),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists selection_logs_application_idx on public.campaign_selection_logs (application_id);

alter table public.campaign_selection_logs enable row level security;

create policy "Selection logs visible to campaign owner" on public.campaign_selection_logs
  for select using (
    auth.uid() = (
      select advertiser_id
      from public.campaigns c
      join public.campaign_applications a on a.campaign_id = c.id
      where a.id = application_id
    )
  );

create policy "Selection logs visible to influencer" on public.campaign_selection_logs
  for select using (
    auth.uid() = (
      select influencer_id
      from public.campaign_applications a
      where a.id = application_id
    )
  );

create policy "Selection logs insertable by campaign owner" on public.campaign_selection_logs
  for insert with check (
    auth.uid() = changed_by
    and auth.uid() = (
      select advertiser_id
      from public.campaigns c
      join public.campaign_applications a on a.campaign_id = c.id
      where a.id = application_id
    )
  );

-- 8. Notifications ------------------------------------------------------------

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  payload jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_idx on public.notifications (recipient_id, read_at);

alter table public.notifications enable row level security;

create policy "Notifications visible to recipient" on public.notifications
  for select using (auth.uid() = recipient_id);

create policy "Notifications insertable for recipient" on public.notifications
  for insert with check (auth.uid() = recipient_id);

create policy "Notifications updatable by recipient" on public.notifications
  for update using (auth.uid() = recipient_id);

-- 9. Utility functions --------------------------------------------------------

create extension if not exists "pgcrypto" with schema public;

-- Ensure `updated_at` columns can be maintained via triggers if desired later.

