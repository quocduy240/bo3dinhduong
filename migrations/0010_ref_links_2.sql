-- migrations/0010_ref_links_2.sql
-- Đợt 2: đổi đường dẫn tìm kiếm PubMed sang trang bài báo (PMID đã đối chiếu tiêu đề, tạp chí, năm).
-- Còn lại Fallah 2018 và Shyam 2007: chưa xác minh được PMID, giữ đường dẫn tìm kiếm.
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/15297687/' WHERE instr(url, '?term=Wheat%20grass%20juice%20reduces%20transfusion') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/17571966/' WHERE instr(url, '?term=Wheat%20grass%20juice%20hematological') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/26156538/' WHERE instr(url, '?term=medical%20use%20of%20wheatgrass') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/26922379/' WHERE instr(url, '?term=Bacillus%20coagulans%20MTCC%205856') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/29795809/' WHERE instr(url, '?term=American%20Gut') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/28338764/' WHERE instr(url, '?term=Aune%20fruit') > 0;
UPDATE refs SET url = 'https://pubmed.ncbi.nlm.nih.gov/11724948/' WHERE instr(url, '?term=Chlorophyllin%20intervention') > 0;
UPDATE articles SET content_html = REPLACE(content_html, 'https://pubmed.ncbi.nlm.nih.gov/?term=American+Gut+an+open+platform+for+citizen+science+microbiome+research', 'https://pubmed.ncbi.nlm.nih.gov/29795809/')
  WHERE instr(content_html, '?term=American+Gut') > 0;
UPDATE articles SET content_html = REPLACE(content_html, 'https://pubmed.ncbi.nlm.nih.gov/?term=Bacillus+coagulans+MTCC+5856+irritable+bowel+syndrome', 'https://pubmed.ncbi.nlm.nih.gov/26922379/')
  WHERE instr(content_html, '?term=Bacillus+coagulans') > 0;
UPDATE articles SET content_html = REPLACE(content_html, 'https://pubmed.ncbi.nlm.nih.gov/?term=Aune+fruit+vegetable+intake+all-cause+mortality+dose-response', 'https://pubmed.ncbi.nlm.nih.gov/28338764/')
  WHERE instr(content_html, '?term=Aune+fruit') > 0;
