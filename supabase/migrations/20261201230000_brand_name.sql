-- Public name is Philly Fades Buzz Boxx. Stored copy keeps the old name until this runs.

do $$
begin
  if to_regclass('public.site_copy') is not null then
    update public.site_copy
    set value = 'Philly Fades Buzz Boxx is Mike Webb Jr.’s house-call chair. Memberships and house calls happen in the home. The van is for community days and events across Philadelphia, Montgomery, and Chester Counties. Officially dispatched from Barbers on Broad.'
    where key = 'home.hero.subheadline';

    update public.site_copy
    set value = 'Philly Fades Haircuts LLC d/b/a Philly Fades Buzz Boxx. One barber. A host shop on North Broad Street.'
    where key = 'about.intro';

    update public.site_copy
    set value = replace(value, 'Buzz Boxx PXV', 'Philly Fades Buzz Boxx')
    where value like '%Buzz Boxx PXV%';
  end if;

  if to_regclass('public.site_events') is not null then
    update public.site_events
    set description = replace(description, 'the Buzz Boxx van', 'the Philly Fades Buzz Boxx van')
    where description like '%the Buzz Boxx van%';
  end if;
end $$;
