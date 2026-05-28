/**
 * 作品記録アプリ | Art Memory Logic (機能強化版)
 */

// 1. データの保存先（配列）を準備
let artWorks = JSON.parse(localStorage.getItem('artWorks')) || [];

// --- 状態管理変数 ---
let editingId = null;       // 編集中の作品ID
let currentSort = null;     // 並べ替え状態 ('asc', 'desc', null)
let currentArtist = null;   // 作者別フィルタ
let currentTag = null;      // タグフィルタ
let showFavoriteOnly = false; // また見たいフィルタ

// 2. HTMLの要素を取得
const artForm = document.getElementById('art-form');
const artGallery = document.getElementById('art-gallery');
const searchBar = document.getElementById('search-bar');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('btn-cancel');
const sortBtn = document.getElementById('btn-sort');
const favFilterBtn = document.getElementById('btn-favorite-filter');
const resultCountText = document.getElementById('result-count');
const viewStatusArea = document.getElementById('view-status-area');
const statusTitleText = document.getElementById('status-title');
const clearFilterBtn = document.getElementById('btn-clear-filter');
const tagCloud = document.getElementById('tag-cloud');

/**
 * 3. 初期表示
 */
document.addEventListener('DOMContentLoaded', () => {
    saveAndRender(); // 初回描画（タグクラウド等も含む）
});

/**
 * 4. フォーム送信処理 (新規登録・編集)
 */
artForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const imageFile = document.getElementById('image').files[0];
    let base64Image = "";

    // 編集時は元の画像を引き継ぐ
    if (editingId !== null) {
        const existing = artWorks.find(w => w.id === editingId);
        base64Image = existing.image;
    }

    if (imageFile) {
        try {
            base64Image = await convertImageToBase64(imageFile);
        } catch (error) {
            alert('画像の読み込みに失敗しました。');
            return;
        }
    }

    const workData = {
        title: document.getElementById('title').value,
        artist: document.getElementById('artist').value || '作者不明',
        era: document.getElementById('era').value,
        exhibition: document.getElementById('exhibition').value,
        location: document.getElementById('location').value,
        date: document.getElementById('date').value,
        memo: document.getElementById('memo').value,
        tags: document.getElementById('tags').value.split(',').map(tag => tag.trim()).filter(tag => tag !== ""),
        revisit: document.getElementById('revisit').checked,
        image: base64Image
    };

    if (editingId === null) {
        // 新規登録
        artWorks.push({ ...workData, id: Date.now() });
    } else {
        // 更新
        const index = artWorks.findIndex(w => w.id === editingId);
        artWorks[index] = { ...workData, id: editingId };
        resetEditMode();
    }

    saveAndRender();
    artForm.reset();
});

// 編集キャンセル
cancelBtn.addEventListener('click', () => {
    resetEditMode();
    artForm.reset();
});

function resetEditMode() {
    editingId = null;
    submitBtn.textContent = '記録を保存する';
    cancelBtn.style.display = 'none';
}

/**
 * 5. 作品カードの表示
 */
function displayArtWorks(works) {
    artGallery.innerHTML = '';

    if (works.length === 0) {
        artGallery.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #888; margin-top: 40px;">作品が見つかりませんでした。</p>';
        return;
    }

    works.forEach(work => {
        const card = document.createElement('div');
        card.className = 'art-card';
        
        // 画像エリア
        let imageHTML = work.image 
            ? `<div class="card-image"><img src="${work.image}" alt="${work.title}"></div>`
            : `<div class="card-image"><div class="no-image"><span class="no-image-text">NOT RECORDED</span></div></div>`;

        const tagsHTML = (work.tags || []).map(tag => `<span class="tag">${tag}</span>`).join('');
        const revisitBadge = work.revisit ? '<span class="revisit-badge">★ また見たい</span>' : '';

        card.innerHTML = `
            ${imageHTML}
            <div class="card-content">
                <div class="card-header">
                    <h3 class="card-title">${work.title}</h3>
                    <div class="card-artist" onclick="filterByArtist('${work.artist}')">${work.artist}</div>
                    ${work.era ? `<div class="card-era">${work.era}</div>` : ''}
                </div>
                <div class="card-details">
                    <div class="card-exhibition">${work.exhibition || ''}</div>
                    <div>${work.location || ''} ${work.date ? `(${work.date})` : ''}</div>
                </div>
                <div class="card-memo">${work.memo.replace(/\n/g, '<br>')}</div>
                <div class="card-tags">${tagsHTML}</div>
                <div class="card-footer">
                    ${revisitBadge}
                    <div class="card-actions">
                        <button class="btn-edit" onclick="editWork(${work.id})">編集</button>
                        <button class="btn-delete" onclick="deleteWork(${work.id})">削除</button>
                    </div>
                </div>
            </div>
        `;
        artGallery.appendChild(card);
    });
}

/**
 * 6. フィルタ・検索・ソート処理の統合
 */

// 検索バー入力時
searchBar.addEventListener('input', () => saveAndRender());

// 「また見たい」フィルタ
favFilterBtn.addEventListener('click', () => {
    showFavoriteOnly = !showFavoriteOnly;
    favFilterBtn.classList.toggle('active', showFavoriteOnly);
    saveAndRender();
});

// 年代ソート
sortBtn.addEventListener('click', () => {
    if (currentSort === null || currentSort === 'desc') {
        currentSort = 'asc';
        sortBtn.textContent = '年代順：古い順 ↑';
    } else {
        currentSort = 'desc';
        sortBtn.textContent = '年代順：新しい順 ↓';
    }
    sortBtn.classList.add('active');
    saveAndRender();
});

// 作者別フィルタ発動
function filterByArtist(artistName) {
    currentArtist = artistName;
    saveAndRender();
    window.scrollTo({ top: viewStatusArea.offsetTop - 100, behavior: 'smooth' });
}

// タグ別フィルタ発動
function filterByTag(tagName) {
    currentTag = tagName === currentTag ? null : tagName; // 同じタグなら解除
    saveAndRender();
}

// フィルタ全解除
clearFilterBtn.addEventListener('click', () => {
    currentArtist = null;
    currentTag = null;
    showFavoriteOnly = false;
    searchBar.value = '';
    currentSort = null;
    
    // UIリセット
    favFilterBtn.classList.remove('active');
    sortBtn.classList.remove('active');
    sortBtn.textContent = '年代順に並べ替え';
    
    saveAndRender();
});

/**
 * 7. タグクラウドの生成
 */
function renderTagCloud() {
    tagCloud.innerHTML = '';
    
    // 全作品からユニークなタグを抽出
    const allTags = [];
    artWorks.forEach(work => {
        if (work.tags) allTags.push(...work.tags);
    });
    
    const uniqueTags = [...new Set(allTags)].sort();
    
    uniqueTags.forEach(tag => {
        const tagEl = document.createElement('span');
        tagEl.className = `tag-filter ${currentTag === tag ? 'active' : ''}`;
        tagEl.textContent = `# ${tag}`;
        tagEl.onclick = () => filterByTag(tag);
        tagCloud.appendChild(tagEl);
    });
}

/**
 * 8. 保存とメイン描画処理
 */
function saveAndRender() {
    // ローカルストレージ保存
    localStorage.setItem('artWorks', JSON.stringify(artWorks));

    // フィルタリング処理
    let filtered = [...artWorks];

    // 1. 作者別フィルタ
    if (currentArtist) {
        filtered = filtered.filter(w => w.artist === currentArtist);
    }

    // 2. タグフィルタ
    if (currentTag) {
        filtered = filtered.filter(w => w.tags && w.tags.includes(currentTag));
    }

    // 3. 「また見たい」フィルタ
    if (showFavoriteOnly) {
        filtered = filtered.filter(w => w.revisit === true);
    }

    // 4. 検索バー (フィルタ後の結果からさらに絞り込む)
    const term = searchBar.value.toLowerCase();
    if (term) {
        filtered = filtered.filter(w => {
            return (
                w.title.toLowerCase().includes(term) ||
                w.artist.toLowerCase().includes(term) ||
                (w.era && w.era.toLowerCase().includes(term)) ||
                (w.memo && w.memo.toLowerCase().includes(term)) ||
                (w.tags && w.tags.some(t => t.toLowerCase().includes(term)))
            );
        });
    }

    // 5. ソート
    if (currentSort === 'asc') {
        filtered.sort((a, b) => getYear(a.era) - getYear(b.era));
    } else if (currentSort === 'desc') {
        filtered.sort((a, b) => {
            const ya = getYear(a.era), yb = getYear(b.era);
            if (ya === Infinity) return 1; if (yb === Infinity) return -1;
            return yb - ya;
        });
    }

    // 表示ステータスの更新
    updateViewStatus(filtered.length);
    
    // タグクラウド更新
    renderTagCloud();

    // カード描画
    displayArtWorks(filtered);
}

/**
 * 表示状況（作者名や件数）を更新する
 */
function updateViewStatus(count) {
    let statusText = `登録作品：${count}件`;
    
    if (currentArtist) {
        viewStatusArea.style.display = 'block';
        statusTitleText.textContent = `${currentArtist} の記録`;
        statusText = `${currentArtist} の記録：${count}件`;
    } else if (currentTag) {
        viewStatusArea.style.display = 'block';
        statusTitleText.textContent = `#${currentTag} の記録`;
        statusText = `#${currentTag} の作品：${count}件`;
    } else {
        viewStatusArea.style.display = 'none';
    }

    if (searchBar.value) {
        statusText = `検索結果：${count}件`;
    } else if (showFavoriteOnly) {
        statusText = `また見たい作品：${count}件`;
    } else if (!currentArtist && !currentTag) {
        statusText = `登録作品：${count}件`;
    }

    resultCountText.textContent = statusText;
}

/**
 * ヘルパー関数
 */
function getYear(s) {
    if (!s) return Infinity;
    const m = s.match(/\d+/);
    return m ? parseInt(m[0]) : Infinity;
}

function convertImageToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = e => reject(e);
        reader.readAsDataURL(file);
    });
}

// 既存の編集・削除
function editWork(id) {
    const work = artWorks.find(w => w.id === id);
    if (!work) return;
    editingId = id;
    document.getElementById('title').value = work.title;
    document.getElementById('artist').value = work.artist;
    document.getElementById('era').value = work.era || '';
    document.getElementById('exhibition').value = work.exhibition || '';
    document.getElementById('location').value = work.location || '';
    document.getElementById('date').value = work.date || '';
    document.getElementById('tags').value = (work.tags || []).join(', ');
    document.getElementById('memo').value = work.memo || '';
    document.getElementById('revisit').checked = work.revisit;
    submitBtn.textContent = '変更を保存する';
    cancelBtn.style.display = 'inline-block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteWork(id) {
    if (confirm('この記録を削除してもよろしいですか？')) {
        artWorks = artWorks.filter(w => w.id !== id);
        saveAndRender();
        if (editingId === id) resetEditMode();
    }
}
