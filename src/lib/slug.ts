/**
 * A campaign address from its title: "Sumur Bor Desa Sukamaju" becomes
 * "sumur-bor-desa-sukamaju". Accents are dropped, anything else that is not a
 * letter or digit becomes one dash. The API checks the same pattern.
 */
export function slugify(title: string) {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
