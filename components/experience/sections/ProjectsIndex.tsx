import { projectsData } from "@/data/projects";

/**
 * INTERIM (milestone 1): a plain, server-rendered index so "Explore Projects"
 * has a real destination. Replaced by the cinematic Missions chapter in the
 * next milestone. Project GitHub links are intentionally omitted — several
 * entries in data/projects.ts point at the generic https://github.com.
 */
export function ProjectsIndex() {
  return (
    <section id="projects" aria-labelledby="projects-title" className="relative scroll-mt-[var(--header-h)] bg-abyss py-[var(--space-section)]">
      <div className="mx-auto max-w-[var(--container)] px-[var(--gutter)]">
        <p className="eyebrow text-coral">Mission select</p>
        <h2 id="projects-title" className="mt-3 font-display text-display uppercase">
          Projects
        </h2>

        <ol className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-ivory/10 bg-ivory/10 sm:grid-cols-2">
          {projectsData.map((project, i) => (
            <li key={project.id} className="bg-abyss p-6 transition-colors hover:bg-slate sm:p-8">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-xs text-coral">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-ivory/50">{project.category}</span>
              </div>
              <h3 className="mt-4 font-display text-3xl tracking-wide sm:text-4xl">{project.title}</h3>
              <p className="mt-1 text-ivory/70">{project.subtitle}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
