-- migrations/0009_ref_links.sql
-- Thay đường dẫn tìm kiếm PubMed bằng đường dẫn thẳng tới bài báo (PMID đã đối chiếu tiêu đề, tạp chí, năm).
-- So khớp bằng instr() vì URL cũ chứa ký tự % (%20) làm LIKE báo "pattern too complex".
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/26433766/' WHERE instr(url, '?term=Serban') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/18955364/' WHERE instr(url, '?term=Karkos') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/10552882/' WHERE instr(url, '?term=Pseudovitamin') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/11347287/' WHERE instr(url, '?term=Merchant') > 0;
UPDATE articles SET content_html = REPLACE(content_html,
  'https://pubmed.ncbi.nlm.nih.gov/?term=Pseudovitamin+B12+predominant+cobamide+spirulina+tablets',
  'https://pubmed.ncbi.nlm.nih.gov/10552882/')
  WHERE instr(content_html, '?term=Pseudovitamin+B12') > 0;
