const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_PATH = path.join(__dirname, 'data', 'scripture.json');
const BOOKMARK_PATH = path.join(__dirname, 'data', 'bookmarks.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readScriptureData() {
  const raw = fs.readFileSync(DATA_PATH, 'utf-8');
  return JSON.parse(raw);
}

function readBookmarks() {
  if (!fs.existsSync(BOOKMARK_PATH)) {
    fs.writeFileSync(BOOKMARK_PATH, JSON.stringify([]), 'utf-8');
    return [];
  }
  return JSON.parse(fs.readFileSync(BOOKMARK_PATH, 'utf-8'));
}

function writeBookmarks(bookmarks) {
  fs.writeFileSync(BOOKMARK_PATH, JSON.stringify(bookmarks, null, 2), 'utf-8');
}

// 성경 검색 API: GET /api/bible?q=사랑&book=요한복음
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

  res.json({ items: filtered });
});

// 찬송가 검색 API: GET /api/hymns?q=305 또는 q=은혜
app.get('/api/hymns', (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  const { hymns } = readScriptureData();

  const filtered = hymns.filter((item) => {
    if (!q) return true;
    return (
      String(item.number).includes(q) ||
      `${item.number}장`.includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.lyrics.toLowerCase().includes(q)
    );
  });

  res.json({ items: filtered });
});

// 북마크 조회 API
app.get('/api/bookmarks', (req, res) => {
  res.json({ items: readBookmarks() });
});

// 북마크 토글 API
app.post('/api/bookmarks/toggle', (req, res) => {
  const { type, id, title, subtitle, body } = req.body;
  if (!type || !id) {
    return res.status(400).json({ error: 'type과 id가 필요합니다.' });
  }

  const bookmarks = readBookmarks();
  const key = `${type}:${id}`;
  const existsIndex = bookmarks.findIndex((b) => `${b.type}:${b.id}` === key);

  let bookmarked = false;
  if (existsIndex >= 0) {
    bookmarks.splice(existsIndex, 1);
  } else {
    bookmarks.unshift({ type, id, title, subtitle, body });
    bookmarked = true;
  }

  writeBookmarks(bookmarks);
  res.json({ bookmarked, items: bookmarks });
});

app.listen(PORT, () => {
  console.log(`서버 실행 중: http://localhost:${PORT}`);
});