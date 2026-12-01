import { experienceData } from "@/data/experience";

/**
 * INTERIM (milestone 1): plain, server-rendered experience list so the header's
 * "Experience" link has a real destination. Replaced by the cinematic Career
 * chapter in a later milestone. All content comes from data/experience.ts.
 */
export function ExperienceIndex() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="relative scroll-mt-[var(--header-h)] bg-abyss pb-[var(--space-section)]">
      <div className="mx-auto max-w-[var(--container)] px-[var(--gutter)]">
        <p className="eyebrow text-coral">Career log</p>
        <h2 id="experience-title" className="mt-3 font-display text-display uppercase">
          Experience
        </h2>

        <ol className="mt-12 space-y-px overflow-hidden rounded-[var(--radius-card)] border border-ivory/10 bg-ivory/10">
          {experienceData.map((item) => (
            <li key={`${item.company}-${item.period}`} className="grid gap-3 bg-abyss p-6 sm:grid-cols-[14rem_1fr] sm:gap-8 sm:p-8">
              <div className="font-mono text-xs uppercase tracking-[0.16em] text-ivory/55">
                <p className="text-amber">{item.period}</p>
                <p className="mt-1">{item.type}</p>
                <p className="mt-1">{item.location}</p>
              </div>
              <div>
                <h3 className="font-display text-3xl tracking-wide sm:text-4xl">{item.role}</h3>
                <p className="mt-1 text-ivory/80">{item.company}</p>
                <p className="mt-3 max-w-3xl leading-relaxed text-ivory/65">{item.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
