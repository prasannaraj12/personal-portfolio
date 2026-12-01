import { ArrowUpRight, Download, GraduationCap, Mail, MapPin } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { profileData } from "@/data/profile";
import { experienceData } from "@/data/experience";
import { educationData } from "@/data/education";
import { projectsData } from "@/data/projects";
import { siteConfig } from "@/lib/site";
import { ButtonLink } from "../ui/Button";

/* Recruiter briefing — every fact is read from /data (no invented content). */

export function RecruiterBriefingHeading() {
  return (
    <div className="space-y-2">
      <p className="eyebrow text-coral">Recruiter Fast-Track</p>
      <h2 id="recruiter-title" className="font-display text-[2.4rem] leading-[0.9] tracking-wide text-balance sm:text-6xl">
        {profileData.name}
      </h2>
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-amber">
        <span className="whitespace-nowrap">{profileData.role}</span>
        <span aria-hidden className="mx-2 hidden text-ivory/30 sm:inline">
          /
        </span>
        <span className="mt-1 block text-ivory/60 sm:mt-0 sm:inline">{profileData.location}</span>
      </p>
    </div>
  );
}

export function RecruiterBriefingBody() {
  const current = experienceData[0];
  const education = educationData[0];
  const featured = projectsData.slice(0, 3);

  return (
    <div className="space-y-7 text-sm">
      <p className="max-w-prose leading-relaxed text-ivory/75">{profileData.supportingStatement}</p>

      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-ivory/10 bg-ivory/[0.03] p-4">
          <dt className="eyebrow text-ivory/50">Current role</dt>
          <dd className="mt-2 font-medium">{current.role}</dd>
          <dd className="text-ivory/65">
            {current.company} · {current.period}
          </dd>
        </div>
        <div className="rounded-2xl border border-ivory/10 bg-ivory/[0.03] p-4">
          <dt className="eyebrow flex items-center gap-2 text-ivory/50">
            <GraduationCap aria-hidden className="size-3.5" /> Education
          </dt>
          <dd className="mt-2 font-medium">{education.degree}</dd>
          <dd className="text-ivory/65">
            {education.institution} · {education.period} · CGPA {profileData.cgpa}
          </dd>
        </div>
      </dl>

      <section aria-labelledby="recruiter-focus" className="space-y-3">
        <h3 id="recruiter-focus" className="eyebrow text-ivory/50">
          Focus areas
        </h3>
        <ul className="flex flex-wrap gap-2">
          {profileData.currentFocus.map((item) => (
            <li key={item} className="rounded-full border border-cyan/25 bg-cyan/[0.06] px-3 py-1 text-xs text-cyan">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="recruiter-projects" className="space-y-3">
        <h3 id="recruiter-projects" className="eyebrow text-ivory/50">
          Featured projects
        </h3>
        <ol className="divide-y divide-ivory/10 rounded-2xl border border-ivory/10">
          {featured.map((project, i) => (
            <li key={project.id} className="flex items-baseline gap-4 p-4">
              <span className="font-mono text-xs text-coral">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <p className="font-display text-2xl tracking-wide">{project.title}</p>
                <p className="text-ivory/65">{project.subtitle}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <p className="inline-flex items-center gap-2 text-ivory/60">
        <MapPin aria-hidden className="size-4" /> {profileData.location}
      </p>
    </div>
  );
}

export function RecruiterBriefingActions() {
  const linkClass =
    "inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm text-ivory/75 transition-colors hover:text-ivory";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <ButtonLink href={siteConfig.resume.href} download={siteConfig.resume.downloadName} icon={<Download className="size-4" />}>
        Resume
      </ButtonLink>
      <ButtonLink href={`mailto:${profileData.links.email}`} variant="secondary" icon={<Mail className="size-4" />}>
        Email
      </ButtonLink>
      <a className={linkClass} href={profileData.links.linkedin} target="_blank" rel="noopener noreferrer">
        <FaLinkedin aria-hidden className="size-4" /> LinkedIn <ArrowUpRight aria-hidden className="size-3.5" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      <a className={linkClass} href={profileData.links.github} target="_blank" rel="noopener noreferrer">
        <FaGithub aria-hidden className="size-4" /> GitHub <ArrowUpRight aria-hidden className="size-3.5" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </div>
  );
}
