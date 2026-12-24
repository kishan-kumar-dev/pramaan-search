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
    <main className="min-h-screen overflow-hidden bg-[#080B16] text-white">
      {/* Background decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-indigo-600/10 blur-[130px]" />
        <div className="absolute -right-40 top-80 h-96 w-96 rounded-full bg-violet-600/10 blur-[130px]" />
      </div>

      {/* Navigation */}
      <header className="relative z-10 border-b border-white/[0.07]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              <SparkleIcon />
            </div>

            <div>
              <span className="block text-lg font-bold tracking-tight">
                Pramaan<span className="text-indigo-400">Search</span>
              </span>

              <span className="block text-[10px] tracking-[0.2em] text-slate-500">
                DOCUMENT INTELLIGENCE
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-9 text-sm text-slate-400 md:flex">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>

            <a href="#workflow" className="transition hover:text-white">
              How it works
            </a>

            <a href="#about" className="transition hover:text-white">
              About
            </a>
          </div>

          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-2.5 text-sm font-medium text-indigo-200 transition hover:bg-indigo-500/20"
          >
            Get started <ArrowIcon />
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-16 px-6 pb-24 pt-20 lg:grid-cols-2 lg:px-10 lg:pb-32 lg:pt-28">
        <div>
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/[0.08] px-4 py-2 text-xs font-medium text-indigo-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            MULTILINGUAL AI DOCUMENT INTELLIGENCE
          </div>

          <h1 className="max-w-2xl text-5xl font-bold leading-[1.12] tracking-tight sm:text-6xl lg:text-[68px]">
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

          <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
            Stop searching through pages. Start discovering answers.
            PramaanSearch transforms PDF documents into searchable, multilingual
            knowledge—with evidence you can verify.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/dashboard"
              className="group flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 py-4 text-sm font-semibold shadow-xl shadow-indigo-600/20 transition hover:-translate-y-1 hover:shadow-indigo-500/30"
            >
              Open PramaanSearch
              <ArrowIcon />
            </Link>

            <a
              href="#features"
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-6 py-4 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.08]"
            >
              Discover features
            </a>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-4 border-t border-white/[0.08] pt-7 text-xs text-slate-400">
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
        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -inset-5 rounded-[35px] bg-gradient-to-br from-indigo-500/20 to-violet-600/10 blur-2xl" />

          <div className="relative rounded-2xl border border-white/10 bg-[#101525] p-4 shadow-2xl shadow-black/40 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                  <SparkleIcon />
                </div>

                <div>
                  <p className="text-sm font-semibold">AI Research Assistant</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    PramaanSearch workspace
                  </p>
                </div>
              </div>

              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] text-emerald-300">
                ● Demo preview
              </span>
            </div>

            <div className="py-6">
              <div className="mb-5 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-300">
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

                <span className="text-[10px] text-emerald-400">PDF</span>
              </div>

              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-400">
                <SearchIcon />
                YOUR QUESTION
              </div>

              <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/[0.06] p-4">
                <p className="text-sm leading-6 text-slate-200">
                  What information is available in my uploaded documents?
                </p>

                <div className="mt-4 flex justify-end">
                  <span className="rounded-lg bg-indigo-500/20 px-3 py-1.5 text-[10px] text-indigo-200">
                    English
                  </span>
                </div>
              </div>

              <div className="my-5 flex items-center gap-2 text-xs font-medium text-indigo-300">
                <SparkleIcon />
                AI-GENERATED ANSWER
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#151C2E] p-5">
                <p className="text-sm leading-7 text-slate-300">
                  PramaanSearch retrieves relevant information from your
                  uploaded documents and presents answers with supporting
                  evidence.
                </p>

                <p className="mt-2 text-xs leading-6 text-slate-400">
                  Illustrative preview. Actual answers are generated from
                  uploaded document evidence.
                </p>

                <div className="mt-5 border-t border-white/[0.08] pt-4">
                  <p className="mb-3 text-[10px] font-semibold tracking-wider text-slate-500">
                    EVIDENCE PREVIEW
                  </p>

                  <div className="flex items-center gap-3 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.05] p-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                      <FileIcon />
                    </div>

                    <div className="flex-1">
                      <p className="text-xs font-medium text-slate-200">
                        Uploaded PDF
                      </p>
                      <p className="mt-1 text-[10px] text-emerald-300">
                        Supporting source and page reference
                      </p>
                    </div>

                    <CheckIcon />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.08] pt-4 text-[10px] text-slate-500">
              <span>Evidence-backed document intelligence</span>
              <span className="text-indigo-300">PramaanSearch AI</span>
            </div>
          </div>

          <div className="absolute -bottom-6 -left-5 hidden rounded-xl border border-white/10 bg-[#171D30] px-4 py-3 shadow-xl sm:block">
            <p className="text-[10px] text-slate-500">SUPPORTED LANGUAGES</p>
            <p className="mt-1 text-sm font-semibold text-slate-200">
              ગુજરાતી · हिंदी · English
            </p>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="relative z-10 border-y border-white/[0.07] bg-white/[0.02]">
        <div className="mx-auto grid max-w-7xl gap-6 px-6 py-7 text-center sm:grid-cols-3 lg:px-10">
          <div>
            <p className="text-sm font-semibold text-slate-200">
              Multilingual understanding
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ask questions in Indian languages
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-200">
              Document-grounded answers
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Discover the evidence behind answers
            </p>
          </div>

          <div>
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
        className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-28"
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

        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.number}
              className="group rounded-2xl border border-white/[0.08] bg-white/[0.025] p-7 transition duration-300 hover:-translate-y-1 hover:border-indigo-400/30 hover:bg-indigo-500/[0.04]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-xl text-indigo-300">
                  {feature.icon}
                </div>

                <span className="text-xs font-medium text-slate-600">
                  {feature.number}
                </span>
              </div>

              <h3 className="mt-8 text-lg font-semibold text-slate-100">
                {feature.title}
              </h3>

              <p className="mt-4 text-sm leading-7 text-slate-400">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section
        id="workflow"
        className="relative z-10 border-y border-white/[0.07] bg-[#0D1221] px-6 py-24 lg:px-10 lg:py-28"
      >
        <div className="mx-auto max-w-7xl">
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

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {workflow.map((step, index) => (
              <div key={step.number} className="relative">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-sm font-bold text-indigo-300">
                    {step.number}
                  </div>

                  {index !== 2 && (
                    <div className="hidden h-px flex-1 bg-gradient-to-r from-indigo-400/40 to-transparent md:block" />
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

          <div className="mt-12 text-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 py-4 text-sm font-semibold shadow-xl shadow-indigo-600/20 transition hover:-translate-y-1"
            >
              Upload and explore your documents
              <ArrowIcon />
            </Link>
          </div>
        </div>
      </section>

      {/* About / CTA */}
      <section
        id="about"
        className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-28"
      >
        <div className="relative overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-600/20 via-[#17162E] to-violet-600/10 px-7 py-14 text-center sm:px-14">
          <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-indigo-500/20 blur-[90px]" />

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

            <Link
              href="/dashboard"
              className="mt-9 inline-flex items-center gap-3 rounded-xl bg-white px-6 py-4 text-sm font-semibold text-[#11152A] transition hover:-translate-y-1 hover:bg-indigo-50"
            >
              Open PramaanSearch <ArrowIcon />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-6 py-8 text-center sm:flex-row sm:text-left lg:px-10">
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

          <p className="text-xs text-slate-500">
            Built for multilingual, evidence-based document intelligence.
          </p>

          <p className="text-xs text-slate-600">
            © <CurrentYear /> PramaanSearch
          </p>
        </div>
      </footer>
    </main>
  );
}
