import { Dashboard } from "../components/Dashboard";
import { getDashboardData } from "../lib/data";

export default async function Home({ searchParams }: { searchParams?: { mode?: string; weekend?: string; bio?: string } }) {
  const data = await getDashboardData();
  const mode = (searchParams?.mode as any) ?? "Current Pattern";
  const weekend = (searchParams?.weekend as any) ?? data.settings.weekendStrategy;
  const bio = (searchParams?.bio as any) ?? data.settings.biographyReplacementStrategy;

  return (
    <main className="min-h-screen">
      <Dashboard
        initialData={data}
        initialMode={mode}
        initialWeekend={weekend}
        initialBio={bio}
      />
    </main>
  );
}
