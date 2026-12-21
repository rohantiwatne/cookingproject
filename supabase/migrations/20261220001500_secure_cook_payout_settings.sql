drop policy if exists "Authenticated users can read payout percentage"
  on public.platform_settings;

revoke select on public.platform_settings from authenticated, anon;
