import { AppError } from "../../../core/errors";
import type { StudyCandidate, StudySource } from "../application/ports";

const BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const dec = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

/** Tách mã PubMed PMID từ chuỗi số thuần hoặc đường dẫn pubmed.ncbi.nlm.nih.gov. */
export function extractPmid(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d{5,10}$/.test(trimmed)) return trimmed;
  const urlMatch = trimmed.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{5,10})/i);
  if (urlMatch?.[1]) return urlMatch[1];
  const labelMatch = trimmed.match(/pmid\s*[:#]?\s*(\d{5,10})/i);
  return labelMatch?.[1] ?? null;
}

/** Đọc kết quả efetch (XML PubMed) thành dữ liệu có cấu trúc. Hàm thuần, kiểm thử được. */
export function parsePubmedXml(xml: string): Omit<StudyCandidate, "topic">[] {
  return [...xml.matchAll(/<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/g)]
    .map(([, a = ""]) => {
      const authors = [...a.matchAll(/<Author[^>]*>[\s\S]*?<LastName>(.*?)<\/LastName>[\s\S]*?(?:<Initials>(.*?)<\/Initials>)?[\s\S]*?<\/Author>/g)].map(
        (m) => `${dec(m[1] ?? "")} ${dec(m[2] ?? "")}`.trim(),
      );
      return {
        pmid: dec(a.match(/<PMID[^>]*>(\d+)<\/PMID>/)?.[1] ?? ""),
        title: dec(a.match(/<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/)?.[1] ?? ""),
        authors: authors.length > 3 ? `${authors[0]} và cs.` : authors.join(", "),
        journal: dec(
          a.match(/<ISOAbbreviation>([\s\S]*?)<\/ISOAbbreviation>/)?.[1] ??
            a.match(/<Title>([\s\S]*?)<\/Title>/)?.[1] ??
            "",
        ),
        year: Number(a.match(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/)?.[1] ?? new Date().getFullYear()),
        pubTypes: [...a.matchAll(/<PublicationType[^>]*>(.*?)<\/PublicationType>/g)].map((m) => dec(m[1] ?? "")),
        abstract: [...a.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)]
          .map((m) => dec(m[1] ?? ""))
          .join(" ")
          .slice(0, 6000),
      };
    })
    .filter((s) => /^\d+$/.test(s.pmid) && s.abstract.length > 50);
}

/** PubMed E-utilities: miễn phí; có NCBI_API_KEY (miễn phí) thì được 10 yêu cầu/giây thay vì 3. */
export class PubmedSource implements StudySource {
  constructor(private readonly apiKey?: string, private readonly contact = "bo3dinhduong") {}
  private url(path: string, params: Record<string, string>) {
    const u = new URL(`${BASE}/${path}`);
    for (const [k, v] of Object.entries({
      ...params,
      tool: this.contact,
      ...(this.apiKey ? { api_key: this.apiKey } : {}),
    })) {
      u.searchParams.set(k, v);
    }
    return u;
  }

  async search(query: string, days: number, max: number) {
    const s = await fetch(
      this.url("esearch.fcgi", {
        db: "pubmed",
        term: query,
        reldate: String(days),
        datetype: "edat",
        retmax: String(max),
        retmode: "json",
        sort: "pub_date",
      }),
      { signal: AbortSignal.timeout(8000) },
    );
    if (!s.ok) throw new AppError("UPSTREAM", `PubMed esearch ${s.status}`);
    const ids = ((await s.json()) as { esearchresult?: { idlist?: string[] } }).esearchresult?.idlist ?? [];
    if (!ids.length) return [];
    await new Promise((r) => setTimeout(r, 400)); // tôn trọng giới hạn tần suất của NCBI
    const f = await fetch(this.url("efetch.fcgi", { db: "pubmed", id: ids.join(","), retmode: "xml" }), {
      signal: AbortSignal.timeout(8000),
    });
    if (!f.ok) throw new AppError("UPSTREAM", `PubMed efetch ${f.status}`);
    return parsePubmedXml(await f.text()).map((x) => ({ ...x, topic: "tao" as const }));
  }

  async fetchByPmid(pmid: string) {
    const f = await fetch(this.url("efetch.fcgi", { db: "pubmed", id: pmid, retmode: "xml" }), {
      signal: AbortSignal.timeout(8000),
    });
    if (!f.ok) throw new AppError("UPSTREAM", `PubMed efetch ${f.status}`);
    const items = parsePubmedXml(await f.text());
    return items[0] ?? null;
  }
}
