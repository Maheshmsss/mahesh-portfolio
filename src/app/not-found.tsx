import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <section className="status-page" aria-labelledby="not-found-title">
      <div className="container-wide status-page-inner">
        <BrandMark size={54} />
        <p className="eyebrow">Error 404 · Signal lost</p>
        <h1 id="not-found-title" className="status-page-title">
          This page isn&apos;t in the verified set.
        </h1>
        <p className="status-page-text">
          The address may be mistyped, or the page may have moved. Head back to
          the portfolio or jump straight into the project case studies.
        </p>
        <div className="status-page-actions">
          <Link href="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to home
          </Link>
          <Link href="/projects" className="btn btn-secondary">
            Explore projects
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
