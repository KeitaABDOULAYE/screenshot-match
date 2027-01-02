import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Panel } from "@/components/app-shell";
import { FormulaBox } from "@/components/formation-nav";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { COURSES } from "@/lib/data/courses";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/formation/cours/$slug")({
  loader: ({ params }) => {
    const course = COURSES.find((c) => c.slug === params.slug);
    if (!course) throw notFound();
    return course;
  },
  head: ({ loaderData }) =>
    loaderData ? seo(loaderData.title, loaderData.summary) : { meta: [{ title: "Cours — XYNERGIX CI" }, { name: "robots", content: "noindex" }] },
  component: Page,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Page() {
  const course = Route.useLoaderData();
  return (
    <article className="mx-auto max-w-3xl">
      <Link to="/formation" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="size-4" /> Tous les cours
      </Link>
      <p className="text-xs font-semibold uppercase tracking-widest text-cyan-deep">{course.level} · {course.minutes} min</p>
      <h1 className="mt-1 text-3xl font-bold">{course.title}</h1>
      <p className="mt-2 text-muted-foreground">{course.summary}</p>
      <div className="mt-6 space-y-4">
        {course.sections.map((s) => (
          <Panel key={s.heading}>
            <h2 className="text-lg font-semibold">{s.heading}</h2>
            <div className="mt-2 space-y-2 text-sm leading-relaxed">
              {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
              {s.formula && <FormulaBox>{s.formula}</FormulaBox>}
            </div>
          </Panel>
        ))}
      </div>
      {course.tool && (
        <Button className="mt-6" asChild>
          <Link to={course.tool.path}>{course.tool.label} <ArrowRight /></Link>
        </Button>
      )}
      <Button variant="outline" className="ml-0 mt-4 sm:ml-3" asChild><Link to="/formation/quiz" search={{ niveau: course.level === 'Bases' ? 'debutant' : 'intermediaire' }}>Tester mes connaissances · 10 questions</Link></Button>
    </article>
  );
}
