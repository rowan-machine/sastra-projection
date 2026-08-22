/**
 * Projection-only compatibility data for records whose canonical Notion book
 * row intentionally has no page total. These values never write back to
 * Notion; sastra-companion remains the owner of the shared schema and data.
 *
 * CC is allocated across the live per-volume rows from the established
 * 7,379-page set total. Garga values use the conservative upper bounds already
 * recorded in the imported Śāstra Summary worksheets. The remaining values
 * came from the curriculum records that preceded the Notion migration.
 */

export const CC_SET_TOTAL_PAGES = 7_379;

const TITLE_ESTIMATES: Record<string, number> = {
  "A Second Chance": 240,
  "Nārada-bhakti-sūtra": 25,
  "Teachings of Lord Caitanya": 300,
  "Teachings of Lord Kapila": 160,
  "Teachings of Queen Kuntī": 130,
  "Transcendental Teachings of Prahlāda Mahārāja": 160,
  "Śrī Brahma-saṁhitā": 20,
  "Śrī Īśopaniṣad": 20,
};

const LILAMRTA_VOLUME_PAGES: Record<number, number> = {
  1: 360,
  2: 360,
  3: 360,
  4: 360,
  5: 360,
  6: 430,
  7: 260,
};

const GARGA_PART_PAGES: Record<number, number[]> = {
  1: [0, 300, 300],
  2: [0, 280, 280, 260],
  4: [0, 180, 250],
  5: [0, 220, 230, 240],
  6: [0, 200, 240, 240],
  7: [0, 200, 200, 210, 210, 200, 200],
  10: [0, 200, 200, 200, 200, 200, 200, 200],
};

const GARGA_CANTO_PAGES: Record<number, number> = {
  3: 200,
  8: 200,
  9: 200,
};

export function projectionEstimateForTitle(title: string): number | undefined {
  if (TITLE_ESTIMATES[title]) return TITLE_ESTIMATES[title];

  if (/Śrīla Prabhupāda-līlāmṛta/i.test(title)) {
    const volume = title.match(/Volume\s+(\d+)/i)?.[1];
    if (volume) return LILAMRTA_VOLUME_PAGES[Number(volume)];
  }

  if (/Garga-saṁhitā/i.test(title)) {
    const canto = Number(title.match(/Canto\s+(\d+)/i)?.[1] ?? 0);
    const part = Number(title.match(/Part\s+(\d+)/i)?.[1] ?? 0);
    if (part && GARGA_PART_PAGES[canto]?.[part]) return GARGA_PART_PAGES[canto][part];
    if (!part && GARGA_CANTO_PAGES[canto]) return GARGA_CANTO_PAGES[canto];
  }

  return undefined;
}

