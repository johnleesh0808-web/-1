// 성경 검색 API: GET /api/bible?q=사랑&book=요한복음&chapter=3
app.get('/api/bible', (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  const book = (req.query.book || '').trim();
  const { bible } = readScriptureData();

  const filtered = bible.filter((item) => {
    const matchBook = !book || book === '전체' || item.book === book;
    const refLabel = `${item.book} ${item.chapter}:${item.verse}`.toLowerCase();
    const matchQuery =
      !q ||
      item.text.toLowerCase().includes(q) ||
      item.book.toLowerCase().includes(q) ||
      refLabel.includes(q);
    return matchBook && matchQuery;
  });

  // 한 번에 너무 많은 구절이 렌더링되지 않도록 최대 100절까지만 전송
  res.json({
    total: filtered.length,
    items: filtered.slice(0, 100)
  });
});