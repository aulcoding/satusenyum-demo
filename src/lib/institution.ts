/**
 * The institution's name, contact link and Instagram: the client's values, set at build time
 * (VITE_INSTITUTION_NAME, VITE_CONTACT_URL, VITE_INSTAGRAM_URL). Unset, what shows them stays hidden.
 */
export const institution = {
  // `||`, not `??`: compose passes an unset value as "", which must read as unset.
  name: (import.meta.env.VITE_INSTITUTION_NAME as string | undefined) || undefined,
  contactUrl: (import.meta.env.VITE_CONTACT_URL as string | undefined) || undefined,
  instagramUrl: (import.meta.env.VITE_INSTAGRAM_URL as string | undefined) || undefined,
};
