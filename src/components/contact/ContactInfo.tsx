import { ArrowUpRight, Code, Link2, Mail, MapPin, type LucideIcon } from "lucide-react";

import { siteConfig } from "@/config/site";

type InfoItem = {
  label: string;
  value: string;
  icon: LucideIcon;
  href?: string;
  external?: boolean;
};

/** A link counts as set when it is not empty and not a [placeholder] */
const isSet = (url: string) => url.trim().length > 0 && !url.includes("[");

function getItems(): InfoItem[] {
  const items: InfoItem[] = [
    { label: "E-Mail", value: siteConfig.email, href: `mailto:${siteConfig.email}`, icon: Mail },
    { label: "Standort", value: siteConfig.location, icon: MapPin },
  ];
  if (isSet(siteConfig.socials.github)) {
    items.push({
      label: "GitHub",
      value: siteConfig.socials.github.replace(/^https?:\/\/(www\.)?/, ""),
      href: siteConfig.socials.github,
      external: true,
      icon: Code,
    });
  }
  if (isSet(siteConfig.socials.linkedin)) {
    items.push({
      label: "LinkedIn",
      value: "Profil ansehen",
      href: siteConfig.socials.linkedin,
      external: true,
      icon: Link2,
    });
  }
  return items;
}

const rowClass =
  "group flex items-center gap-4 rounded-lg border border-transparent p-3 -mx-3 transition-[border-color,background-color] duration-300";

/** E-mail, location and social links with subtle hover light */
export function ContactInfo() {
  return (
    <ul className="space-y-2">
      {getItems().map((item) => {
        const Icon = item.icon;
        const content = (
          <>
            <span className="relative flex size-12 shrink-0 items-center justify-center rounded-md border border-line bg-surface-2/70 transition-[border-color,box-shadow] duration-300 group-hover:border-line-accent group-hover:shadow-glow-sm">
              <Icon
                aria-hidden="true"
                className="size-5 text-accent transition-transform duration-300 group-hover:scale-110"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-mono text-label text-fg-subtle uppercase">
                {item.label}
              </span>
              <span className="mt-0.5 block break-all text-fg">{item.value}</span>
            </span>
            {item.href ? (
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 shrink-0 text-fg-subtle transition-[transform,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
              />
            ) : null}
          </>
        );

        return (
          <li key={item.label}>
            {item.href ? (
              <a
                href={item.href}
                className={`${rowClass} hover:border-line hover:bg-surface-2/50`}
                {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {content}
                {item.external ? <span className="sr-only">(öffnet in neuem Tab)</span> : null}
              </a>
            ) : (
              <div className={rowClass}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
