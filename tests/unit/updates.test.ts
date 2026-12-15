import { describe, expect, it, vi } from "vitest";
import { classifyEvidence, sampleSize } from "../../src/worker/modules/updates/domain/evidence";
import { checkCompliance } from "../../src/worker/modules/updates/domain/compliance";
import { extractPmid, parsePubmedXml } from "../../src/worker/modules/updates/infrastructure/pubmedSource";
import { FallbackWriter, neutralizeComplianceText } from "../../src/worker/modules/updates/infrastructure/aiWriters";
import { collectStudies } from "../../src/worker/modules/updates/application/collectStudies";
import type { QueueItem, UpdateRepository, StudyCandidate } from "../../src/worker/modules/updates/application/ports";

describe("classifyEvidence", () => {
  it("phân tích gộp → trung bình", () => expect(classifyEvidence(["Journal Article", "Meta-Analysis"], "")).toEqual({ kind: "Phân tích gộp", level: "trung-binh" }));
  it("RCT nhỏ → hạn chế, RCT ≥100 người → trung bình", () => {
    expect(classifyEvidence(["Randomized Controlled Trial"], "n = 40").level).toBe("han-che");
    expect(classifyEvidence(["Randomized Controlled Trial"], "We enrolled 160 participants").level).toBe("trung-binh");
  });
  it("cỡ mẫu", () => expect(sampleSize("n=23 ... 120 adults")).toBe(120));
});

describe("checkCompliance", () => {
  it("chặn từ ngữ chữa bệnh và tên sản phẩm", () => {
    const r = checkCompliance("Spirulina giúp điều trị tiểu đường", "Micro Ingredients rất tốt");
    expect(r.ok).toBe(false);
    expect(r.reasons).toHaveLength(2);
  });
  it("cho qua văn bản trung tính", () => {
    expect(checkCompliance("Phân tích gộp 20 thử nghiệm cho thấy spirulina làm giảm nhẹ huyết áp tâm trương; cần thêm nghiên cứu.").ok).toBe(true);
  });
  it("trung tính hoá văn bản vi phạm đạt chuẩn tuân thủ", () => {
    const cleaned = neutralizeComplianceText("Micro Ingredients giúp chữa bệnh tiểu đường 100% và thay thế thuốc.");
    expect(checkCompliance(cleaned).ok).toBe(true);
  });
});

describe("extractPmid", () => {
  it("tách PMID từ số thuần, link PubMed và nhãn PMID", () => {
    expect(extractPmid("40953712")).toBe("40953712");
    expect(extractPmid("https://pubmed.ncbi.nlm.nih.gov/40953712/")).toBe("40953712");
    expect(extractPmid("PMID: 38901234")).toBe("38901234");
    expect(extractPmid("không hợp lệ")).toBeNull();
  });
});

const XML = `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID Version="1">40953712</PMID><Article>
<Journal><Title>Complementary therapies in medicine</Title><ISOAbbreviation>Complement Ther Med</ISOAbbreviation><JournalIssue><PubDate><Year>2025</Year></PubDate></JournalIssue></Journal>
<ArticleTitle>Spirulina &amp; cardiovascular health: a meta-analysis</ArticleTitle>
<Abstract><AbstractText Label="METHODS">We pooled 35 RCTs (n = 1800).</AbstractText><AbstractText>Diastolic pressure decreased modestly; more research is needed.</AbstractText></Abstract>
<AuthorList><Author><LastName>Nguyen</LastName><Initials>A</Initials></Author><Author><LastName>Tran</LastName><Initials>B</Initials></Author></AuthorList>
<PublicationTypeList><PublicationType UI="D016428">Journal Article</PublicationType><PublicationType UI="D017418">Meta-Analysis</PublicationType></PublicationTypeList>
</Article></MedlineCitation></PubmedArticle></PubmedArticleSet>`;

describe("parsePubmedXml", () => {
  it("đọc PMID, tiêu đề, tác giả, năm, loại, tóm tắt", () => {
    const [s] = parsePubmedXml(XML);
    expect(s).toMatchObject({ pmid: "40953712", title: "Spirulina & cardiovascular health: a meta-analysis", authors: "Nguyen A, Tran B",
      journal: "Complement Ther Med", year: 2025, pubTypes: ["Journal Article", "Meta-Analysis"] });
    expect(s!.abstract).toContain("n = 1800");
  });
});

describe("FallbackWriter", () => {
  it("Gemini lỗi thì dùng nguồn dự phòng", async () => {
    const ok = { summaryVi: "x".repeat(30), relatedArticleSlug: null, updateParagraphVi: "y".repeat(30) };
    const w = new FallbackWriter([{ draft: async () => { throw new Error("429"); } }, { draft: async () => ok }]);
    expect(await w.draft({} as StudyCandidate, [])).toEqual(ok);
  });

  it("rewrite tự hạ cấp về bộ trung tính hoá khi không có AI ngoài", async () => {
    const w = new FallbackWriter([]);
    const r = await w.rewrite({
      title: "Test",
      year: 2026,
      venue: "Nutrients",
      summaryVi: "Spirulina giúp điều trị bệnh và cam kết hiệu quả 100%.",
      updateParagraphVi: "Organic Greens thay thế thuốc cho người lớn tuổi.",
      flags: ['Từ ngữ không được dùng: "dieu tri"'],
    });
    expect(r.usedAi).toBe(false);
    expect(checkCompliance(r.summaryVi, r.updateParagraphVi).ok).toBe(true);
  });
});

describe("collectStudies", () => {
  it("loại trùng, gắn cờ tuân thủ, không bao giờ tự đăng", async () => {
    const queued: Omit<QueueItem, "id" | "status" | "createdAt">[] = [];
    const repo = {
      articleSlugs: async () => ["spirulina-chlorella"],
      knownIds: async () => new Set(["111"]),
      enqueue: async (i: (typeof queued)[number]) => { queued.push(i); },
      approve: vi.fn(),
    } as unknown as UpdateRepository;
    const study = (pmid: string): StudyCandidate => ({ pmid, title: "t", authors: "a", journal: "j", year: 2026, pubTypes: ["Meta-Analysis"], abstract: "n = 500", topic: "tao" });
    const source = { search: vi.fn(async () => [study("111"), study("222")]) };
    const ai = { draft: vi.fn(async () => ({ summaryVi: "Spirulina giúp chữa bệnh tim mạch hiệu quả rõ.", relatedArticleSlug: "spirulina-chlorella", updateParagraphVi: "Nghiên cứu mới (2026): kết quả trung tính, cần thêm dữ liệu." })) };
    const r = await collectStudies({ source, ai, repo }, { days: 30, perQuery: 2, maxAiCalls: 1 });
    expect(r.aiCalls).toBe(1);
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ externalId: "222", level: "trung-binh", relatedArticleSlug: "spirulina-chlorella" });
    expect(queued[0]!.flags.length).toBeGreaterThan(0);
    expect(repo.approve).not.toHaveBeenCalled();
  });

  it("chỉ quét đúng chủ đề khi có tham số topic", async () => {
    const search = vi.fn(async (_query: string, _days: number, _max: number) => []);
    const repo = {
      articleSlugs: async () => ["co-lua-mi-non"],
      knownIds: async () => new Set<string>(),
      enqueue: vi.fn(),
    } as unknown as UpdateRepository;
    await collectStudies({ source: { search }, ai: { draft: vi.fn() }, repo }, { topic: "co", days: 60 });
    expect(search).toHaveBeenCalledTimes(1);
    expect(search.mock.calls[0]?.[0]).toContain("wheatgrass");
    expect(search.mock.calls[0]?.[1]).toBe(60);
  });
});
