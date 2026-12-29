import type { Metadata } from "next";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import ProjectCard from "@/components/ProjectCard";

const description = "Selected projects by STOARC — homes, workplaces and public spaces.";

export const metadata: Metadata = {
  title: "Projects",
  description,
  alternates: { canonical: "/projects" },
  openGraph: {
    type: "website",
    siteName: site.name,
    url: "/projects",
    title: `Projects — ${site.name}`,
    description,
  },
};

/** /projects: all projects */
export default function ProjectsPage() {
  return (
    <section className="bg-sand pt-32">
      <div className="mx-auto max-w-[1440px] px-6 pb-32 md:px-10">
        <p className="text-xs tracking-[0.2em] text-maroon/70">PROJECTS</p>
        <h1 className="font-display mt-3 mb-16 text-5xl font-semibold md:text-7xl">All work</h1>
        <div className="grid gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.slug} project={p} />
          ))}
        </div>
      </div>
    </section>
  );
}