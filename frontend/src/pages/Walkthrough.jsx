import { ArrowLeft, ExternalLink, PlayCircle } from "lucide-react";
import { Link } from "react-router-dom";
import walkthroughVideo from "../assets/TraceLens-Walkthrough.mp4";

export default function Walkthrough() {
  return (
    <main className="min-h-screen bg-[#09090f] text-slate-100 px-5 py-8 md:px-10">
      <div className="max-w-5xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition">
          <ArrowLeft size={16} /> Back to TraceLens
        </Link>

        <header className="mt-10 mb-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-1.5 text-xs font-medium text-violet-300">
            <PlayCircle size={14} /> PRODUCT WALKTHROUGH
          </div>
          <h1 className="mt-5 text-3xl md:text-5xl font-bold tracking-tight">See TraceLens in action.</h1>
          <p className="mt-3 max-w-2xl text-slate-400 leading-7">
            A quick tour of the log analysis and incident investigation workflow — from uploading application logs to reviewing detected incidents.
          </p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111c] shadow-2xl shadow-violet-950/20">
          <video
            className="block w-full aspect-video bg-black"
            controls
            playsInline
            preload="metadata"
            poster="/trace-lens-walkthrough-poster.png"
          >
            <source src={walkthroughVideo} type="video/mp4" />
            Your browser does not support HTML5 video.
            <a href={walkthroughVideo}>Open the walkthrough video</a>.
          </video>
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">TraceLens — Incident Investigation</h2>
              <p className="mt-1 text-sm text-slate-500">Product walkthrough · MP4</p>
            </div>
            <a href={walkthroughVideo} download="TraceLens-Walkthrough.mp4" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5">
              Download video <ExternalLink size={15} />
            </a>
          </div>
        </section>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/" className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold hover:bg-violet-500">Explore dashboard</Link>
          <a href="https://github.com/Iram4105/TraceLens" target="_blank" rel="noreferrer" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-white/5">View source code</a>
        </div>
        <p className="mt-12 text-center text-xs text-slate-600">TraceLens · AI-Assisted Incident Investigation Platform</p>
      </div>
    </main>
  );
}
