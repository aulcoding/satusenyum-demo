import { Link } from "@tanstack/react-router";
import { AtSign, MessageCircle } from "lucide-react";
import fullLogo from "@/assets/brand/logo-480.webp";
import { FUND_ORDER } from "@/components/home/fund-icons";
import { copy } from "@/lib/copy";
import { institution } from "@/lib/institution";

// Read once when the page loads: a year does not change under a visitor.
const YEAR = new Date().getFullYear();

const footerLink =
  "inline-flex min-h-11 w-fit items-center gap-2 text-small font-semibold underline-offset-4 hover:underline focus-visible:outline-current";

function contactLinks() {
  return (
    <div className="flex flex-col">
      {institution.contactUrl && (
        <a
          href={institution.contactUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={footerLink}
        >
          <MessageCircle size={18} strokeWidth={1.75} aria-hidden /> {copy.footer.whatsapp}
        </a>
      )}
      {institution.instagramUrl && (
        <a
          href={institution.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={footerLink}
        >
          <AtSign size={18} strokeWidth={1.75} aria-hidden /> {copy.footer.instagram}
        </a>
      )}
    </div>
  );
}

/**
 * The brand footer (DESIGN.md §5): the full logo on a white tile, on the logo's green; deep
 * green in the dark. The fund types lead to the open campaigns of that type.
 */
export function PublicFooter() {
  return (
    <footer className="bg-primary text-primary-foreground dark:bg-inverse dark:text-inverse-foreground">
      <div className="page-container page-grid gap-y-8 pt-12 pb-24 lg:pt-16">
        <div className="col-span-full space-y-4 lg:col-span-5">
          <img
            src={fullLogo}
            alt="Alhijrah Peduli"
            className="h-16 w-fit rounded-xl bg-white p-1.5"
          />
          <p className="text-small">{copy.home.heroText}</p>
        </div>
        <div className="col-span-full grid grid-cols-2 gap-6 lg:col-span-6 lg:col-start-7">
          <div>
            <p className="mb-2 text-eyebrow font-semibold uppercase">{copy.footer.contact}</p>
            {contactLinks()}
          </div>
          <div>
            <p className="mb-2 text-eyebrow font-semibold uppercase">{copy.footer.support}</p>
            <ul>
              {FUND_ORDER.map((type) => (
                <li key={type}>
                  <Link to="/" search={{ jenis: type }} hash="kampanye" className={footerLink}>
                    {copy.fundLabel[type]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="col-span-full border-t border-primary-foreground/20 pt-6 text-small dark:border-inverse-foreground/20">
          {copy.footer.copyright(YEAR)}
        </p>
      </div>
    </footer>
  );
}
