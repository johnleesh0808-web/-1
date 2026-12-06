const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

const BOOKS = [
  '창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기',
  '사무엘상', '사무엘하', '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야',
  '에스더', '욥기', '시편', '잠언', '전도서', '아가', '이사야', '예레미야',
  '예레미야애가', '에스겔', '다니엘', '호세아', '요엘', '아모스', '오바댜', '요나',
  '미가', '나훔', '하박국', '스바냐', '학개', '스가랴', '말라기',
  '마태복음', '마가복음', '누가복음', '요한복음', '사도행전', '로마서',
  '고린도전서', '고린도후서', '갈라디아서', '에베소서', '빌립보서', '골로새서',
  '데살로니가전서', '데살로니가후서', '디모데전서', '디모데후서', '디도서', '빌레몬서',
  '히브리서', '야고보서', '베드로전서', '베드로후서', '요한일서', '요한이서', '요한삼서',
  '유다서', '요한계시록'
];

const HYMNS = [
  { number: 1, title: '만복의 근원 하나님', lyrics: '만복의 근원 하나님 온 백성 찬송 드리고\n저 천사여 찬송하세 성부 성자 성령 아멘' },
  { number: 28, title: '복의 근원 강림하사', lyrics: '복의 근원 강림하사 찬송하게 하소서\n한량없이 자비하심 측량할 길 없도다' },
  { number: 79, title: '주 하나님 지으신 모든 세계', lyrics: '주 하나님 지으신 모든 세계 내 마음 속에 그리어 볼 때\n하늘의 별 울려 퍼지는 뇌성 주님의 권능 우주에 찼네' },
  { number: 288, title: '예수를 나의 구주 삼고', lyrics: '예수를 나의 구주 삼고 성령과 피로써 거듭나니\n이 세상에서 내 영혼이 하늘의 영광 누리도다' },
  { number: 305, title: '나 같은 죄인 살리신', lyrics: '나 같은 죄인 살리신 주 은혜 놀라워\n잃었던 생명 찾았고 광명을 얻었네' },
  { number: 384, title: '내 갈 길 다가도록', lyrics: '내 갈 길 다가도록 예수 인도하시니\n내 주 안에 있는 긍휼 어찌 측량 다 하랴' },
  { number: 438, title: '내 영혼이 은총 입어', lyrics: '내 영혼이 은총 입어 중한 죄 짐 벗고 보니\n슬픔 많은 이 세상도 천국으로 화하도다' },
  { number: 545, title: '이 눈에 아무 증거 아니 뵈어도', lyrics: '이 눈에 아무 증거 아니 뵈어도 믿음만을 가지고서 늘 걸으며\n이 귀에 아무 소리 아니 들려도 하나님의 약속 위에 서리라' }
];

let cachedBible = null;

async function fetchBibleFromBolls() {
  const verses = [];
  for (let b = 1; b <= 66; b++) {
    const bookName = BOOKS[b - 1];
    let c = 1;
    while (true) {
      const res = await fetch(`https://bolls.life/get-text/KRV/${b}/${c}/`);
      if (!res.ok) break;
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) break;
      for (const row of rows) {
        verses.push({
          book: bookName,
          chapter: c,
          verse: row.verse,
          text: String(row.text || '').replace(/<[^>]*>/g, '').trim()
        });
      }
      c++;
    }
  }
  return verses;
}

async function getBible() {
  if (cachedBible) return cachedBible;

  const jsonPath = path.join(__dirname, 'bible.json');
  if (fs.existsSync(jsonPath)) {
    try {
      cachedBible = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      return cachedBible;
    } catch (_) {}
  }

  cachedBible = await fetchBibleFromBolls();
  try {
    fs.writeFileSync(jsonPath, JSON.stringify(cachedBible), 'utf-8');
  } catch (_) {}
  return cachedBible;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === '/api/data') {
    const bible = await getBible();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ bible, hymns: HYMNS }));
    return;
  }

  const htmlPath = path.join(__dirname, 'index.html');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(htmlPath, 'utf-8'));
});

server.listen(PORT, () => {
  console.log(`서버 실행 중: http://localhost:${PORT}`);
});