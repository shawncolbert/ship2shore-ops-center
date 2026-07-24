// Per-tenant integrations. Env vars override so a white-label client can point
// at their own Calendly without a code change.
export const CALENDLY_URL =
  import.meta.env.VITE_CALENDLY_URL || 'https://calendly.com/whaleyinc';

// Build a Calendly link with the contact's details prefilled.
export function calendlyPrefillUrl(contact, { embed = false } = {}) {
  let base = CALENDLY_URL;
  try {
    const u = new URL(base);
    if (contact?.full_name) u.searchParams.set('name', contact.full_name);
    if (contact?.email) u.searchParams.set('email', contact.email);
    if (contact?.phone) u.searchParams.set('a1', contact.phone); // common phone question
    if (embed) {
      u.searchParams.set('embed_domain',
        typeof location !== 'undefined' ? location.hostname : 'localhost');
      u.searchParams.set('embed_type', 'Inline');
      u.searchParams.set('hide_gdpr_banner', '1');
    }
    return u.toString();
  } catch {
    return base;
  }
}

// mailto: link with a sensible default subject.
export function mailtoUrl(contact) {
  const subject = `Ship2Shore - ${contact?.full_name || ''}`.trim();
  const params = new URLSearchParams({ subject });
  return `mailto:${contact?.email || ''}?${params.toString()}`;
}
