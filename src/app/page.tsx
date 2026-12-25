import Link from "next/link";
import CurrentYear from "./CurrentYear";

const features = [
  {
    number: "01",
    title: "Understand your documents",
    description:
      "Extract text from PDF documents, organize content into searchable passages, and retrieve relevant information.",
    icon: "◫",
  },
  {
    number: "02",
    title: "Ask in your language",
    description:
      "Ask questions in Gujarati, Hindi, or English—even when your source documents are written in English.",
    icon: "文",
  },
  {
    number: "03",
    title: "Answers backed by evidence",
    description:
      "Explore supporting document passages and page references. When evidence is missing, PramaanSearch says so.",
    icon: "✓",
  },
];

const workflow = [
  {
    number: "01",
    title: "Upload documents",
    description:
      "Upload your PDF documents and manage them in your personal workspace.",
  },
  {
    number: "02",
    title: "AI reads and retrieves",
    description:
      "Extract document text, create searchable chunks, and retrieve relevant evidence using AI-powered search.",
  },
  {
    number: "03",
    title: "Ask and discover",
    description:
      "Ask questions in English, Hindi, or Gujarati and receive answers with supporting evidence.",
  },
];

function ArrowIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" />
      <path d="m19 14 1.1 2.1L22 17l-1.9.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#080B16] text-white">
      {/* Background decoration */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -left-40 top-20 h-72 w-72 rounded-full bg-indigo-600/10 blur-[100px] sm:h-96 sm:w-96 sm:blur-[130px]" />
        <div className="absolute -right-40 top-80 h-72 w-72 rounded-full bg-violet-600/10 blur-[100px] sm:h-96 sm:w-96 sm:blur-[130px]" />
      </div>

      {/* Navigation */}
      <header className="relative z-20 border-b border-white/[0.07]">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5 lg:px-10"
        >
          <Link
            href="/"
            className="flex min-w-0 shrink items-center gap-2 sm:gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20 sm:h-10 sm:w-10">
              <SparkleIcon />
            </div>

            <div className="min-w-0">
              <span className="block whitespace-nowrap text-base font-bold tracking-tight sm:text-lg">
                Pramaan<span className="text-indigo-400">Search</span>
              </span>
              <span className="block whitespace-nowrap text-[8px] tracking-[0.16em] text-slate-500 sm:text-[10px] sm:tracking-[0.2em]">
                DOCUMENT INTELLIGENCE
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-5 text-sm text-slate-400 lg:flex xl:gap-7">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>

            <a href="#workflow" className="transition hover:text-white">
              How it works
            </a>

            <Link href="/search" className="transition hover:text-indigo-300">
              Evidence Search
            </Link>

            <a href="#about" className="transition hover:text-white">
              About
            </a>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/20 sm:gap-2 sm:px-4 sm:text-sm"
          >
            Get started <ArrowIcon />
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:gap-14 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:pb-32 lg:pt-28">
        <div className="min-w-0">
          <div className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/[0.08] px-3 py-2 text-[9px] font-medium leading-5 text-indigo-300 sm:mb-8 sm:px-4 sm:text-xs">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            MULTILINGUAL AI DOCUMENT INTELLIGENCE
          </div>

          <h1 className="max-w-2xl text-[clamp(2.25rem,8vw,4.25rem)] font-bold leading-[1.1] tracking-tight">
            Your documents.
            <br />
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-transparent">
              Understood.
            </span>
            <br />
            Your answers.
            <br />
            <span className="text-slate-300">Verified.</span>
          </h1>

          <p className="mt-6 max-w-xl text-sm leading-7 text-slate-400 sm:mt-7 sm:text-base sm:leading-8 lg:text-lg">
            Stop searching through pages. Start discovering answers.
            PramaanSearch transforms PDF documents into searchable, multilingual
            knowledge—with evidence you can verify.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:gap-4">
            <Link
              href="/dashboard"
              className="group inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-3.5 text-sm font-semibold shadow-xl shadow-indigo-600/20 transition hover:-translate-y-1 hover:shadow-indigo-500/30 sm:w-auto sm:px-6 sm:py-4"
            >
              Open PramaanSearch
              <ArrowIcon />
            </Link>

            <a
              href="#features"
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.08] sm:w-auto sm:px-6 sm:py-4"
            >
              Discover features
            </a>

            <Link
              href="/search"
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-5 py-3.5 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20 sm:w-auto sm:px-6 sm:py-4"
            >
              <SearchIcon />
              Explore Evidence Search
            </Link>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-white/[0.08] pt-6 text-xs text-slate-400 sm:mt-12 sm:gap-x-7 sm:pt-7">
            <span className="flex items-center gap-2">
              <CheckIcon /> Gujarati support
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon /> Hindi support
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon /> English support
            </span>
          </div>
        </div>

        {/* Product preview */}
        <div className="relative mx-auto w-full min-w-0 max-w-xl">
          <div className="absolute -inset-3 rounded-[28px] bg-gradient-to-br from-indigo-500/20 to-violet-600/10 blur-2xl sm:-inset-5 sm:rounded-[35px]" />

          <div className="relative min-w-0 rounded-2xl border border-white/10 bg-[#101525] p-3 shadow-2xl shadow-black/40 sm:p-6">
            <div className="flex min-w-0 items-center justify-between gap-2 border-b border-white/[0.08] pb-4 sm:pb-5">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                  <SparkleIcon />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold sm:text-sm">
                    AI Research Assistant
                  </p>
                  <p className="mt-1 truncate text-[10px] text-slate-500 sm:text-[11px]">
                    PramaanSearch workspace
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-[8px] text-emerald-300 sm:px-3 sm:text-[10px]">
                ● Demo preview
              </span>
            </div>

            <div className="py-5 sm:py-6">
              <div className="mb-5 flex min-w-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 sm:gap-3 sm:p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-300 sm:h-10 sm:w-10">
                  <FileIcon />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-200">
                    Example_Document.pdf
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Illustrative document preview
                  </p>
                </div>
                <span className="shrink-0 text-[10px] text-emerald-400">
                  PDF
                </span>
              </div>

              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-400">
                <SearchIcon />
                YOUR QUESTION
              </div>

              <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/[0.06] p-3 sm:p-4">
                <p className="text-xs leading-6 text-slate-200 sm:text-sm">
                  What information is available in my uploaded documents?
                </p>
                <div className="mt-3 flex justify-end sm:mt-4">
                  <span className="rounded-lg bg-indigo-500/20 px-3 py-1.5 text-[10px] text-indigo-200">
                    English
                  </span>
                </div>
              </div>

              <div className="my-4 flex items-center gap-2 text-xs font-medium text-indigo-300 sm:my-5">
                <SparkleIcon />
                AI-GENERATED ANSWER
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#151C2E] p-3 sm:p-5">
                <p className="text-xs leading-7 text-slate-300 sm:text-sm">
                  PramaanSearch retrieves relevant information from your
                  uploaded documents and presents answers with supporting
                  evidence.
                </p>

                <p className="mt-2 text-[11px] leading-6 text-slate-400 sm:text-xs">
                  Illustrative preview. Actual answers are generated from
                  uploaded document evidence.
                </p>

                <div className="mt-4 border-t border-white/[0.08] pt-4 sm:mt-5">
                  <p className="mb-3 text-[10px] font-semibold tracking-wider text-slate-500">
                    EVIDENCE PREVIEW
                  </p>

                  <div className="flex min-w-0 items-center gap-2 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.05] p-2.5 sm:gap-3 sm:p-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                      <FileIcon />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-200">
                        Uploaded PDF
                      </p>
                      <p className="mt-1 text-[9px] leading-4 text-emerald-300 sm:text-[10px]">
                        Supporting source and page reference
                      </p>
                    </div>
                    <CheckIcon />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4 text-[9px] text-slate-500 sm:text-[10px]">
              <span>Evidence-backed document intelligence</span>
              <span className="text-indigo-300">PramaanSearch AI</span>
            </div>
          </div>

          <div className="absolute -bottom-6 -left-3 hidden rounded-xl border border-white/10 bg-[#171D30] px-4 py-3 shadow-xl sm:block lg:-left-5">
            <p className="text-[10px] text-slate-500">SUPPORTED LANGUAGES</p>
            <p className="mt-1 text-sm font-semibold text-slate-200">
              ગુજરાતી · हिंदी · English
            </p>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="relative z-10 border-y border-white/[0.07] bg-white/[0.02]">
        <div className="mx-auto grid w-full max-w-7xl gap-5 px-4 py-7 text-center sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-10">
          <div className="rounded-xl px-3 py-2">
            <p className="text-sm font-semibold text-slate-200">
              Multilingual understanding
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ask questions in Indian languages
            </p>
          </div>
          <div className="rounded-xl px-3 py-2">
            <p className="text-sm font-semibold text-slate-200">
              Document-grounded answers
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Discover the evidence behind answers
            </p>
          </div>
          <div className="rounded-xl px-3 py-2 sm:col-span-2 lg:col-span-1">
            <p className="text-sm font-semibold text-slate-200">
              Transparent retrieval
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Find the right source and page
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-6 px-4 py-16 sm:px-6 sm:py-24 lg:px-10 lg:py-28"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-indigo-400">
            WHY PRAMAANSEARCH
          </p>
          <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
            Search beyond words.
            <span className="block text-slate-400">
              Discover real evidence.
            </span>
          </h2>
          <p className="mt-5 text-sm leading-7 text-slate-400 sm:text-base">
            A smarter way to read, understand, and retrieve knowledge from
            multiple documents.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-16 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.number}
              className="group min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 transition duration-300 hover:-translate-y-1 hover:border-indigo-400/30 hover:bg-indigo-500/[0.04] sm:p-7"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-xl text-indigo-300 sm:h-12 sm:w-12">
                  {feature.icon}
                </div>
                <span className="text-xs font-medium text-slate-600">
                  {feature.number}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-semibold text-slate-100 sm:mt-8">
                {feature.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-400 sm:mt-4">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section
        id="workflow"
        className="relative z-10 scroll-mt-6 border-y border-white/[0.07] bg-[#0D1221] px-4 py-16 sm:px-6 sm:py-24 lg:px-10 lg:py-28"
      >
        <div className="mx-auto w-full max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.25em] text-indigo-400">
              SIMPLE WORKFLOW
            </p>
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
              From documents to
              <span className="text-indigo-400"> discoveries.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-slate-400">
              Three simple steps to turn disconnected documents into searchable,
              useful knowledge.
            </p>
          </div>

          <div className="mt-10 grid gap-8 sm:mt-14 md:grid-cols-2 lg:grid-cols-3">
            {workflow.map((step, index) => (
              <div key={step.number} className="relative min-w-0">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-sm font-bold text-indigo-300">
                    {step.number}
                  </div>
                  {index !== 2 && (
                    <div className="hidden h-px flex-1 bg-gradient-to-r from-indigo-400/40 to-transparent lg:block" />
                  )}
                </div>
                <h3 className="text-lg font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-sm text-sm leading-7 text-slate-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 text-center sm:mt-12 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-4 text-sm font-semibold shadow-xl shadow-indigo-600/20 transition hover:-translate-y-1 sm:w-auto sm:px-6"
            >
              Upload and explore your documents
              <ArrowIcon />
            </Link>

            <Link
              href="/search"
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-5 py-4 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20 sm:w-auto sm:px-6"
            >
              <SearchIcon />
              Explore Evidence Search
            </Link>
          </div>
        </div>
      </section>

      {/* About / CTA */}
      <section
        id="about"
        className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-6 px-4 py-16 sm:px-6 sm:py-24 lg:px-10 lg:py-28"
      >
        <div className="relative overflow-hidden rounded-2xl border border-indigo-400/20 bg-gradient-to-br from-indigo-600/20 via-[#17162E] to-violet-600/10 px-5 py-12 text-center sm:rounded-3xl sm:px-14 sm:py-14">
          <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-72 -translate-x-1/2 rounded-full bg-indigo-500/20 blur-[90px] sm:w-96" />

          <div className="relative">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-300/20 bg-indigo-400/10 text-indigo-300">
              <SparkleIcon />
            </div>

            <h2 className="mx-auto mt-7 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Your knowledge deserves
              <span className="block text-indigo-300">better discovery.</span>
            </h2>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-400">
              Experience a new way to interact with documents. Read less,
              understand more, and trust the evidence.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:mt-9 sm:flex-row">
              <Link
                href="/dashboard"
                className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-6 py-4 text-sm font-semibold text-[#11152A] transition hover:-translate-y-1 hover:bg-indigo-50 sm:w-auto"
              >
                Open PramaanSearch <ArrowIcon />
              </Link>

              <Link
                href="/search"
                className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-indigo-300/30 bg-indigo-400/10 px-6 py-4 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-400/20 sm:w-auto"
              >
                <SearchIcon />
                Evidence Search
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.07]">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-5 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left lg:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <SparkleIcon />
            </div>
            <div>
              <p className="text-sm font-bold">
                Pramaan<span className="text-indigo-400">Search</span>
              </p>
              <p className="text-[10px] text-slate-500">
                Search Smarter. Discover Truth.
              </p>
            </div>
          </div>

          <p className="max-w-md text-xs leading-6 text-slate-500">
            Built for multilingual, evidence-based document intelligence.
          </p>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <Link href="/search" className="transition hover:text-indigo-300">
              Evidence Search
            </Link>
            <Link
              href="/dashboard"
              className="transition hover:text-indigo-300"
            >
              Dashboard
            </Link>
          </div>

          <p className="whitespace-nowrap text-xs text-slate-600">
            © <CurrentYear /> PramaanSearch
          </p>
        </div>
      </footer>
    </main>
  );
}
