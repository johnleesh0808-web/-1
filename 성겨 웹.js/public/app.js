const state = {
  tab: 'bible',
  query: '',
  book: '전체',
  fontSize: 17,
  bookmarks: []
};

const books = ['전체', '창세기', '시편', '요한복음', '빌립보서'];

const searchInput = document.getElementById('searchInput');
const bookFilter = document.getElementById('bookFilter');
const resultList = document.getElementById('resultList');
const bookmarkCount = document.getElementById('bookmarkCount');

function highlight(text, keyword) {
  const clean = keyword.trim();
  if (!clean) return text;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
}

function playNotes(notes = []) {
  if (!notes.length) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  let start = ctx.currentTime;

  notes.forEach(({ freq, dur }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.15, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur);
    start += dur;
  });
}

function isBookmarked(type, id) {
  return state.bookmarks.some((b) => b.type === type && String(b.id) === String(id));
}

async function fetchBookmarks() {
  const res = await fetch('/api/bookmarks');
  const data = await res.json();
  state.bookmarks = data.items || [];
  bookmarkCount.textContent = state.bookmarks.length;
}

async function toggleBookmark(payload) {
  const res = await fetch('/api/bookmarks/toggle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  state.bookmarks = data.items || [];
  bookmarkCount.textContent = state.bookmarks.length;
  render();
}

function renderBookFilter() {
  if (state.tab !== 'bible') {
    bookFilter.innerHTML = '';
    return;
  }
  bookFilter.innerHTML = books
    .map(
      (b) =>
        `<button class="chip ${state.book === b ? 'active' : ''}" data-book="${b}">${b}</button>`
    )
    .join('');

  bookFilter.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.book = btn.dataset.book;
      render();
    });
  });
}

async function render() {
  renderBookFilter();

  if (state.tab === 'bible') {
    const params = new URLSearchParams({ q: state.query, book: state.book });
    const res = await fetch(`/api/bible?${params}`);
    const { items } = await res.json();

    if (!items.length) {
      resultList.innerHTML = '<div class="card">검색 결과가 없습니다.</div>';
      return;
    }

    resultList.innerHTML = items
      .map((v) => {
        const active = isBookmarked('bible', v.id);
        return `
          <article class="card">
            <div class="card-head">
              <span class="card-title">${highlight(`${v.book} ${v.chapter}:${v.verse}`, state.query)}</span>
              <div class="card-actions">
                <button class="small-btn bm-btn" data-type="bible" data-id="${v.id}">
                  ${active ? '★ 저장됨' : '☆ 북마크'}
                </button>
              </div>
            </div>
            <p class="scripture-text">${highlight(v.text, state.query)}</p>
          </article>
        `;
      })
      .join('');

    resultList.querySelectorAll('.bm-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = items.find((x) => x.id === btn.dataset.id);
        toggleBookmark({
          type: 'bible',
          id: target.id,
          title: `${target.book} ${target.chapter}:${target.verse}`,
          body: target.text
        });
      });
    });
  } else if (state.tab === 'hymn') {
    const params = new URLSearchParams({ q: state.query });
    const res = await fetch(`/api/hymns?${params}`);
    const { items } = await res.json();

    if (!items.length) {
      resultList.innerHTML = '<div class="card">일치하는 찬송가가 없습니다.</div>';
      return;
    }

    resultList.innerHTML = items
      .map((h) => {
        const active = isBookmarked('hymn', h.id);
        return `
          <article class="card">
            <div class="card-head">
              <span class="card-title">${highlight(`${h.number}장 · ${h.title}`, state.query)}</span>
              <div class="card-actions">
                <button class="small-btn play-btn" data-id="${h.id}">▶ 멜로디</button>
                <button class="small-btn bm-btn" data-type="hymn" data-id="${h.id}">
                  ${active ? '★ 저장됨' : '☆ 북마크'}
                </button>
              </div>
            </div>
            <p class="scripture-text">${highlight(h.lyrics, state.query)}</p>
          </article>
        `;
      })
      .join('');

    resultList.querySelectorAll('.play-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hymn = items.find((x) => x.id === btn.dataset.id);
        playNotes(hymn.notes);
      });
    });

    resultList.querySelectorAll('.bm-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hymn = items.find((x) => x.id === btn.dataset.id);
        toggleBookmark({
          type: 'hymn',
          id: hymn.id,
          title: `${hymn.number}장 · ${hymn.title}`,
          body: hymn.lyrics
        });
      });
    });
  } else {
    const filtered = state.bookmarks.filter((b) => {
      if (!state.query.trim()) return true;
      const q = state.query.toLowerCase();
      return b.title.toLowerCase().includes(q) || b.body.toLowerCase().includes(q);
    });

    if (!filtered.length) {
      resultList.innerHTML = '<div class="card">저장된 북마크가 없습니다.</div>';
      return;
    }

    resultList.innerHTML = filtered
      .map(
        (b) => `
          <article class="card">
            <div class="card-head">
              <span class="card-title">[${b.type === 'bible' ? '성경' : '찬송가'}] ${b.title}</span>
              <button class="small-btn del-bm-btn" data-type="${b.type}" data-id="${b.id}">삭제</button>
            </div>
            <p class="scripture-text">${b.body}</p>
          </article>
        `
      )
      .join('');

    resultList.querySelectorAll('.del-bm-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleBookmark({
          type: btn.dataset.type,
          id: btn.dataset.id,
          title: '',
          body: ''
        });
      });
    });
  }
}

document.querySelectorAll('.tab').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
    tabBtn.classList.add('active');
    state.tab = tabBtn.dataset.tab;
    render();
  });
});

searchInput.addEventListener('input', (e) => {
  state.query = e.target.value;
  render();
});

document.getElementById('themeBtn').addEventListener('click', () => {
  document.body.classList.toggle('dark');
});

document.getElementById('fontPlusBtn').addEventListener('click', () => {
  state.fontSize = Math.min(26, state.fontSize + 2);
  document.documentElement.style.setProperty('--font-size', `${state.fontSize}px`);
});

document.getElementById('fontMinusBtn').addEventListener('click', () => {
  state.fontSize = Math.max(14, state.fontSize - 2);
  document.documentElement.style.setProperty('--font-size', `${state.fontSize}px`);
});

(async function init() {
  await fetchBookmarks();
  await render();
})();