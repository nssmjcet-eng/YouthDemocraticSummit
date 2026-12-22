import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import { preamble, rules } from "@/config/conduct";
import { BLOC_BRIEFINGS } from "@/config/bloc-briefings";
import { SponsorShowcase } from "./SponsorShowcase";
import { groupSponsors } from "@/config/sponsors";
import { partySnapshot } from "@/config/party-snapshot";
import {
  DAY_01_SESSIONS,
  DAY_02_MORNING_SESSIONS,
  DAY_02_AFTERNOON_SESSIONS,
  INAUGURATION_SESSIONS,
  DAY_03_SESSIONS,
  VALEDICTORY_SESSIONS,
  MANDATORY_PROGRAMME_DISCLAIMER,
  NDA_PORTFOLIOS,
  INDIA_PORTFOLIOS,
} from "@/config/programme-schedule";
import { BlocLogoStrip, normalizeBlocKey } from "./BlocCards";
import { usePublicRecords } from "./event-data";
import type { Party } from "./party-data";
import "./library.css";

const volumes = [
  ["I", "Code of Conduct", "Parliamentary Ethics & Democratic Responsibility", "/code-of-conduct"],
  ["II", "Parliamentary Handbook", "Programme, Procedures & Legislative Business", "/structure"],
  [
    "III",
    "The Political Landscape",
    "Four Blocs. Twenty-Five Parties. One Parliament.",
    "/parties",
  ],
] as const;
type Leaf = {
  title: string;
  paragraphs: readonly string[];
  extra?: ReactNode;
  time?: string;
  part?: number;
};
const handbook: Leaf[] = [
  {
    title: "Using the handbook",
    paragraphs: [
      "Follow the order of business for 28–30 January 2027. Use the contents to jump to a sitting or consult the procedural guidance.",
    ],
  },
  ...[
    DAY_01_SESSIONS,
    [...DAY_02_MORNING_SESSIONS, ...INAUGURATION_SESSIONS, ...DAY_02_AFTERNOON_SESSIONS],
    [...DAY_03_SESSIONS, ...VALEDICTORY_SESSIONS],
  ].flatMap((day, i) =>
    day.map((s) => ({
      title: `Day ${i + 1} · ${s.title}`,
      time: s.time,
      paragraphs: [...s.paragraphs, ...(s.quote ? [s.quote] : [])],
    })),
  ),
  {
    title: "Casting your vote",
    paragraphs: [
      "Sign in to the Participants Portal with your issued credentials. When the Chair opens an electronic division for your House, read the motion, select Aye, No or Abstain and confirm before the deadline. Each eligible member casts one vote. Check your voting history for your own record.",
      "Sansad Live carries proceedings and officially declared results once the organising committee opens public coverage.",
    ],
    extra: (
      <>
        <Link to="/sansad-live">Sansad Live ↗</Link>
      </>
    ),
  },
  { title: "Simulation notes", paragraphs: [MANDATORY_PROGRAMME_DISCLAIMER] },
];
const conduct: Leaf[] = [
  { title: "Preamble", paragraphs: [preamble] },
  ...rules.map(([title, ...paragraphs]) => ({ title, paragraphs })),
  {
    title: "Declaration of Acceptance",
    paragraphs: [
      "By registering for and participating in the Youth Democratic Summit, every participant acknowledges that they have read, understood and agreed to abide by the Code of Conduct and all supplementary guidelines issued by the organising committee.",
      "Participation in the summit constitutes acceptance of its parliamentary procedures, disciplinary framework and evaluation process.",
      "Debate with dignity. Disagree with respect. Lead with responsibility.",
    ],
  },
  {
    title: "Parliamentary reference",
    paragraphs: [MANDATORY_PROGRAMME_DISCLAIMER],
    extra: <a href="https://sansad.in/">Parliament of India ↗</a>,
  },
];

type PrintedPage = Leaf & { chapter: number; start: number };

function Matter({ leaf }: { leaf: Leaf }) {
  return (
    <>
      {(leaf.part ?? 1) === 1 && <h3>{leaf.title.replace(/^Day \d+ · /, "")}</h3>}
      {(leaf.part ?? 1) === 1 && leaf.time && <div className="session-time">{leaf.time}</div>}
      {leaf.paragraphs.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
      {leaf.extra && <div className="paper-extra">{leaf.extra}</div>}
    </>
  );
}

// Lay out the chapters at print width once. Reading line boxes from a Range
// doesn't change the DOM, so searching for a page break never forces a reflow.
function typeset(probe: HTMLElement, chapters: Leaf[]) {
  const body = probe.querySelector<HTMLElement>(".paper-content")!;
  const sources = body.querySelectorAll<HTMLElement>(".chapter-source");
  const pages: PrintedPage[] = [];
  const style = getComputedStyle(body.querySelector("p")!);
  const lineHeight = parseFloat(style.lineHeight);
  const gap = parseFloat(style.marginTop);
  const height = body.clientHeight - 2;
  const range = document.createRange();

  chapters.forEach((leaf, chapter) => {
    const source = sources[chapter]!;
    const blocks = source.querySelectorAll("p");
    let used = blocks[0]?.offsetTop ?? 0;
    let part = 1;
    let start = 0;
    let paragraphs: string[] = [];
    function print(extra?: ReactNode) {
      pages.push({ ...leaf, chapter, start, part, paragraphs, extra });
      start += paragraphs.reduce((count, line) => count + line.split(/\s+/).length, 0);
      part++;
      used = 0;
      paragraphs = [];
    }

    for (const block of blocks) {
      const node = block.firstChild;
      if (!node) continue;
      const text = block.textContent;
      const words = Array.from(text.matchAll(/\S+/g));
      let from = 0;
      while (from < words.length) {
        // The measured heading already includes the first paragraph's top margin.
        // A continuation starts on fresh paper and needs that margin again.
        const top = used + (paragraphs.length || part > 1 ? gap : 0);
        const available = Math.floor((height - top) / lineHeight);
        if (available < 1 && used) {
          print();
          continue;
        }
        range.setStart(node, words[from]!.index!);
        range.setEnd(node, text.length);
        const lines = range.getClientRects().length;
        if (lines <= available) {
          paragraphs.push(text.slice(range.startOffset).trim());
          used = top + lines * lineHeight;
          break;
        }
        // Find the last complete word that fits on this side.
        // Balance a short final fragment across both pages. Leave the heading
        // with at least two lines when there is room on the current page.
        const limit = available >= 4 && lines <= available + 2 ? Math.ceil(lines / 2) : available;
        let low = from,
          high = words.length;
        while (low + 1 < high) {
          const mid = Math.floor((low + high) / 2);
          const word = words[mid - 1]!;
          range.setEnd(node, word.index! + word[0].length);
          if (range.getClientRects().length <= limit) low = mid;
          else high = mid;
        }
        if (low === from && !used) low++;
        if (low > from) paragraphs.push(text.slice(range.startOffset, words[low]?.index).trim());
        print();
        from = low;
      }
    }
    const extra = source.querySelector<HTMLElement>(".paper-extra");
    if (extra && used + gap + extra.offsetHeight > height) print();
    print(leaf.extra);
  });
  const index = probe.querySelector<HTMLElement>(".index-proof")!;
  const available = index.clientHeight - parseFloat(getComputedStyle(index).paddingBottom);
  const entries = Array.from(index.querySelectorAll("li"));
  const links = entries.filter((li) => li.offsetTop + li.offsetHeight <= available).length;
  return { pages, links };
}

function Paper({ leaf, number }: { leaf: Leaf; number: number }) {
  return (
    <>
      <div className="paper-running">
        <span>
          {leaf.title.startsWith("Day ") ? leaf.title.split(" · ")[0] : "Parliamentary Library"}
        </span>
        <span>{String(number).padStart(2, "0")}</span>
      </div>
      <div className="paper-content">
        <Matter leaf={leaf} />
      </div>
    </>
  );
}
function Cover({ index }: { index: number }) {
  const [numeral, title, subtitle] = volumes[index]!;
  return (
    <span className={`archive-cover cloth-${index}`}>
      <span className="cover-frame">
        <small>Volume {numeral}</small>
        <span className="cover-plate" aria-hidden="true" />
        <img src="/yds-logo.png" alt="" width="455" height="466" />
        <strong>{title}</strong>
        <i>{subtitle}</i>
      </span>
    </span>
  );
}
export function ParliamentaryLibrary() {
  const { data } = usePublicRecords();
  const [selected, setSelected] = useState<number | null>(null);
  const [requestedPage, setPage] = useState(0);
  const [closing, setClosing] = useState(false);
  const [oldPage, setOldPage] = useState<number | null>(null);
  const [folder, setFolder] = useState(false);
  const [documentIndex, setDocumentIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const shelf = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const proof = useRef<HTMLDivElement>(null);
  const position = useRef({ chapter: 0, start: 0 });
  const [prepared, setPrepared] = useState<number | null>(null);
  const [edition, setEdition] = useState<{ pages: PrintedPage[]; links: number }>({
    pages: [],
    links: 0,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const el = shelf.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          el.dataset["arrived"] = "true";
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer.current);
    };
  }, []);
  const origin = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const reader = dialog.current;
    if (selected === null || !reader) return;
    reader.querySelector<HTMLButtonElement>("header button")?.focus({ preventScroll: true });
    const boundsBefore = reader.getBoundingClientRect();
    const header = document.querySelector(".summit-header")?.getBoundingClientRect().height ?? 0;
    if (boundsBefore.top < header || boundsBefore.bottom > window.innerHeight) {
      reader.scrollIntoView({ block: "start", behavior: "instant" });
    }
    const board = reader.querySelector<HTMLElement>(".reader-hinge")!;
    const spread = reader.querySelector<HTMLElement>(".reader-spread")!;
    const paper = reader.querySelector<HTMLElement>(".right-page")!.getBoundingClientRect();
    const source = origin.current;
    if (!source || !source.width || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Map the destination's spine to the clicked cover. The same spread moves and unfolds.
    const bounds = spread.getBoundingClientRect();
    const spine = paper.left - bounds.left;
    const duration = 1050;
    const timing: KeyframeAnimationOptions = {
      duration,
      easing: "cubic-bezier(.38,.05,.22,1)",
      fill: "both",
    };
    reader.dataset["opening"] = "true";
    spread.style.transformOrigin = spine + "px 0";
    const motion = [
      spread.animate(
        [
          {
            transform: `translate(${source.left - paper.left}px,${source.top - paper.top}px) scale(${source.width / paper.width},${source.height / paper.height})`,
          },
          { transform: "none", offset: 0.77 },
          { transform: "none" },
        ],
        timing,
      ),
      board.animate(
        [
          { transform: "rotateY(0deg)", opacity: 1 },
          { transform: "rotateY(-12deg)", offset: 0.24 },
          { transform: "rotateY(-108deg)", offset: 0.68 },
          { transform: "rotateY(-174deg)", opacity: 1, offset: 0.94 },
          { transform: "rotateY(-180deg)", opacity: 0 },
        ],
        timing,
      ),
    ];
    const left = reader.querySelector<HTMLElement>(".left-page")!;
    motion.push(
      left.animate(
        [
          { opacity: 0 },
          { opacity: 0, offset: 0.64 },
          { opacity: 1, offset: 0.94 },
          { opacity: 1 },
        ],
        timing,
      ),
    );
    let active = true;
    void Promise.all(motion.map((animation) => animation.finished))
      .then(() => {
        if (active) {
          delete reader.dataset["opening"];
          motion.forEach((animation) => animation.cancel());
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      delete reader.dataset["opening"];
      motion.forEach((animation) => animation.cancel());
    };
  }, [selected]);

  function openVolume(index: number, button: HTMLButtonElement) {
    if (closing) return;
    if (selected === index) return;
    const cover = shelf.current?.querySelectorAll(".shelf-volume")[index];
    const bounds = cover?.getBoundingClientRect();
    origin.current = bounds?.width
      ? bounds
      : (dialog.current?.querySelector(".right-page")?.getBoundingClientRect() ?? null);
    trigger.current = button;
    // Reflow keeps the reading position only within the current volume.
    position.current = { chapter: 0, start: 0 };
    setOldPage(null);
    setPage(0);
    setPrepared(null);
    setEdition({ pages: [], links: 0 });
    setSelected(index);
  }
  const parties: Party[] = data?.parties?.length ? data.parties : partySnapshot;
  const politics = useMemo<Leaf[]>(
    () => [
      {
        title: "The two Houses",
        paragraphs: [
          "Each delegation sends three members to the Lok Sabha and two to the Rajya Sabha. Four parliamentary blocs examine the Artificial Intelligence Regulation, National Security and Digital Sovereignty Bill, 2026.",
        ],
      },
      ...BLOC_BRIEFINGS.map((bloc) => ({
        title: bloc.fullName,
        paragraphs: [
          bloc.parliamentaryRole,
          bloc.briefingParagraph,
          bloc.prosAndConsSummary,
          bloc.simulationNote,
        ],
        extra: (
          <>
            <BlocLogoStrip
              parties={parties.filter((p) => normalizeBlocKey(p.classification) === bloc.key)}
            />
            <Link to="/parties/bloc/$blocKey" params={{ blocKey: bloc.key.toLowerCase() }}>
              Complete briefing and sources ↗
            </Link>
          </>
        ),
      })),
      ...[...NDA_PORTFOLIOS, ...INDIA_PORTFOLIOS].map((role) => ({
        title: role.title,
        paragraphs: role.paragraphs,
      })),
      {
        title: "Federal and independent coordination",
        paragraphs: [
          "Each House's Federal Bloc selects a leader, deputy and coordinator. Its members may question ministers and propose amendments on matters affecting the States. Independent members select a coordinator for communication and exercise individual voting decisions.",
        ],
      },
    ],
    [parties],
  );
  const chapters = selected === 1 ? handbook : selected === 2 ? politics : conduct;
  const { pages, links } = edition;
  // Start the cover on the compositor before mounting any chapter text.
  // Low-priority rendering lets a swipe or a navigation interrupt preparation.
  useEffect(() => {
    if (selected === null || closing) return;
    const frame = requestAnimationFrame(() => {
      startTransition(() => setPrepared(selected));
    });
    return () => cancelAnimationFrame(frame);
  }, [selected, closing]);

  const proofChapters = useMemo(
    () =>
      prepared === null
        ? null
        : chapters.map((leaf, i) => (
            <div key={i} className="chapter-source">
              <Matter leaf={leaf} />
            </div>
          )),
    [chapters, prepared],
  );
  const options = useMemo(
    () =>
      pages.map((leaf, i) => (
        <option key={i} value={i}>
          {leaf.title}
          {(leaf.part ?? 1) > 1 ? ` · continued ${leaf.part}` : ""}
        </option>
      )),
    [pages],
  );

  useEffect(() => {
    const probe = proof.current;
    if (!probe || selected === null || prepared !== selected || closing) return;
    let previousSize = "";
    let pending = 0;
    function reflow() {
      pending = 0;
      if (!probe?.isConnected || !probe.clientHeight) return;
      const size = probe.clientWidth + "/" + probe.clientHeight;
      if (size === previousSize) return;
      previousSize = size;
      const next = typeset(probe, chapters);
      const mark = position.current;
      let pageIndex = 0;
      next.pages.forEach((side, i) => {
        if (side.chapter === mark.chapter && side.start <= mark.start) pageIndex = i;
      });
      startTransition(() => {
        setOldPage(null);
        setEdition(next);
        setPage(pageIndex);
      });
    }
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(reflow);
    };
    const fontsChanged = () => {
      previousSize = "";
      schedule();
    };
    // The first observation arrives after layout. Coalesce resize and font events.
    const resize = new ResizeObserver(schedule);
    resize.observe(probe);
    document.fonts.addEventListener("loadingdone", fontsChanged);
    return () => {
      cancelAnimationFrame(pending);
      resize.disconnect();
      document.fonts.removeEventListener("loadingdone", fontsChanged);
    };
  }, [selected, prepared, closing, chapters]);
  useEffect(() => {
    if (oldPage === null) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => setOldPage(null);
    preference.addEventListener("change", finish);
    return () => preference.removeEventListener("change", finish);
  }, [oldPage]);
  // Spread zero contains the index and page 1. Later spreads are 2–3, 4–5, etc.
  const page = Math.ceil(requestedPage / 2) * 2;
  const lastPage = pages.length - 1;
  const turningForward = oldPage !== null && page > oldPage;
  const leftPage = turningForward ? oldPage : page;
  const rightPage = oldPage !== null && !turningForward ? oldPage : page;

  function turn(next: number) {
    const reader = dialog.current;
    if (!reader || closing || oldPage !== null || next < 0 || next > lastPage) return;
    const target = Math.ceil(next / 2) * 2;
    if (target !== page && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Finish the cover before turning, even on a rapid first tap.
      reader
        .querySelectorAll(".reader-spread, .reader-hinge, .left-page")
        .forEach((element) => element.getAnimations().forEach((animation) => animation.finish()));
      setOldPage(page);
    }
    position.current = pages[next]!;
    setPage(next);
  }

  function close() {
    if (closing) return;
    dialog.current
      ?.querySelector(".reader-hinge")
      ?.getAnimations()
      .forEach((animation) => animation.cancel());
    setClosing(true);
    const spread = dialog.current?.querySelector(".reader-spread");
    const target = origin.current;
    if (spread && target?.width && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const source = spread.getBoundingClientRect();
      const dx = target.left + target.width / 2 - source.left - source.width / 2;
      const dy = target.top + target.height / 2 - source.top - source.height / 2;
      spread.animate(
        [
          { transform: "none", opacity: 1 },
          {
            transform: `translate(${dx}px,${dy}px) scale(${target.height / source.height})`,
            opacity: 0,
          },
        ],
        { duration: 470, easing: "ease-in", fill: "forwards" },
      );
    }
    timer.current = setTimeout(
      () => {
        dialog.current?.close();
        setPrepared(null);
        setSelected(null);
        setClosing(false);
        requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 470,
    );
  }
  const docs = [
    {
      name: "MJCET",
      category: "Host institution",
      logo: "/mjcet-crest.png",
      url: "https://mjcollege.ac.in/",
    },
    {
      name: "NSS MJCET",
      category: "Organising unit",
      logo: "/nss-mjcet-official.png",
      url: "https://www.nssmjcet.in/",
    },
    ...groupSponsors(data?.sponsors ?? [])
      .flatMap((group) => group.members)
      .map((s) => ({
        name: s.name,
        category: s.category,
        logo: s.logoId ? `/api/images/${s.logoId}` : null,
        url: s.websiteUrl ?? undefined,
      })),
  ];
  const forward = () => turn(Math.min(lastPage, page + 2));
  const back = () => turn(Math.max(0, page - 2));
  const paper = (index: number) => {
    if (!pages.length) return null;
    const leaf = pages[index];
    return leaf ? <Paper leaf={leaf} number={index + 1} /> : <h3>End of volume</h3>;
  };
  const indexPage = (measuring: boolean) => {
    if (selected === null) return null;
    const entries = measuring
      ? chapters.slice(0, 5).map((entry, n) => ({ entry, n }))
      : pages
          .map((entry, n) => ({ entry, n }))
          .filter(({ entry }) => entry.part === 1)
          .slice(0, links);
    return (
      <>
        <div className="paper-running">Volume {volumes[selected]![0]}</div>
        <h3>{volumes[selected]![1]}</h3>
        <p>{volumes[selected]![2]}</p>
        {entries.length > 0 && (
          <>
            <div className="index-caption">Opening chapters</div>
            <ol className="spread-index">
              {entries.map(({ entry, n }) => (
                <li key={n}>
                  <button aria-current={n === page ? "page" : undefined} onClick={() => turn(n)}>
                    <small>{String(n + 1).padStart(2, "0")}</small>
                    <span>{entry.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </>
    );
  };
  const lastFile = Math.floor((docs.length - 1) / 2) * 2;
  const fileIndex = Math.min(documentIndex, lastFile);
  const visibleDocs = docs.slice(fileIndex, fileIndex + 2);
  return (
    <section ref={shelf} className="archive-library" id="parliamentary-library">
      <div className="summit-width">
        <p className="folio-label">The Parliamentary Library</p>
        <h2>
          Three Volumes. <em>One Parliament.</em>
        </h2>
        <p className="archive-intro">
          Discover the principles, procedures and political perspectives that shape the
          parliamentary experience of the Youth Democratic Summit.
        </p>
        <nav className="mobile-volumes" aria-label="Library volumes">
          {volumes.map(([number, title], index) => (
            <button
              key={number}
              aria-current={selected === index ? "page" : undefined}
              onClick={(e) => openVolume(index, e.currentTarget)}
            >
              <span>{number}</span> {["Conduct", "Handbook", "Politics"][index]}
              <span className="sr-only"> — {title}</span>
            </button>
          ))}
        </nav>
        <div className="archive-shelf" hidden={selected !== null}>
          {volumes.map(([number, title], i) => (
            <button
              type="button"
              key={number}
              aria-label={`Open Volume ${number} — ${title}`}
              className="shelf-volume"
              onClick={(e) => openVolume(i, e.currentTarget)}
            >
              <span className="shelf-title-page" aria-hidden="true">
                <small>Volume {number}</small>
                <strong>{title}</strong>
                <i>Youth Democratic Summit</i>
              </span>
              <span className="shelf-board">
                <Cover index={i} />
                <span className="board-verso" />
              </span>
              <span className="open-hint">Open volume ↗</span>
            </button>
          ))}
        </div>
        {selected !== null && (
          <dialog
            ref={dialog}
            className="archive-reader"
            open
            data-inline="true"
            key={selected}
            data-closing={closing}
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
            onKeyDown={(e) => {
              if (e.target instanceof HTMLSelectElement) return;
              if (e.key === "Escape") close();
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                if (e.repeat) return;
                if (e.key === "ArrowRight") forward();
                else back();
              }
            }}
            aria-label={volumes[selected]![1]}
          >
            <header>
              <span>
                Volume {volumes[selected]![0]} · {volumes[selected]![1]}
              </span>
              <button onClick={close}>Close book ✕</button>
            </header>
            <div
              className="reader-spread"
              onTouchStart={(e) => {
                const point = e.touches[0];
                touch.current =
                  e.touches.length === 1 && point ? { x: point.clientX, y: point.clientY } : null;
              }}
              onTouchCancel={() => {
                touch.current = null;
              }}
              onTouchEnd={(e) => {
                const start = touch.current;
                touch.current = null;
                const end = e.changedTouches[0];
                if (!start || !end) return;
                const dx = end.clientX - start.x;
                if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(end.clientY - start.y) * 1.3) {
                  if (dx < 0) forward();
                  else back();
                }
              }}
            >
              {prepared === selected && (
                <div className="print-proof" ref={proof} inert aria-hidden="true">
                  <div className="print-side">
                    <div className="paper-running">Parliamentary Library</div>
                    <div className="paper-content">{proofChapters}</div>
                  </div>
                  <div className="index-proof">{indexPage(true)}</div>
                </div>
              )}
              <aside className="bound-page left-page" key={"left" + leftPage}>
                {leftPage > 0 ? paper(leftPage - 1) : indexPage(false)}
              </aside>
              <article key={rightPage} className="bound-page right-page">
                {paper(rightPage)}
                {rightPage < lastPage && (
                  <button type="button" className="leaf-corner" onClick={forward}>
                    Turn page →
                  </button>
                )}
              </article>
              {oldPage !== null && (
                <div
                  key={oldPage + "-" + page}
                  aria-hidden="true"
                  inert
                  className={"turning-sheet " + (turningForward ? "forwards" : "backwards")}
                  onAnimationEnd={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      event.animationName.startsWith("paper-turn-")
                    ) {
                      setOldPage(null);
                    }
                  }}
                >
                  <div className="sheet-front">{paper(turningForward ? oldPage : oldPage - 1)}</div>
                  <div className="sheet-back">{paper(turningForward ? page - 1 : page)}</div>
                </div>
              )}
              <div className="reader-hinge" aria-hidden="true">
                <Cover index={selected} />
                <span className="cover-lining" />
              </div>
            </div>
            <footer>
              <select
                disabled={!pages.length}
                value={requestedPage}
                aria-label="Go to chapter"
                onChange={(e) => turn(Number(e.target.value))}
              >
                {options}
              </select>
              <div>
                <button disabled={!page} onClick={back} aria-label="Previous page">
                  ←
                </button>
                <span aria-live="polite" hidden={!pages.length}>
                  {page > 0 ? (page < pages.length ? page + "–" + (page + 1) : page) : page + 1} /{" "}
                  {pages.length}
                </span>
                <button disabled={page >= lastPage} onClick={forward} aria-label="Next page">
                  →
                </button>
              </div>
              <Link to={volumes[selected]![3]} onClick={() => dialog.current?.close()}>
                Full guide ↗
              </Link>
            </footer>
          </dialog>
        )}
        <section className="archive-partners" id="sponsors-dossier">
          <div>
            <p className="folio-label">Sponsors dossier</p>
            <h3>
              Partners of <em>the House.</em>
            </h3>
          </div>
          <div className="dossier-assembly" data-open={folder}>
            <div className="folder-body">
              <span className="folder-tab">Partnerships</span>
              <div className="file-drawer">
                <div className="file-window">
                  <div id="partner-documents" className="partner-files" inert={!folder}>
                    {visibleDocs.map((d) => (
                      <article className="partner-sheet" key={d.name}>
                        <small>{d.category}</small>
                        {d.logo && (
                          <span className="document-plate">
                            <img src={d.logo} alt="" />
                          </span>
                        )}
                        <strong>{d.name}</strong>
                        {d.url && (
                          <a href={d.url}>
                            Official website<span aria-hidden="true">↗</span>
                          </a>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              </div>
              <button
                className="dossier-toggle"
                aria-expanded={folder}
                aria-label={folder ? "Close sponsors dossier" : "Open sponsors dossier"}
                aria-controls="partner-documents"
                onClick={() => setFolder(!folder)}
              >
                <span className="folder-front">
                  <span className="file-label">
                    <img src="/yds-logo.png" alt="" />
                    <span>
                      <small>Youth Democratic Summit</small>
                      <strong>Official partners</strong>
                    </span>
                  </span>
                  <span className="file-stamp">NSS MJCET · Hyderabad</span>
                </span>
              </button>
            </div>
            <button
              className="folder-control"
              aria-controls="partner-documents"
              aria-expanded={folder}
              onClick={() => setFolder(!folder)}
            >
              {folder ? "Close dossier" : "Open dossier"} {folder ? "−" : "+"}
            </button>
            {folder && docs.length > 2 && (
              <nav aria-label="Partner documents">
                <button disabled={!fileIndex} onClick={() => setDocumentIndex(fileIndex - 2)}>
                  Previous files
                </button>{" "}
                ·{" "}
                <button
                  disabled={fileIndex >= lastFile}
                  onClick={() => setDocumentIndex(fileIndex + 2)}
                >
                  Next files
                </button>
              </nav>
            )}
          </div>
          <h3 className="sponsor-title">Our Sponsors</h3>
          <SponsorShowcase />
          <Link className="sponsors-page-link" to="/sponsors">
            Visit the sponsors page ↗
          </Link>
        </section>
      </div>
    </section>
  );
}
