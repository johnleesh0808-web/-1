// fetch-bible.js
const fs = require('fs');
const path = require('path');

// 오픈소스로 공개된 개역한글 성경 전체 JSON 주소
const BIBLE_JSON_URL =
  'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/ko_ko.json';

// 66권 영문 약자 -> 한글 책 이름 매핑
const BOOK_NAMES = [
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

async function buildFullBible() {
  console.log('📖 성경 66권 전체 데이터를 다운로드하는 중입니다...');

  const res = await fetch(BIBLE_JSON_URL);
  if (!res.ok) {
    throw new Error(`다운로드 실패: HTTP ${res.status}`);
  }

  // BOM(특수 문자) 제거 후 JSON 파싱
  const rawText = (await res.text()).replace(/^\uFEFF/, '');
  const rawBooks = JSON.parse(rawText);

  const bibleVerses = [];

  rawBooks.forEach((bookObj, bookIdx) => {
    const bookName = BOOK_NAMES[bookIdx] || bookObj.name;
    bookObj.chapters.forEach((chapterArr, chapterIdx) => {
      chapterArr.forEach((verseText, verseIdx) => {
        bibleVerses.push({
          id: `b-${bookIdx + 1}-${chapterIdx + 1}-${verseIdx + 1}`,
          book: bookName,
          chapter: chapterIdx + 1,
          verse: verseIdx + 1,
          text: verseText.trim()
        });
      });
    });
  });

  // 기존 scripture.json에서 찬송가 데이터는 유지하고 성경만 전체 교체
  const targetPath = path.join(__dirname, 'data', 'scripture.json');
  let existingData = { bible: [], hymns: [] };
  if (fs.existsSync(targetPath)) {
    existingData = JSON.parse(fs.readFileSync(targetPath, 'utf-8'));
  }

  existingData.bible = bibleVerses;
  fs.writeFileSync(targetPath, JSON.stringify(existingData, null, 2), 'utf-8');

  console.log(`✅ 완료! 총 ${bibleVerses.length.toLocaleString()}절의 성경 말씀이 저장되었습니다.`);
}

buildFullBible().catch((err) => {
  console.error('❌ 오류가 발생했습니다:', err.message);
});
