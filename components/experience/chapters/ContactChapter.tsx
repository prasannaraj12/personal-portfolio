import { profileData } from "@/data/profile";
import { siteConfig } from "@/lib/site";
import { chapterById } from "@/lib/chapters";
import { CopyEmail } from "../contact/CopyEmail";
import { ChapterSlate, LinesTitle } from "./ChapterSlate";

/** Chapter 7 · The Pier · first light. The headline, then clear ways to get in touch. */
export function ContactChapter() {
  const { email, linkedin, github, phone } = profileData.links;
  return (
    <section id="contact" data-chapter="6" aria-labelledby="contact-title" className="chapter chapter-contact">
      {/* First light over the pier — CSS gradients + one small SVG; no images, no WebGL. */}
      <div aria-hidden className="dawn">
        <div className="dawn-sky" />
        <div className="dawn-stars" />
        <div className="dawn-sun" />
        <div className="dawn-sea">
          <div className="dawn-path" />
          <div className="dawn-shimmer" />
        </div>
        <svg className="dawn-pier" viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice">
          <path d="M0 170 L640 150 L660 150 L660 160 L0 182 Z" />
          {[60, 150, 240, 330, 420, 510, 600].map((x, i) => (
            <rect key={x} x={x} y={175 - i * 3} width="7" height={95} />
          ))}
          <rect x="628" y="96" width="5" height="58" />
          <circle cx="630" cy="94" r="7" className="dawn-lamp" />
          <path d="M1040 190 C1180 170 1330 168 1600 178 L1600 260 L1040 260 Z" />
          <path d="M1120 186 L1124 120 L1128 186 Z M1110 128 Q1124 110 1146 124 M1124 120 Q1100 108 1086 120" className="dawn-palm" />
          <path d="M1240 182 L1243 136 L1246 182 Z M1243 136 Q1262 122 1278 134 M1243 136 Q1226 124 1210 134" className="dawn-palm" />
        </svg>
      </div>
      <div className="chapter-inner contact-inner">
        <ChapterSlate chapter={chapterById("contact")} />
        <LinesTitle id="contact-title" className="contact-title" lines={["Every horizon is", "the start of the next one."]} />

        <div className="contact-plate" data-reveal="wipe">
          <p className="contact-cta">Let&rsquo;s talk.</p>
          <div className="contact-email">
            <a href={`mailto:${email}`} className="contact-email-link">
              {email}
            </a>
            <CopyEmail email={email} />
          </div>
          <div className="contact-actions">
            <a className="btn btn-ink-outline" href={linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn <span aria-hidden>↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a className="btn btn-ink-outline" href={github} target="_blank" rel="noopener noreferrer">
              GitHub <span aria-hidden>↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a className="btn btn-ink" href={siteConfig.resume.href} download={siteConfig.resume.downloadName}>
              Download résumé
            </a>
          </div>
          <p className="contact-phone">
            Or call <a href={`tel:${phone.replace(/\s+/g, "")}`}>{phone}</a>
          </p>
        </div>

        <nav className="contact-foot" aria-label="End of the film">
          <a href={"?intro=replay&mode=cinema"}>↺ Replay the film</a>
          <a href="#top">Back to the bay ↑</a>
        </nav>
      </div>
    </section>
  );
}
