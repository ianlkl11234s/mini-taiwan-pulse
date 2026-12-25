/**
 * 首頁的地方重點只從既有十一段的 main 列中挑選；不改動段落、名次或原始資料。
 *
 * 候選必須有正式 ind 的全台與同類型排名。這避免把沒有可比較母數的敘述性數字，
 * 或未涵蓋、零值，誤當成地方特徵。
 */
import { NO_PICK_IDS } from "./townProfileSections";
import type { ProfileRow, SectionModel, TownProfile } from "./townProfileModel";

const EXCLUDED_SECTIONS = new Set(["ethnic", "politics", "kids", "culture", "climate"]);
const PRICE_IDS = new Set(["price", "st_pir_std"]);
// 人口與流動、環境與污染各共用一個首頁位置，避免單一面向佔去多個重點。
const topic = (id: SectionModel["id"]) => id === "flow" ? "population" : id === "pollution" ? "hazard" : id;
/** 並列太多時，端點名次不能代表足夠有區辨力的地方差異。 */
export const MAX_TIE = 12;

type Candidate = { row: ProfileRow; score: number };

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

function candidate(row: ProfileRow, town: TownProfile): Candidate | null {
  if (NO_PICK_IDS.has(row.id) || row.value === null || !row.bar || (PRICE_IDS.has(row.id) && town.pir_src !== "town")) return null;
  if (town.low_reg && (row.id === "bus" || row.id === "stop")) return null;

  const ind = town.ind[row.id];
  if (!ind) return null;
  const [value, rank, total, position, typeRank, typeTotal, tie] = ind;
  if (!finite(rank) || !finite(value) || value === 0 || !finite(total) || total < 2 || !finite(position)
    || !finite(typeRank) || !finite(typeTotal) || typeTotal < 2 || !finite(tie) || tie > MAX_TIE) return null;

  // position 是全台相對位置；typeRank/typeTotal 是同類型排名。兩者皆取離中位數的距離，
  // 並只以全台實際涵蓋率降低未完整涵蓋指標的權重；同類型母數隨 ty 而變，不可用固定數字比較。
  const nationwide = Math.abs(position - 0.5) * 2;
  const typePosition = Math.min(1, Math.max(0, (typeRank - 1) / (typeTotal - 1)));
  const withinType = Math.abs(typePosition - 0.5) * 2;
  const coverage = Math.min(1, total / 368);
  return { row, score: (nationwide * 0.6 + withinType * 0.4) * coverage };
}

/** 選出一段最具可比較性的 main 指標；中性組成與政治段不產生首頁重點。 */
export function sectionHighlight(section: SectionModel, town: TownProfile): ProfileRow | null {
  if (EXCLUDED_SECTIONS.has(section.id)) return null;
  return section.rows
    .map((row) => candidate(row, town))
    .filter((item): item is Candidate => item !== null)
    .sort((a, b) => b.score - a.score || a.row.id.localeCompare(b.row.id))[0]?.row ?? null;
}

/**
 * 首頁保留 3–5 個跨面向重點：每段至多一列，資料不足時如實回傳較少，絕不補造。
 */
export function townHighlights(sections: SectionModel[], town: TownProfile): { section: SectionModel; row: ProfileRow }[] {
  const candidates = sections.flatMap((section) => {
    const row = sectionHighlight(section, town);
    const scored = row ? candidate(row, town) : null;
    return scored ? [{ section, row: scored.row, score: scored.score }] : [];
  });
  const seen = new Set<string>();
  return candidates
    .sort((a, b) => b.score - a.score || a.section.id.localeCompare(b.section.id) || a.row.id.localeCompare(b.row.id))
    .filter(({ section }) => {
      const key = topic(section.id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5)
    .map(({ section, row }) => ({ section, row }));
}
