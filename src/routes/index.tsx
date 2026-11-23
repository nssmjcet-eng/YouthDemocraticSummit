import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import exterior from '@/assets/parliament-exterior.jpg';
import entranceFrame from '@/assets/parliament-entrance-frame.webp';
import leftDoor from '@/assets/door-left.webp';
import rightDoor from '@/assets/door-right.webp';
import chamber from '@/assets/parliament-chamber.jpg';
import vestibule from '@/assets/parliament-vestibule.jpg';
import { HomeRoute } from '@/components/review/HomeRoute';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'Youth Democratic Summit | NSS MJCET' },
      { name: 'description', content: 'Explore the Houses, parties and proceedings of the Youth Democratic Summit, a student parliamentary simulation by NSS MJCET.' },
    ],
  }),
  component: () => <HomeRoute entrance={<Journey />} />,
});

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const span = (value: number, start: number, end: number) => clamp((value - start) / (end - start));
const smooth = (value: number, start: number, end: number) => { const n = span(value,start,end); return n*n*(3-2*n); };
const mix = (a: number, b: number, t: number) => a + (b-a)*t;

function Journey() {
  const journey = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const section = journey.current;
      const layer = scene.current;
      if (!section || !layer) return;
      const progress = clamp(-section.getBoundingClientRect().top / (section.offsetHeight - window.innerHeight));
      const set = (key: string, value: string | number) => layer.style.setProperty(key, String(value));
      const approach = smooth(progress, .04, .37);
      const exteriorOut = smooth(progress, .27, .42);
      const doorwayApproach = smooth(progress, .35, .51);
      const opening = smooth(progress, .51, .74);
      const crossing = smooth(progress, .72, .89);
      const interiorArrival = smooth(progress, .78, .96);
      set('--exterior-scale', mix(1, 3.55, approach).toFixed(3));
      set('--exterior-opacity', (1-exteriorOut).toFixed(3));
      set('--entrance-opacity', smooth(progress,.27,.42) * (1-smooth(progress,.78,.94)));
      set('--entrance-scale', mix(1, 1.24, doorwayApproach) * mix(1, 4.25, crossing));
      set('--door-angle', `${Math.round(112 * opening)}deg`);
      set('--door-shade', (opening*.28).toFixed(3));
      set('--vestibule-scale', mix(1, 1.85, crossing).toFixed(3));
      set('--vestibule-opacity', (smooth(progress,.51,.64) * (1-interiorArrival)).toFixed(3));
      set('--chamber-scale', mix(1.1, 1, interiorArrival).toFixed(3));
      set('--chamber-opacity', interiorArrival.toFixed(3));
      set('--intro-opacity', (1-smooth(progress,.10,.27)).toFixed(3));
      set('--entrance-copy-opacity', (smooth(progress,.43,.50)*(1-smooth(progress,.55,.64))).toFixed(3));
      set('--arrival-opacity', smooth(progress,.89,.98).toFixed(3));
      set('--light-opacity', (opening * (1-crossing) * .1).toFixed(3));
      set('--journey-progress', `${(progress*100).toFixed(1)}%`);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onScroll);
    return () => { window.removeEventListener('scroll',onScroll); window.removeEventListener('resize',onScroll); cancelAnimationFrame(raf); };
  }, []);
  return <section className="journey" ref={journey} aria-label="Enter the Youth Democratic Summit">
    <div className="scene" ref={scene}>
      <div className="chamber-layer"><img src={chamber} alt="Illustrative parliamentary chamber with tiered seating and central dais" width={1920} height={1088} loading="lazy" /></div>
      <div className="vestibule-layer"><img src={vestibule} alt="" width={1280} height={1536} loading="lazy" /></div>
      <div className="entrance-layer" aria-hidden="true">
        <div className="doorway-depth"><img src={vestibule} alt="" width={1280} height={1536} loading="lazy" /></div>
        <div className="doors">
          <div className="door-half door-left"><img src={leftDoor} alt="" width={208} height={731} /></div>
          <div className="door-half door-right"><img src={rightDoor} alt="" width={209} height={731} /></div>
        </div>
        <img className="entrance-frame" src={entranceFrame} alt="" width={1920} height={1088} loading="lazy" />
        <div className="threshold-light" />
      </div>
      <div className="exterior-layer"><img src={exterior} alt="Parliament of India seen from a long ceremonial approach" width={1920} height={1088} fetchPriority="high" /></div>
      <div className="scene-shade" />
      <div className="intro-copy">
        <span className="eyebrow light-eyebrow">YDS · PRESENTED BY NSS MJCET</span>
        <h1>YOUTH DEMOCRATIC<br/><em>SUMMIT</em></h1>
        <p>Your Voice. Your Parliament. Your Future.</p>
        <span className="scroll-cue">SCROLL TO ENTER <ArrowDown size={17} strokeWidth={1.5}/></span>
      </div>
      <div className="entrance-copy" aria-hidden="true"><span className="eyebrow light-eyebrow">THE ENTRANCE</span><p>Every voice begins<br/>with a first step.</p><span className="scroll-cue">SCROLL TO ENTER <ArrowDown size={17} strokeWidth={1.5}/></span></div>
      <div className="arrival-copy"><span className="eyebrow light-eyebrow">WELCOME INSIDE</span><h2>Enter the parliament.<br/><em>Find your voice.</em></h2><a href="#chamber" className="arrival-link">DISCOVER THE SUMMIT <ArrowRight size={17}/></a></div>
      <div className="journey-counter" aria-hidden="true"><span>01</span><span className="counter-track"><i/></span><span>06</span></div>
      <span className="journey-side" aria-hidden="true">ENTER THE PARLIAMENT · FIND YOUR VOICE</span>
    </div>
  </section>;
}

