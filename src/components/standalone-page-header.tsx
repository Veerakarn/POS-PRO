import Link from "next/link";

export function StandalonePageHeader({ title, homeHref }: { title: string; homeHref?: string }) {
  const brand = <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/restaurant-logo.png" alt="" width={38} height={38} />
    <span className="standalone-brand-copy"><strong>F.A.A</strong><small>{title}</small></span>
  </>;
  return <header className="standalone-page-header print-hide">
    {homeHref ? <Link className="standalone-brand" href={homeHref}>{brand}</Link> : <div className="standalone-brand">{brand}</div>}
  </header>;
}
