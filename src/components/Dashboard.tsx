"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardData } from "../lib/data";
import { Book, Projection, ProjectionSettings } from "../lib/types";
import { generateHorizons } from "../lib/engine/simulation";
import { getAllRates } from "../lib/engine/rates";
import { getCycleDay, getTodayDate } from "../lib/engine/cycle";

const MODES: ("Current Pattern" | "Full Schedule")[] = ["Current Pattern", "Full Schedule"];
const WEEKENDS = ["Quest and History", "Balanced", "Core Śāstra"];
const BIOS = ["default CC/Quest", "next biography", "Foundation/CC split"];

const laneColor: Record<string, string> = {
  Foundation: "bg-amber-100 text-amber-900",
  "Caitanya-caritāmṛta": "bg-sky-100 text-sky-900",
  "NOD and Companions": "bg-emerald-100 text-emerald-900",
  "Kṛṣṇa/Garga": "bg-indigo-100 text-indigo-900",
  Biography: "bg-rose-100 text-rose-900",
  "Quest/History": "bg-violet-100 text-violet-900",
};

function ProgressBar({ current, total, label, color = "bg-saffron" }: { current: number; total: number; label?: string; color?: string }) {
  const pct = Math.min(100, Math.max(0, (current / (total || 1)) * 100));
  return (
    <div className="my-2">
      <div className="flex justify-between text-sm mb-1">
        <span className="font-medium">{label}</span>
        <span>{Math.round(pct)}% ({Math.round(current)} of {total})</span>
      </div>
      <div className="w-full h-3 bg-stone-200 rounded">
        <div className={`h-3 rounded ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Dashboard({
  initialData,
  initialMode,
  initialWeekend,
  initialBio,
}: {
  initialData: DashboardData;
  initialMode: "Current Pattern" | "Full Schedule";
  initialWeekend: string;
  initialBio: string;
}) {
  const [mode, setMode] = useState<"Current Pattern" | "Full Schedule">(initialMode);
  const [weekend, setWeekend] = useState<string>(initialWeekend);
  const [bio, setBio] = useState<string>(initialBio);
  const [startDate, setStartDate] = useState<string>(getTodayDate(initialData.settings.timeZone));
  const [projections, setProjections] = useState<{ oneMonth: Projection; sixMonths: Projection; oneYear: Projection }>(() =>
    generateHorizons(initialData.books, initialData.snapshots, initialData.settings, initialMode, initialData.sessions)
  );

  const currentCycle = useMemo(() => {
    return getCycleDay(
      initialData.settings.anchorDate,
      new Date(),
      initialData.settings.timeZone,
      initialData.settings.onDays,
      initialData.settings.restDays,
    );
  }, [initialData.settings]);

  const confidence = useMemo(() => {
    const rates = getAllRates(initialData.books, initialData.snapshots, initialData.settings, mode, initialData.sessions);
    const low = Object.values(rates).filter((r) => r.confidence === "low").length;
    const high = Object.values(rates).filter((r) => r.confidence === "high").length;
    if (low) return "Low confidence: some rates still on fallback";
    if (high === 0) return "Medium confidence";
    return "High confidence";
  }, [initialData, mode]);

  useEffect(() => {
    const settings: ProjectionSettings = {
      ...initialData.settings,
      weekendStrategy: weekend as any,
      biographyReplacementStrategy: bio as any,
    };
    setProjections(generateHorizons(initialData.books, initialData.snapshots, settings, mode, initialData.sessions));
  }, [mode, weekend, bio, initialData]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 controls">
      <header className="mb-8 border-b border-stone-300 pb-4">
        <h1 className="text-3xl font-serif font-bold text-navy mb-2">Śāstra Study Projections</h1>
        <div className="flex flex-wrap gap-3 text-sm text-stone-700">
          <span>As of {new Date(initialData.asOf).toLocaleString()}</span>
          <span className="px-2 py-0.5 rounded bg-stone-200">{currentCycle.isOn ? `ON day ${currentCycle.cycleDay}` : `REST day ${currentCycle.cycleDay}`}</span>
          <span>Mode: <strong>{mode}</strong></span>
          <span>Weekend: <strong>{weekend}</strong></span>
          <span>{confidence}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 no-print">
        <label className="flex flex-col text-sm">
          Projection mode
          <select value={mode} onChange={(e) => setMode(e.target.value as any)} className="mt-1 p-2 border rounded bg-white">
            {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          Weekend strategy
          <select value={weekend} onChange={(e) => setWeekend(e.target.value)} className="mt-1 p-2 border rounded bg-white">
            {WEEKENDS.map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          Biography replacement
          <select value={bio} onChange={(e) => setBio(e.target.value)} className="mt-1 p-2 border rounded bg-white">
            {BIOS.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button onClick={handlePrint} className="px-4 py-2 bg-saffron text-white rounded hover:bg-amber-600">Print</button>
          <a href="/" className="px-4 py-2 bg-navy text-white rounded hover:bg-slate-800 no-print">Refresh</a>
        </div>
      </div>

      {initialData.dataHealth.length > 0 && (
        <section className="mb-8 no-print bg-amber-50 border border-amber-200 p-4 rounded">
          <h2 className="font-semibold text-amber-900">Data Health</h2>
          <ul className="list-disc pl-5 text-sm mt-2">
            {initialData.dataHealth.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </section>
      )}

      <section className="mb-8 no-print">
        <h2 className="text-xl font-semibold mb-4">Horizons</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <ProjectionCard title="1 Month" projection={projections.oneMonth} />
          <ProjectionCard title="6 Months" projection={projections.sixMonths} />
          <ProjectionCard title="1 Year" projection={projections.oneYear} />
        </div>
      </section>

      <section className="mb-8 no-print">
        <h2 className="text-xl font-semibold mb-4">Pace and History</h2>
        <PacePanel books={initialData.books} snapshots={initialData.snapshots} sessions={initialData.sessions} settings={initialData.settings} mode={mode} />
      </section>

      <section className="print-only print-view">
        <PrintView projections={projections} settings={initialData.settings} cycle={currentCycle} />
      </section>
    </div>
  );
}

function ProjectionCard({ title, projection }: { title: string; projection: Projection }) {
  return (
    <div className="bg-white p-5 rounded-lg shadow border border-stone-200">
      <h3 className="text-lg font-bold text-navy mb-1">{title}</h3>
      <p className="text-sm text-stone-600 mb-4">{projection.horizonDate}</p>
      <div className="text-sm mb-4 space-y-1">
        <p><span className="font-medium">ON days:</span> {projection.onDays} · <span className="font-medium">REST days:</span> {projection.restDays}</p>
        <p><span className="font-medium">Expected pages gained:</span> {projection.expected}</p>
        <p><span className="font-medium">Range:</span> {projection.low} – {projection.high}</p>
        <p><span className="font-medium">CC:</span> {projection.ccCumulativePercentage.toFixed(1)}%</p>
        <p><span className="font-medium">SB:</span> {projection.sbCantoPosition}</p>
        <p><span className="font-medium">NOD companions completed:</span> {projection.nodCompanionsCompleted}</p>
        <p><span className="font-medium">Biography:</span> {projection.biographyStatus}</p>
        <p><span className="font-medium">Kṛṣṇa/Garga:</span> {projection.krishnaGargaStatus}</p>
        <p><span className="font-medium">Quest/History pages:</span> {projection.questHistoryPages}</p>
        <p><span className="font-medium">BG review:</span> {projection.bgReviewStatus}</p>
      </div>

      <div className="mb-4">
        <h4 className="text-sm font-semibold mb-2">Completed</h4>
        {projection.completed.length === 0 ? <p className="text-sm text-stone-500">None yet</p> : (
          <div className="flex flex-wrap gap-2">
            {projection.completed.map((p) => (
              <div key={p.book.id} className={`text-xs px-2 py-1 rounded ${laneColor[p.book.lane]}`}>
                {p.book.title} · {p.completedDate}
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h4 className="text-sm font-semibold mb-2">In Progress</h4>
        {projection.inProgress.map((p) => (
          <ProgressBar
            key={p.book.id}
            current={p.projectedPage}
            total={p.book.totalPages}
            label={p.book.title}
            color={p.book.lane === "Foundation" ? "bg-amber-500" : p.book.lane === "Caitanya-caritāmṛta" ? "bg-sky-500" : p.book.lane === "NOD and Companions" ? "bg-emerald-500" : p.book.lane === "Kṛṣṇa/Garga" ? "bg-indigo-500" : p.book.lane === "Biography" ? "bg-rose-500" : "bg-violet-500"}
          />
        ))}
      </div>

      {projection.milestones.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold mb-1">Milestones</h4>
          <ul className="text-xs list-disc pl-4 text-stone-700 space-y-0.5">
            {projection.milestones.slice(0, 8).map((m, i) => <li key={i}>{m}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

function PacePanel({ books, snapshots, sessions, settings, mode }: { books: Book[]; snapshots: any[]; sessions: any[]; settings: any; mode: any }) {
  const rates = useMemo(() => getAllRates(books, snapshots, settings, mode, sessions), [books, snapshots, sessions, settings, mode]);
  return (
    <div className="bg-white p-5 rounded-lg shadow border border-stone-200 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-stone-500">
          <tr>
            <th className="text-left p-2">Book</th>
            <th className="text-left p-2">Rate (p/h)</th>
            <th className="text-left p-2">Source</th>
            <th className="text-left p-2">Confidence</th>
            <th className="text-left p-2">Observed hours</th>
            <th className="text-left p-2">Pages</th>
            <th className="text-left p-2">Trend</th>
          </tr>
        </thead>
        <tbody>
          {books.filter((b) => b.includeInProjections).map((b) => {
            const r = rates[b.id];
            return (
              <tr key={b.id} className="border-t">
                <td className="p-2 font-medium">{b.title}</td>
                <td className="p-2">{r.pagesPerHour.toFixed(1)}</td>
                <td className="p-2">{r.source}{r.fallbackContributes ? " (fallback blended)" : ""}</td>
                <td className="p-2 capitalize">{r.confidence}</td>
                <td className="p-2">{r.exposureHours.toFixed(1)}</td>
                <td className="p-2">{r.pagesObserved}</td>
                <td className="p-2">{r.trend.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PrintView({ projections, settings, cycle }: { projections: any; settings: any; cycle: any }) {
  return (
    <div className="p-8 landscape-view">
      <header className="mb-4 border-b border-black pb-2">
        <h1 className="text-2xl font-serif font-bold">Śāstra Study Projections</h1>
        <p className="text-sm">Cycle day {cycle.cycleDay} · {settings.weekendStrategy} · {settings.biographyReplacementStrategy} · As of {new Date().toLocaleDateString()}</p>
      </header>

      <div className="grid grid-cols-3 gap-4 mb-4">
        {Object.entries(projections).map(([key, p]: [string, any]) => (
          <div key={key} className="border p-3">
            <h2 className="font-bold text-lg capitalize">{key.replace(/([A-Z])/g, " $1")}</h2>
            <p className="text-sm">{p.horizonDate} · ON {p.onDays} · REST {p.restDays}</p>
            <p className="text-sm font-semibold">Pages gained: {p.expected} ({p.low}–{p.high})</p>
            <p className="text-sm">CC: {p.ccCumulativePercentage.toFixed(0)}%</p>
            <p className="text-sm">SB: {p.sbCantoPosition}</p>
            <p className="text-sm">Completed: {p.completed.map((c: any) => c.book.title).join(", ") || "—"}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="border p-3">
          <h3 className="font-bold mb-2">6-Month Outlook</h3>
          {projections.sixMonths.inProgress.map((p: any) => (
            <ProgressBar key={p.book.id} current={p.projectedPage} total={p.book.totalPages} label={p.book.title} color="bg-stone-600" />
          ))}
        </div>
        <div className="border p-3">
          <h3 className="font-bold mb-2">1-Year Outlook</h3>
          {projections.oneYear.inProgress.map((p: any) => (
            <ProgressBar key={p.book.id} current={p.projectedPage} total={p.book.totalPages} label={p.book.title} color="bg-stone-600" />
          ))}
        </div>
      </div>
    </div>
  );
}
