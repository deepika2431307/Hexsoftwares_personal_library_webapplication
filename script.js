// ---- GLOBAL STATE ----
let books = [];

// borrowHistory array stores every borrow event
let borrowHistory = [];

let selectedColor = '#e8734a';
let selectedEmoji = '📚';

// this runs immediately when the page loads
function loadFromStorage() {
    const savedBooks = localStorage.getItem('myLibraryBooks');
    const savedHistory = localStorage.getItem('myBorrowHistory');

    books = savedBooks ? JSON.parse(savedBooks) : getDefaultBooks(); // use sample books if first time
    borrowHistory = savedHistory ? JSON.parse(savedHistory) : [];
}

// ---- SAVE DATA TO LOCALSTORAGE ----
function saveToStorage() {
    localStorage.setItem('myLibraryBooks', JSON.stringify(books));
    localStorage.setItem('myBorrowHistory', JSON.stringify(borrowHistory));
}

function getDefaultBooks() {
    return [
        {
            id: 'book_001',
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            category: 'fiction',
            year: 1925,
            pages: 180,
            isbn: '',
            notes: 'A tragic story about the American Dream. Really liked the symbolism.',
            status: 'finished',
            color: '#4a90d9',
            emoji: '📘',
            addedAt: new Date('2024-01-15').toISOString()
        },
        {
            id: 'book_002',
            title: 'A Brief History of Time',
            author: 'Stephen Hawking',
            category: 'science',
            year: 1988,
            pages: 212,
            isbn: '978-0553380163',
            notes: 'Mind blowing stuff about black holes and the universe.',
            status: 'reading',
            color: '#7c5cbf',
            emoji: '📓',
            addedAt: new Date('2024-02-20').toISOString()
        },
        {
            id: 'book_003',
            title: 'Atomic Habits',
            author: 'James Clear',
            category: 'self-help',
            year: 2018,
            pages: 320,
            isbn: '978-0735211292',
            notes: 'Changed how I think about building good habits.',
            status: 'available',
            color: '#7ac47f',
            emoji: '📗',
            addedAt: new Date('2024-03-05').toISOString()
        },
        {
            id: 'book_004',
            title: 'Harry Potter and the Sorcerer\'s Stone',
            author: 'J.K. Rowling',
            category: 'fantasy',
            year: 1997,
            pages: 309,
            isbn: '',
            notes: 'Classic. Everyone should read this.',
            status: 'borrowed',
            color: '#e8734a',
            emoji: '📚',
            addedAt: new Date('2024-03-10').toISOString(),
            borrowedBy: 'Priya'
        }
    ];
}

const navLinks = document.querySelectorAll('.nav-link');

navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        const sectionName = this.getAttribute('data-section');
        goToSection(sectionName);
    });
});

// function to switch visible section
function goToSection(name) {
    // remove active class from all sections
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));

    // activate the target section
    const targetSection = document.getElementById(name);
    if (targetSection) targetSection.classList.add('active');

    // activate matching nav link
    const targetLink = document.querySelector(`.nav-link[data-section="${name}"]`);
    if (targetLink) targetLink.classList.add('active');

    // if going to history section, refresh it
    if (name === 'history') renderHistory();
}

//  BOOKS GRID 
function renderBooks() {
    const grid = document.getElementById('booksGrid');
    const emptyState = document.getElementById('emptyState');

    // get filter values from the dropdowns
    const searchTerm  = document.getElementById('searchInput').value.toLowerCase().trim();
    const catFilter   = document.getElementById('categoryFilter').value;
    const statFilter  = document.getElementById('statusFilter').value;
    const sortChoice  = document.getElementById('sortBy').value;

    let filtered = [...books];

    // search filter — checks title, author, and category
    if (searchTerm) {
        filtered = filtered.filter(book =>
            book.title.toLowerCase().includes(searchTerm) ||
            book.author.toLowerCase().includes(searchTerm) ||
            book.category.toLowerCase().includes(searchTerm)
        );
    }

    // category filter
    if (catFilter !== 'all') {
        filtered = filtered.filter(book => book.category === catFilter);
    }

    // status filter
    if (statFilter !== 'all') {
        filtered = filtered.filter(book => book.status === statFilter);
    }

    // sort books based on selected option
    filtered.sort((a, b) => {
        if (sortChoice === 'newest') return new Date(b.addedAt) - new Date(a.addedAt);
        if (sortChoice === 'oldest') return new Date(a.addedAt) - new Date(b.addedAt);
        if (sortChoice === 'title')  return a.title.localeCompare(b.title);
        if (sortChoice === 'author') return a.author.localeCompare(b.author);
        return 0;
    });

    const existingCards = grid.querySelectorAll('.book-card');
    existingCards.forEach(card => card.remove());

    // show empty state if no books match
    if (filtered.length === 0) {
        emptyState.style.display = 'block';
        return;
    }
    emptyState.style.display = 'none';

    filtered.forEach(book => {
        const card = createBookCard(book);
        grid.appendChild(card);
    });

    // also update stats
    updateStats();
    updateNavCount();
}

// builds and returns a single book card element
function createBookCard(book) {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.dataset.id = book.id;

    card.addEventListener('click', () => openModal(book.id));

    card.innerHTML = `
        <!-- colored cover at top -->
        <div class="book-cover" style="background:${book.color};">
            ${book.emoji}
            <!-- action buttons that show on hover -->
            <div class="card-actions" onclick="event.stopPropagation()">
                <button class="action-btn" title="Edit" onclick="editBook('${book.id}')">✏️</button>
                <button class="action-btn" title="Delete" onclick="deleteBook('${book.id}')">🗑️</button>
            </div>
        </div>

        <!-- book details below cover -->
        <div class="book-info">
            <div class="book-title">${escapeHTML(book.title)}</div>
            <div class="book-author">${escapeHTML(book.author)}</div>
            <div class="book-category">${book.category}</div>
            <div class="book-status ${book.status}">${getStatusLabel(book.status)}</div>
        </div>
    `;

    return card;
}

function getStatusLabel(status) {
    const labels = {
        available: '✅ Available',
        borrowed:  '📤 Borrowed Out',
        reading:   '👁 Reading',
        finished:  '⭐ Finished'
    };
    return labels[status] || status;
}

function updateStats() {
    const total     = books.length;
    const available = books.filter(b => b.status === 'available').length;
    const borrowed  = books.filter(b => b.status === 'borrowed').length;
    const reading   = books.filter(b => b.status === 'reading').length;
    const finished  = books.filter(b => b.status === 'finished').length;

    document.getElementById('statTotal').textContent     = total;
    document.getElementById('statAvailable').textContent = available;
    document.getElementById('statBorrowed').textContent  = borrowed;
    document.getElementById('statReading').textContent   = reading;
    document.getElementById('statFinished').textContent  = finished;
}

function updateNavCount() {
    document.getElementById('totalBooks').textContent = `${books.length} book${books.length !== 1 ? 's' : ''}`;
}

//  SEARCH & FILTER
document.getElementById('searchInput').addEventListener('input', renderBooks);
document.getElementById('categoryFilter').addEventListener('change', renderBooks);
document.getElementById('statusFilter').addEventListener('change', renderBooks);
document.getElementById('sortBy').addEventListener('change', renderBooks);


//  ADD / EDIT BOOK FORM
document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        // remove active from all
        document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');

        selectedColor = this.getAttribute('data-color');
        selectedEmoji = this.getAttribute('data-emoji');

        // update the preview
        const preview = document.getElementById('coverPreview');
        preview.style.background = selectedColor;
        document.getElementById('coverEmoji').textContent = selectedEmoji;
    });
});

// toggle borrower name field based on status selection
document.querySelectorAll('input[name="bookStatus"]').forEach(radio => {
    radio.addEventListener('change', function() {
        const borrowerGroup = document.getElementById('borrowerGroup');
        borrowerGroup.style.display = this.value === 'borrowed' ? 'block' : 'none';
    });
});

// handle form submit
document.getElementById('bookForm').addEventListener('submit', function(e) {
    e.preventDefault(); // stop page from refreshing

    const editingId = document.getElementById('editingBookId').value;
    const status = document.querySelector('input[name="bookStatus"]:checked').value;

    // gather all form values
    const bookData = {
        title:      document.getElementById('bookTitle').value.trim(),
        author:     document.getElementById('bookAuthor').value.trim(),
        category:   document.getElementById('bookCategory').value,
        year:       parseInt(document.getElementById('bookYear').value) || null,
        pages:      parseInt(document.getElementById('bookPages').value) || null,
        notes:      document.getElementById('bookNotes').value.trim(),
        status:     status,
        color:      selectedColor,
        emoji:      selectedEmoji,
        borrowedBy: status === 'borrowed' ? document.getElementById('borrowerName').value.trim() : ''
    };

    // validation — must have title and author at minimum
    if (!bookData.title || !bookData.author || !bookData.category) {
        showToast('⚠️ Please fill in all required fields!');
        return;
    }

    if (editingId) {
        // EDIT MODE
        const index = books.findIndex(b => b.id === editingId);
        if (index !== -1) {
            const oldBook = books[index];
            if (bookData.status === 'borrowed' && oldBook.status !== 'borrowed' && bookData.borrowedBy) {
                addBorrowHistoryEntry(oldBook.id, oldBook.title, bookData.borrowedBy, oldBook.color, oldBook.emoji);
            }

            // merge old data with new data 
            books[index] = { ...oldBook, ...bookData };
            showToast('✅ Book updated successfully!');
        }
    } else {
        // ADD MODE — create new book object
        const newBook = {
            id: 'book_' + Date.now(),  // unique id using timestamp
            ...bookData,
            addedAt: new Date().toISOString()
        };

        // if borrowed from the start, log it
        if (newBook.status === 'borrowed' && newBook.borrowedBy) {
            addBorrowHistoryEntry(newBook.id, newBook.title, newBook.borrowedBy, newBook.color, newBook.emoji);
        }

        books.unshift(newBook); // add to beginning so it shows first
        showToast('📚 Book added to your library!');
    }

    saveToStorage();
    resetForm();
    renderBooks();

    goToSection('library');
});

// reset the form back to defaults
function resetForm() {
    document.getElementById('bookForm').reset();
    document.getElementById('editingBookId').value = '';
    document.getElementById('formSubmitBtn').textContent = 'Add to Library';
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('borrowerGroup').style.display = 'none';
    document.getElementById('coverPreview').style.background = '#e8734a';
    document.getElementById('coverEmoji').textContent = '📚';
    selectedColor = '#e8734a';
    selectedEmoji = '📚';

    // reset color buttons
    document.querySelectorAll('.color-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i === 0);
    });

    document.querySelector('.form-header h2').textContent = 'Add a New Book';
}

// cancel edit mode
function cancelEdit() {
    resetForm();
    goToSection('library');
}

//  EDIT & DELETE BOOKS
function editBook(id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    // switch to add form section
    goToSection('add');

    // fill in all form fields with existing data
    document.getElementById('bookTitle').value    = book.title;
    document.getElementById('bookAuthor').value   = book.author;
    document.getElementById('bookCategory').value = book.category;
    document.getElementById('bookYear').value     = book.year || '';
    document.getElementById('bookPages').value    = book.pages || '';
    document.getElementById('bookNotes').value    = book.notes || '';
    document.getElementById('editingBookId').value = book.id;

    // set the status radio
    const radioToCheck = document.querySelector(`input[name="bookStatus"][value="${book.status}"]`);
    if (radioToCheck) radioToCheck.checked = true;

    // show borrower field if needed
    if (book.status === 'borrowed') {
        document.getElementById('borrowerGroup').style.display = 'block';
        document.getElementById('borrowerName').value = book.borrowedBy || '';
    }

    // update cover preview and color selection
    selectedColor = book.color;
    selectedEmoji = book.emoji;
    document.getElementById('coverPreview').style.background = book.color;
    document.getElementById('coverEmoji').textContent = book.emoji;

    // match color button active state
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-color') === book.color);
    });

    // update form header and button text
    document.querySelector('.form-header h2').textContent = 'Edit Book';
    document.getElementById('formSubmitBtn').textContent = 'Save Changes';
    document.getElementById('cancelEditBtn').style.display = 'inline-flex';

    closeModal(); // close modal if it was open
}

function deleteBook(id) {
    if (!confirm('Are you sure you want to delete this book? This cannot be undone.')) return;

    books = books.filter(b => b.id !== id);
    saveToStorage();
    renderBooks();
    closeModal();
    showToast('🗑️ Book removed from library.');
}

//  MODAL — book detail popup
function openModal(id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    const content = document.getElementById('modalContent');
    const overlay = document.getElementById('modalOverlay');

    // build the modal HTML
    content.innerHTML = `
        <!-- cover area -->
        <div class="modal-cover" style="background:${book.color};">
            <span style="font-size:72px;">${book.emoji}</span>
        </div>

        <div class="modal-body">
            <h2 class="modal-title">${escapeHTML(book.title)}</h2>
            <p class="modal-author">by ${escapeHTML(book.author)}</p>

            <!-- detail grid -->
            <div class="modal-detail-grid">
                <div class="modal-detail-item">
                    <div class="modal-detail-label">Category</div>
                    <div class="modal-detail-value">${book.category}</div>
                </div>
                <div class="modal-detail-item">
                    <div class="modal-detail-label">Status</div>
                    <div class="modal-detail-value">
                        <span class="book-status ${book.status}">${getStatusLabel(book.status)}</span>
                    </div>
                </div>
                ${book.year ? `
                <div class="modal-detail-item">
                    <div class="modal-detail-label">Published</div>
                    <div class="modal-detail-value">${book.year}</div>
                </div>` : ''}
                ${book.pages ? `
                <div class="modal-detail-item">
                    <div class="modal-detail-label">Pages</div>
                    <div class="modal-detail-value">${book.pages}</div>
                </div>` : ''}
                ${book.isbn ? `
                <div class="modal-detail-item">
                    <div class="modal-detail-label">ISBN</div>
                    <div class="modal-detail-value" style="font-size:12px;">${book.isbn}</div>
                </div>` : ''}
                ${book.status === 'borrowed' && book.borrowedBy ? `
                <div class="modal-detail-item">
                    <div class="modal-detail-label">Borrowed By</div>
                    <div class="modal-detail-value">${escapeHTML(book.borrowedBy)}</div>
                </div>` : ''}
                <div class="modal-detail-item">
                    <div class="modal-detail-label">Added On</div>
                    <div class="modal-detail-value">${formatDate(book.addedAt)}</div>
                </div>
            </div>

            <!-- notes section if any -->
            ${book.notes ? `<div class="modal-notes">"${escapeHTML(book.notes)}"</div>` : ''}

            <!-- action buttons -->
            <div class="modal-actions">
                <button class="modal-btn edit" onclick="editBook('${book.id}')">✏️ Edit</button>
                ${book.status !== 'borrowed' ? `<button class="modal-btn" onclick="quickBorrow('${book.id}')">📤 Lend Out</button>` : ''}
                ${book.status === 'borrowed' ? `<button class="modal-btn" onclick="markReturned('${book.id}')">📥 Mark Returned</button>` : ''}
                <button class="modal-btn danger" onclick="deleteBook('${book.id}')">🗑️ Delete</button>
            </div>
        </div>
    `;

    overlay.style.display = 'flex';
}

function closeModal() {
    document.getElementById('modalOverlay').style.display = 'none';
}
document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('modalOverlay').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
});

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeModal();
});

// quick action: lend a book out from the modal
function quickBorrow(id) {
    const borrowerName = prompt('Who is borrowing this book?');
    if (!borrowerName || !borrowerName.trim()) return;

    const book = books.find(b => b.id === id);
    if (!book) return;

    book.status = 'borrowed';
    book.borrowedBy = borrowerName.trim();

    addBorrowHistoryEntry(book.id, book.title, book.borrowedBy, book.color, book.emoji);

    saveToStorage();
    renderBooks();
    openModal(id); // re-open to show updated info
    showToast(`📤 Lent to ${borrowerName.trim()}!`);
}

// mark a borrowed book as returned
function markReturned(id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    book.status = 'available';
    const returnedFrom = book.borrowedBy;
    book.borrowedBy = '';

    // find the latest borrow entry
    const histEntry = borrowHistory.slice().reverse().find(
        h => h.bookId === id && !h.returnedAt
    );
    if (histEntry) {
        histEntry.returnedAt = new Date().toISOString();
    }

    saveToStorage();
    renderBooks();
    openModal(id);
    showToast(`📥 Returned from ${returnedFrom || 'borrower'}!`);
}
//  BORROWING HISTORY
function addBorrowHistoryEntry(bookId, bookTitle, borrowerName, color, emoji) {
    const entry = {
        id:         'hist_' + Date.now(),
        bookId:     bookId,
        bookTitle:  bookTitle,
        borrowedBy: borrowerName,
        borrowedAt: new Date().toISOString(),
        returnedAt: null,
        color:      color,
        emoji:      emoji
    };
    borrowHistory.unshift(entry); // newest first
}

// renders the history list in the history section
function renderHistory() {
    const list = document.getElementById('historyList');
    const emptyHistory = document.getElementById('emptyHistory');

    // clear existing entries
    const existing = list.querySelectorAll('.history-entry');
    existing.forEach(el => el.remove());

    if (borrowHistory.length === 0) {
        emptyHistory.style.display = 'block';
        document.getElementById('historyTotal').textContent = '0';
        document.getElementById('historyActive').textContent = '0';
        document.getElementById('historyReturned').textContent = '0';
        return;
    }
    emptyHistory.style.display = 'none';
    // update history stats
    const activeCount   = borrowHistory.filter(h => !h.returnedAt).length;
    const returnedCount = borrowHistory.filter(h => h.returnedAt).length;
    document.getElementById('historyTotal').textContent    = borrowHistory.length;
    document.getElementById('historyActive').textContent   = activeCount;
    document.getElementById('historyReturned').textContent = returnedCount;

    // build each row
    borrowHistory.forEach(entry => {
        const row = document.createElement('div');
        row.className = 'history-entry';
        const isReturned = Boolean(entry.returnedAt);
        row.innerHTML = `
            <!-- colored dot showing the book's cover color -->
            <div class="history-dot" style="background:${entry.color};">${entry.emoji}</div>
            <div class="history-text">
                <div class="history-book-title">${escapeHTML(entry.bookTitle)}</div>
                <div class="history-detail">
                    Borrowed by <strong>${escapeHTML(entry.borrowedBy)}</strong>
                    on ${formatDate(entry.borrowedAt)}
                    ${isReturned ? ` &mdash; Returned ${formatDate(entry.returnedAt)}` : ''}
                </div>
            </div>
            <!-- badge showing if it's still out or returned -->
            <span class="history-badge ${isReturned ? 'returned' : 'out'}">
                ${isReturned ? '✅ Returned' : '📤 Out'}
            </span>
            <!-- button to mark as returned (only for active borrows) -->
            ${!isReturned ? `
            <button class="return-btn" onclick="markReturnedFromHistory('${entry.id}')">
                Mark Returned
            </button>` : ''}
        `;
list.appendChild(row);
    });
}

// mark returned from history section directly
function markReturnedFromHistory(histId) {
    const entry = borrowHistory.find(h => h.id === histId);
    if (!entry) return;
entry.returnedAt = new Date().toISOString();
    const book = books.find(b => b.id === entry.bookId);
    if (book && book.status === 'borrowed') {
        book.status = 'available';
        book.borrowedBy = '';
    }
 saveToStorage();
    renderHistory(); // re-render history
    renderBooks();   // update books grid too
    showToast('📥 Marked as returned!');
}
//  UTILITY FUNCTIONS
function formatDate(isoString) {
    if (!isoString) return 'Unknown';
    const date = new Date(isoString);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// escape HTML special characters to prevent XSS
function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// show a toast notification message at the bottom
let toastTimer = null;
function showToast(message) {
    const toast = document.getElementById('toast');
    document.getElementById('toastMsg').textContent = message;
    toast.classList.add('show');

    // automatically hide after 2.5 seconds
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}
function init() {
    loadFromStorage();
    renderBooks();
    updateStats();
    updateNavCount();
}

// start the app!
init();