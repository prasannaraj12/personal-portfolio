import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { InlineScript } from "@/components/experience/InlineScript";
import { introBootScript } from "@/lib/intro-script";
import { siteConfig } from "@/lib/site";
import { profileData } from "@/data/profile";
import "./globals.css";

const bebas = Bebas_Neue({
  variable: "--font-bebas",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

/** The chapter voice — used sparingly: chapter titles and editorial emphasis only. */
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#07080F",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const description =
  "Portfolio of Prasanna Raj R, an AI/ML engineer specializing in Generative AI, LLM applications, Agentic AI systems, and fine-tuned open-weight language models.";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "Prasanna Raj — The Experience | AI / ML Engineer",
    template: "%s | Prasanna Raj",
  },
  description,
  keywords: [
    "Prasanna Raj R",
    "Prasannaraj",
    "AI Engineer",
    "Machine Learning Engineer",
    "Generative AI",
    "Agentic AI",
    "LLM Fine-Tuning",
    "LangGraph",
    "LangChain",
    "FastAPI",
    "AgentDB",
    "CrawlNews",
    "Sri Sairam College of Engineering",
    "Bengaluru",
  ],
  authors: [{ name: "Prasanna Raj R", url: siteConfig.url }],
  creator: "Prasanna Raj R",
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon.ico" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    title: "Prasanna Raj — The Experience",
    description:
      "Cinematic portfolio of Prasanna Raj R, an AI/ML Engineer specializing in Generative AI, LLM applications, Agentic AI systems, and fine-tuned open-weight models.",
    siteName: siteConfig.title,
  },
  twitter: {
    card: "summary_large_image",
    title: "Prasanna Raj — The Experience",
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Prasanna Raj R",
    jobTitle: "AI / ML Engineer",
    url: siteConfig.url,
    sameAs: [profileData.links.github, profileData.links.linkedin],
    worksFor: {
      "@type": "Organization",
      name: "Crawl Corp India Private Limited",
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Sri Sairam College of Engineering, Bengaluru",
    },
    knowsAbout: [
      "Artificial Intelligence",
      "Machine Learning",
      "Generative AI",
      "Agentic AI",
      "LLM Fine-Tuning (QLoRA / PEFT)",
      "LangChain & LangGraph",
      "FastAPI & Node.js Backend",
      "Full-Stack AI Applications",
    ],
  };

  return (
    <html
      lang="en"
      // data-intro is set by the inline boot script before hydration.
      suppressHydrationWarning
      className={`${bebas.variable} ${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} antialiased`}
    >
      <head>
        <InlineScript html={introBootScript} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="min-h-svh text-ivory">{children}</body>
    </html>
  );
}
