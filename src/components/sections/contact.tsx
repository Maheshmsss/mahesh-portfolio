import Link from "next/link";
import { ArrowUpRight, FileText, Mail, MapPin } from "lucide-react";
import { linkedinDisplay, profile } from "@/content";
import { ContactForm } from "@/components/sections/contact-form";
import { GithubIcon } from "@/components/icons/github-icon";
import { LinkedinIcon } from "@/components/icons/linkedin-icon";

export function Contact() {
  return (
    <section id="contact" className="section section--tint contact-section" aria-labelledby="contact-heading">
      <div className="contact-glow" aria-hidden="true" />
      <div className="container-wide contact-layout">
        <div className="contact-copy">
          <p className="eyebrow">
            <span className="eyebrow-index">06</span>
            <span className="eyebrow-separator" aria-hidden="true">
              /
            </span>
            Contact
          </p>
          <h2 id="contact-heading" className="section-title contact-title">
            Let&apos;s build systems
            <br />
            <span className="text-amber">that can be trusted.</span>
          </h2>
          <p className="contact-lead">
            I&apos;m looking for an entry-level AI Engineer or AI Forward
            Deployed Engineer role where grounded AI meets real users and real
            backend constraints. If that sounds like your team, send a note.
          </p>

          <div className="contact-availability">
            <span className="status-dot" aria-hidden="true" />
            <div>
              <strong>{profile.availability}</strong>
              <span>{profile.location.display}</span>
            </div>
          </div>

          <ul className="contact-channels">
            {profile.publicEmail && (
              <li>
                <a
                  href={`mailto:${profile.publicEmail}`}
                  className="contact-channel"
                >
                  <span className="contact-channel-icon" aria-hidden="true">
                    <Mail size={17} />
                  </span>
                  <span>
                    <strong>Email</strong>
                    <span>{profile.publicEmail}</span>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            )}
            {profile.linkedinUrl && (
              <li>
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-channel"
                >
                  <span className="contact-channel-icon" aria-hidden="true">
                    <LinkedinIcon size={17} />
                  </span>
                  <span>
                    <strong>LinkedIn</strong>
                    <span>{linkedinDisplay}</span>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            )}
            <li>
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-channel"
              >
                <span className="contact-channel-icon" aria-hidden="true">
                  <GithubIcon size={17} />
                </span>
                <span>
                  <strong>GitHub</strong>
                  <span>github.com/{profile.githubHandle}</span>
                </span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </li>
            <li>
              <Link href="/resume" className="contact-channel">
                <span className="contact-channel-icon" aria-hidden="true">
                  <FileText size={17} />
                </span>
                <span>
                  <strong>Resume</strong>
                  <span>Verified experience, projects, and skills</span>
                </span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </li>
            <li>
              <div className="contact-channel contact-channel--static">
                <span className="contact-channel-icon" aria-hidden="true">
                  <MapPin size={17} />
                </span>
                <span>
                  <strong>Location</strong>
                  <span>{profile.location.display}</span>
                </span>
              </div>
            </li>
          </ul>
        </div>

        <div className="contact-form-wrap">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
