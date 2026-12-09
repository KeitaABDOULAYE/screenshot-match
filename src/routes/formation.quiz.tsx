import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { PageHeader, Panel } from "@/components/app-shell";
import { FormationNav } from "@/components/formation-nav";
import { Button } from "@/components/ui/button";
import { QUIZ } from "@/lib/data/courses";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/formation/quiz")({
  head: () => seo("Quiz d'électricité", "Testez vos connaissances en dimensionnement électrique : protections, câbles, chute de tension, mise à la terre."),
  component: Page,
});

function Page() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);
  const score = QUIZ.filter((q, i) => answers[i] === q.answer).length;
  const complete = Object.keys(answers).length === QUIZ.length;
  return (
    <div>
      <PageHeader eyebrow="Formation" title="Quiz" description="Huit questions pour vérifier vos acquis. La correction s'affiche à la fin." />
      <FormationNav />
      {done && (
        <p role="status" className="mb-4 rounded-xl bg-navy p-5 text-lg font-semibold text-navy-foreground">
          Votre score : <span className="font-mono text-cyan">{score} / {QUIZ.length}</span>
        </p>
      )}
      <ol className="space-y-4">
        {QUIZ.map((q, i) => (
          <li key={q.question}>
            <Panel>
              <fieldset disabled={done}>
                <legend className="font-semibold">{i + 1}. {q.question}</legend>
                <div className="mt-3 space-y-2">
                  {q.choices.map((c, j) => {
                    const picked = answers[i] === j;
                    const state = !done ? (picked ? "border-primary bg-primary/5" : "") : j === q.answer ? "border-success bg-success-soft" : picked ? "border-destructive bg-danger-soft" : "";
                    return (
                      <label key={c} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${state}`}>
                        <input type="radio" name={`q${i}`} checked={picked} onChange={() => setAnswers({ ...answers, [i]: j })} className="accent-primary" />
                        {c}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {done && <p className="mt-3 text-sm text-muted-foreground">{q.why}</p>}
            </Panel>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {done ? (
          <Button onClick={() => { setAnswers({}); setDone(false); }}>Recommencer</Button>
        ) : (
          <>
            <Button disabled={!complete} onClick={() => setDone(true)}>Valider mes réponses</Button>
            {!complete && <span className="text-sm text-muted-foreground">Répondez à toutes les questions pour valider.</span>}
          </>
        )}
      </div>
    </div>
  );
}
