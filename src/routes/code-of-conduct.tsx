import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ReviewShell } from "@/components/review/ReviewShell";
import { preamble, rules } from "@/config/conduct";
export const Route = createFileRoute("/code-of-conduct")({ component: Conduct, head:()=>({meta:[{title:"Code of Conduct & Parliamentary Ethics | YDS"}]}) });
function Conduct() {
  const reading = useRef<HTMLElement>(null);
  const progress = useRef<HTMLProgressElement>(null);
  useEffect(() => {
    function update() {
      if (!reading.current || !progress.current) return;
      const box = reading.current.getBoundingClientRect();
      progress.current.value = Math.min(1, Math.max(0, -box.top / Math.max(1,box.height-innerHeight)));
    }
    update(); window.addEventListener("scroll",update,{passive:true}); window.addEventListener("resize",update);
    return () => {window.removeEventListener("scroll",update); window.removeEventListener("resize",update);};
  },[]);
  return <ReviewShell name="conduct-page"><header className="ethics-cover"><div className="summit-width">
      <p className="folio-label">Youth Democratic Summit · Parliamentary ethics</p>
      <h1>Code of <em>Conduct</em></h1>
      <div className="ethics-preamble"><h2>Preamble</h2><p>{preamble}</p></div>
    </div></header>
    <article ref={reading} className="reading-sheet summit-width">
      <progress className="reading-progress" max="1" ref={progress} aria-label="Reading progress"/>
      <details className="contents"><summary>Contents · 15 rules</summary><ol>{rules.map(([title],i)=><li key={title}><a href={`#rule-${i+1}`}>{title}</a></li>)}</ol></details>
      {rules.map(([title,...paragraphs],i)=><section key={title} id={`rule-${i+1}`} className="ethics-rule" data-emphasis={[3,7,14,15].includes(i+1)}>
        <h2><small>{String(i+1).padStart(2,"0")}</small> {title}</h2>{paragraphs.map(p=><p key={p}>{p}</p>)}
      </section>)}
      <section><h2>Declaration of Acceptance</h2><p>By registering for and participating in the Youth Democratic Summit, every participant acknowledges that they have read, understood and agreed to abide by the Code of Conduct and all supplementary guidelines issued by the organising committee.</p><p>Participation in the summit constitutes acceptance of its parliamentary procedures, disciplinary framework and evaluation process.</p><p><em>Debate with dignity. Disagree with respect. Lead with responsibility.</em></p></section>
    </article></ReviewShell>;
}
