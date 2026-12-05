-- The public button should book an appointment at the shop, not a chair.

do $$
begin
  if to_regclass('public.site_settings') is not null then
    update public.site_settings
    set in_shop_label = 'Book an appointment at Barbers on Broad'
    where in_shop_label = 'Book In-Shop Chair (North Philly)';
  end if;
end $$;
