import { ExperienceItem } from "@/types";

export const experienceData: ExperienceItem[] = [
  {
    role: "Junior AI Engineer Intern",
    company: "Crawl Corp India Private Limited",
    period: "Jul 2026 – Present",
    type: "Internship",
    location: "Bengaluru, India",
    description:
      "Building CrawlNews and RentYourMate end-to-end across AI pipelines, LLM fine-tuning, and full-stack APIs.",
    highlights: [
      "Architected CrawlNews: a 6-agent pipeline for RSS ingestion, deduplication, fact verification, and LLM summarization across 31 feeds on a 15-minute cycle.",
      "Built RentYourMate: a verified marketplace (Flutter, Node.js/Express, PostgreSQL, Firebase) with KYC/selfie verification, bookings, and escrow payments.",
    ],
    technologies: [
      "Python",
      "LangChain",
      "LangGraph",
      "FastAPI",
      "Node.js",
      "Flutter",
      "PostgreSQL",
      "Docker",
    ],
  },
  {
    role: "Data Analyst Intern",
    company: "NoviTech R&D Private Limited",
    period: "Sep–Oct 2024",
    type: "Internship",
    location: "Bengaluru, India",
    description:
      "Automated data-cleaning and visualization pipelines in Python, cutting preprocessing turnaround by 40%.",
    highlights: [
      "Built automated cleaning, quality-check, and transformation pipelines using Python and Pandas.",
      "Engineered recurring Matplotlib reporting workflows, reducing preprocessing time by 40%.",
    ],
    technologies: [
      "Python",
      "Pandas",
      "Matplotlib",
      "Data Cleaning",
      "ETL Pipelines",
    ],
  },
  {
    role: "Green Intern",
    company: "1M1B (1 Million for 1 Billion)",
    period: "Sep–Oct 2025",
    type: "Internship",
    location: "India",
    description:
      "Conducted data-driven sustainability research and impact modeling for initiatives serving 1M+ beneficiaries.",
    highlights: [
      "Modeled environmental impact datasets across initiatives reaching 1M+ beneficiaries.",
      "Synthesized quantitative findings into concise executive summaries and policy reports.",
    ],
    technologies: [
      "Python",
      "Data Analysis",
      "Data Modeling",
      "Quantitative Research",
    ],
  },
];
