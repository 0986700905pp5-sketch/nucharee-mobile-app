/**
 * app.js
 * แกนหลักการทำงานของระบบจัดการห้องสมุดขนาดเล็ก (Frontend Application Logic)
 * พัฒนาด้วย Vanilla JavaScript (ไม่ใช้ React / Framework)
 * ข้อมูลทั้งหมดจำลองในหน่วยความจำ (In-memory Mock Data) ยังไม่มี Backend
 */

document.addEventListener('DOMContentLoaded', function () {
  // --------------------------------------------------------------------------
  // Application State
  // --------------------------------------------------------------------------
  const state = {
    currentView: 'search', // 'login' | 'search' | 'borrow' | 'return' | 'history' | 'overdue' | 'reports' | 'books' | 'members'
    currentUser: {
      role: 'staff', // เริ่มต้นเป็นเจ้าหน้าที่เพื่อความสะดวกในการทดสอบฟังก์ชันครบถ้วน
      name: 'วิภาวรรณ (เจ้าหน้าที่ห้องสมุด)',
      memberId: null
    },
    borrowSession: {
      selectedMember: null,
      selectedBook: null,
      borrowDate: new Date().toISOString().split('T')[0],
      dueDate: getFutureDate(7) // สมมติฐาน: ยืมได้ 7 วัน
    },
    editingBookId: null,
    editingMemberId: null
  };

  // Helper คำนวณวันที่ล่วงหน้า
  function getFutureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const roleSelect = document.getElementById('roleSelect');
  const roleDisplayBadge = document.getElementById('roleDisplayBadge');
  const toastEl = document.getElementById('toastMsg');
  const modalOverlay = document.getElementById('modalOverlay');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const modalFooter = document.getElementById('modalFooter');

  // Navigation Items
  const navTabs = document.querySelectorAll('.nav-tab-btn, .sidebar-link');
  const viewPanels = document.querySelectorAll('.view-panel');

  // --------------------------------------------------------------------------
  // Navigation & Role Management
  // --------------------------------------------------------------------------
  function navigateTo(viewId) {
    state.currentView = viewId;

    // ซ่อนทุก view และแสดงเฉพาะ view ที่เลือก
    viewPanels.forEach(panel => {
      panel.classList.toggle('active', panel.id === `view-${viewId}`);
    });

    // อัปเดตสถานะปุ่มเมนู
    navTabs.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });

    // เรียกฟังก์ชันเรนเดอร์ข้อมูลเฉพาะของหน้านั้น
    switch (viewId) {
      case 'search':
        renderBooksList();
        break;
      case 'borrow':
        initBorrowScreen();
        break;
      case 'return':
        renderReturnScreen();
        break;
      case 'history':
        renderHistoryScreen();
        break;
      case 'overdue':
        renderOverdueScreen();
        break;
      case 'reports':
        renderReportsScreen();
        break;
      case 'books':
        renderManageBooks();
        break;
      case 'members':
        renderManageMembers();
        break;
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRoleChange(newRole) {
    state.currentUser.role = newRole;

    if (newRole === 'member') {
      state.currentUser.name = 'นุชรี รักการอ่าน';
      state.currentUser.memberId = 'M002';
    } else if (newRole === 'staff') {
      state.currentUser.name = 'วิภาวรรณ (เจ้าหน้าที่)';
      state.currentUser.memberId = null;
    } else if (newRole === 'admin') {
      state.currentUser.name = 'สมเกียรติ (ผู้ดูแลระบบ)';
      state.currentUser.memberId = null;
    } else {
      state.currentUser.name = 'บุคคลทั่วไป (ไม่ได้เข้าสู่ระบบ)';
      state.currentUser.memberId = null;
    }

    if (roleDisplayBadge) {
      roleDisplayBadge.textContent = state.currentUser.name;
    }

    // อัปเดตการแสดงผลเมนูตามสิทธิ์ (Access Control)
    updateMenuVisibilityByRole(newRole);

    showToast(`สลับบทบาทเป็น: ${state.currentUser.name} (โหมดจำลอง UI)`);

    // หากอยู่หน้าจอที่ไม่มีสิทธิ์ ให้ย้ายไปหน้าค้นหาหนังสือ
    if (newRole === 'member' && ['borrow', 'return', 'overdue', 'reports', 'books', 'members'].includes(state.currentView)) {
      navigateTo('history');
    } else if (newRole === 'public' && state.currentView !== 'login') {
      navigateTo('search');
    } else {
      navigateTo(state.currentView);
    }
  }

  function updateMenuVisibilityByRole(role) {
    document.querySelectorAll('[data-role-required]').forEach(el => {
      const required = el.dataset.roleRequired.split(',');
      if (required.includes(role)) {
        el.style.display = '';
      } else {
        el.style.display = 'none';
      }
    });
  }

  // --------------------------------------------------------------------------
  // Toast & Disclaimer Modal
  // --------------------------------------------------------------------------
  function showToast(message, duration = 3500) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    setTimeout(() => {
      toastEl.classList.remove('show');
    }, duration);
  }

  function openModal(title, bodyHtml, footerHtml) {
    modalTitle.innerHTML = title;
    modalBody.innerHTML = bodyHtml;
    modalFooter.innerHTML = footerHtml || '<button class="btn btn-secondary" onclick="closeAppModal()">ปิด</button>';
    modalOverlay.classList.add('open');
  }

  window.closeAppModal = function () {
    modalOverlay.classList.remove('open');
  };

  // --------------------------------------------------------------------------
  // Screen B & C: ค้นหาหนังสือ และดูรายละเอียด
  // --------------------------------------------------------------------------
  function renderBooksList() {
    const container = document.getElementById('booksListContainer');
    if (!container) return;

    const keyword = (document.getElementById('searchBookInput')?.value || '').trim().toLowerCase();
    const selectedCategory = document.getElementById('categoryFilter')?.value || '';
    const selectedStatus = document.getElementById('statusFilter')?.value || '';

    const filtered = window.LibraryData.books.filter(b => {
      const matchKey = b.title.toLowerCase().includes(keyword) || 
                       b.author.toLowerCase().includes(keyword) || 
                       b.isbn.includes(keyword);
      const matchCat = !selectedCategory || b.category === selectedCategory;
      const matchStatus = !selectedStatus || b.status === selectedStatus;
      return matchKey && matchCat && matchStatus;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align: center; color: var(--text-muted); padding: 32px 16px;">
          <p style="font-size: 24px; margin-bottom: 8px;">🔍</p>
          <p><strong>ไม่พบข้อมูลหนังสือที่ตรงกับเงื่อนไขการค้นหา</strong></p>
          <p style="font-size: 13px;">ลองปรับคำค้นหาหรือเปลี่ยนตัวกรองหมวดหมู่</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="books-grid">
        ${filtered.map(book => `
          <div class="book-card" onclick="showBookDetailModal('${book.id}')" style="cursor: pointer;">
            <div class="book-cover" style="background-color: ${book.coverColor || '#2563eb'};">
              📖
            </div>
            <div class="book-details">
              <div>
                <div class="book-title">${escapeHtml(book.title)}</div>
                <div class="book-meta">ผู้แต่ง: ${escapeHtml(book.author)}</div>
                <div class="book-meta">หมวดหมู่: <span style="color: var(--primary);">${escapeHtml(book.category)}</span></div>
              </div>
              <div class="book-status-row">
                <span class="badge ${book.status === 'available' ? 'badge-available' : 'badge-borrowed'}">
                  ${book.status === 'available' ? `● พร้อมให้ยืม (ว่าง ${book.availableCopies}/${book.totalCopies})` : '● ถูกยืมหมดแล้ว'}
                </span>
                <span style="font-size: 12px; color: var(--primary); font-weight: 600;">ดูข้อมูล ❯</span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  window.showBookDetailModal = function (bookId) {
    const book = window.LibraryData.books.find(b => b.id === bookId);
    if (!book) return;

    const title = `รายละเอียดหนังสือ`;
    const body = `
      <div style="display: flex; gap: 16px; flex-direction: column;">
        <div style="display: flex; gap: 16px; align-items: flex-start;">
          <div class="book-cover" style="width: 80px; height: 110px; background-color: ${book.coverColor || '#2563eb'}; font-size: 28px;">
            📖
          </div>
          <div>
            <h3 style="font-size: 17px; margin-bottom: 6px;">${escapeHtml(book.title)}</h3>
            <p style="font-size: 13.5px; color: var(--text-muted); margin-bottom: 4px;"><strong>ผู้แต่ง:</strong> ${escapeHtml(book.author)}</p>
            <p style="font-size: 13.5px; color: var(--text-muted); margin-bottom: 4px;"><strong>หมวดหมู่:</strong> ${escapeHtml(book.category)}</p>
            <p style="font-size: 13.5px; color: var(--text-muted);"><strong>ISBN:</strong> ${escapeHtml(book.isbn)}</p>
          </div>
        </div>
        <div style="background: #f8fafc; padding: 12px; border-radius: var(--radius-sm); font-size: 13px;">
          <strong>เรื่องย่อ / รายละเอียด:</strong>
          <p style="margin-top: 4px; color: var(--text-main);">${escapeHtml(book.description || 'ไม่มีข้อมูลเรื่องย่อ')}</p>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-color); padding-top: 12px;">
          <div>
            <span style="font-size: 13px; color: var(--text-muted);">จำนวนทั้งหมด:</span> <strong>${book.totalCopies} เล่ม</strong>
            <span style="margin: 0 6px;">|</span>
            <span style="font-size: 13px; color: var(--text-muted);">คงเหลือ:</span> <strong>${book.availableCopies} เล่ม</strong>
          </div>
          <span class="badge ${book.status === 'available' ? 'badge-available' : 'badge-borrowed'}">
            ${book.status === 'available' ? 'พร้อมให้ยืม' : 'ถูกยืมหมด'}
          </span>
        </div>
      </div>
    `;

    let footer = `<button class="btn btn-secondary" onclick="closeAppModal()">ปิดหน้าต่าง</button>`;
    if (state.currentUser.role === 'staff' && book.status === 'available') {
      footer += `
        <button class="btn btn-primary" onclick="startBorrowWithBook('${book.id}')">
          ทำรายการยืมเล่มนี้
        </button>
      `;
    }

    openModal(title, body, footer);
  };

  window.startBorrowWithBook = function (bookId) {
    closeAppModal();
    const book = window.LibraryData.books.find(b => b.id === bookId);
    if (book) {
      state.borrowSession.selectedBook = book;
    }
    navigateTo('borrow');
  };

  // --------------------------------------------------------------------------
  // Screen D & E: บันทึกการยืมหนังสือ (Flow เจ้าหน้าที่ พร้อม Form Validation)
  // --------------------------------------------------------------------------
  function initBorrowScreen() {
    renderBorrowMemberList();
    renderBorrowBookList();
    updateBorrowSummaryBox();

    // Default dates
    const borrowDateInput = document.getElementById('borrowDateInput');
    const dueDateInput = document.getElementById('dueDateInput');
    if (borrowDateInput && !borrowDateInput.value) {
      borrowDateInput.value = state.borrowSession.borrowDate;
    }
    if (dueDateInput && !dueDateInput.value) {
      dueDateInput.value = state.borrowSession.dueDate;
    }
  }

  function renderBorrowMemberList() {
    const select = document.getElementById('borrowMemberSelect');
    if (!select) return;

    select.innerHTML = `<option value="">-- กรุณาเลือกสมาชิกผู้ขอยืม --</option>` + 
      window.LibraryData.members.map(m => {
        const activeLoans = window.LibraryData.loans.filter(l => l.memberId === m.id && (l.status === 'borrowed' || l.status === 'overdue')).length;
        const statusNote = m.status === 'suspended' ? ' (ระงับสิทธิ์)' : ` (ยืมอยู่ ${activeLoans}/${m.maxQuota})`;
        return `<option value="${m.id}" ${state.borrowSession.selectedMember?.id === m.id ? 'selected' : ''}>
          ${m.id} - ${m.name}${statusNote}
        </option>`;
      }).join('');
  }

  function renderBorrowBookList() {
    const select = document.getElementById('borrowBookSelect');
    if (!select) return;

    select.innerHTML = `<option value="">-- กรุณาเลือกหนังสือที่ต้องการยืม --</option>` +
      window.LibraryData.books.map(b => {
        const availNote = b.availableCopies > 0 ? ` [ว่าง ${b.availableCopies} เล่ม]` : ` [หมด/ถูกยืม]`;
        return `<option value="${b.id}" ${state.borrowSession.selectedBook?.id === b.id ? 'selected' : ''} ${b.availableCopies === 0 ? 'disabled' : ''}>
          ${b.id}: ${b.title}${availNote}
        </option>`;
      }).join('');
  }

  window.onBorrowMemberSelectChange = function (val) {
    const member = window.LibraryData.members.find(m => m.id === val);
    state.borrowSession.selectedMember = member || null;
    updateBorrowSummaryBox();
  };

  window.onBorrowBookSelectChange = function (val) {
    const book = window.LibraryData.books.find(b => b.id === val);
    state.borrowSession.selectedBook = book || null;
    updateBorrowSummaryBox();
  };

  function updateBorrowSummaryBox() {
    const summaryBox = document.getElementById('borrowVerificationBox');
    if (!summaryBox) return;

    const m = state.borrowSession.selectedMember;
    const b = state.borrowSession.selectedBook;
    const bDate = document.getElementById('borrowDateInput')?.value;
    const dDate = document.getElementById('dueDateInput')?.value;

    if (!m && !b) {
      summaryBox.className = 'step-result-box';
      summaryBox.innerHTML = 'กรุณาเลือกสมาชิกและหนังสือเพื่อเริ่มการตรวจสอบสิทธิ์ตาม Flow';
      return;
    }

    const valResult = FormValidator.validateBorrowing(m, b, bDate, dDate);

    if (valResult.isValid) {
      summaryBox.className = 'step-result-box success';
      summaryBox.innerHTML = `
        <div style="color: #166534; font-weight: 700; margin-bottom: 4px;">✓ ผ่านการตรวจสอบสิทธิ์</div>
        <div>สมาชิก: <strong>${escapeHtml(m.name)}</strong> (${m.id}) สามารถยืมได้</div>
        <div>หนังสือ: <strong>${escapeHtml(b.title)}</strong> (พร้อมให้ยืม)</div>
        <div style="font-size: 12.5px; color: var(--text-muted); margin-top: 4px;">
          กำหนดส่งคืน: <strong>${dDate}</strong> (ระยะเวลา 7 วัน)
        </div>
      `;
    } else {
      summaryBox.className = 'step-result-box danger';
      summaryBox.innerHTML = `
        <div style="color: #991b1b; font-weight: 700; margin-bottom: 4px;">✕ ไม่ผ่านเงื่อนไขการยืม</div>
        <ul style="padding-left: 18px; margin: 0; color: #991b1b;">
          ${valResult.errors.map(err => `<li>${err}</li>`).join('')}
        </ul>
      `;
    }
  }

  // ยืนยันการยืม (Screen E) พร้อมคำเตือนชัดเจนว่าจำลองใน Frontend (ไม่มี Backend)
  window.submitBorrowForm = function () {
    const m = state.borrowSession.selectedMember;
    const b = state.borrowSession.selectedBook;
    const bDate = document.getElementById('borrowDateInput')?.value;
    const dDate = document.getElementById('dueDateInput')?.value;

    const validation = FormValidator.validateBorrowing(m, b, bDate, dDate);
    if (!validation.isValid) {
      alert(`ไม่สามารถทำรายการได้เนื่องจาก:\n- ${validation.errors.join('\n- ')}`);
      return;
    }

    // Modal ตรวจสอบยืนยัน (Screen E)
    const title = `ตรวจสอบและยืนยันการยืมหนังสือ`;
    const body = `
      <div style="font-size: 14px; line-height: 1.6;">
        <div class="card" style="background: #f8fafc; border-left: 4px solid var(--primary); margin-bottom: 12px;">
          <div><strong>ผู้ขอยืม:</strong> ${escapeHtml(m.name)} (รหัส: ${m.id})</div>
          <div><strong>หนังสือ:</strong> ${escapeHtml(b.title)}</div>
          <div><strong>วันที่เริ่มยืม:</strong> ${bDate}</div>
          <div><strong>วันกำหนดคืน:</strong> ${dDate}</div>
        </div>
        <div style="background: #fffbeb; border: 1px solid #fde68a; padding: 10px; border-radius: 6px; font-size: 12.5px; color: #92400e;">
          ⚠️ <strong>คำเตือนข้อกำหนด:</strong> ขณะนี้เป็น <strong>โหมดจำลอง Frontend (ไม่มี Backend & Database)</strong>
          การกดยืนยันจะอัปเดตเฉพาะ Mock Data ในหน่วยความจำชั่วคราวของเบราว์เซอร์เท่านั้น ไม่ได้บันทึกลงระบบฐานข้อมูลจริง
        </div>
      </div>
    `;

    const footer = `
      <button class="btn btn-secondary" onclick="closeAppModal()">ยกเลิก / แก้ไข</button>
      <button class="btn btn-primary" onclick="confirmSimulatedBorrow()">
        ยืนยันทำรายการ (จำลองผลลัพธ์)
      </button>
    `;

    openModal(title, body, footer);
  };

  window.confirmSimulatedBorrow = function () {
    const borrowForm = document.getElementById('borrowForm');
    if (borrowForm) {
      borrowForm.submit();
    }
  };

  // --------------------------------------------------------------------------
  // Screen F: บันทึกการคืนหนังสือ (Flow เจ้าหน้าที่)
  // --------------------------------------------------------------------------
  function renderReturnScreen() {
    const container = document.getElementById('returnLoansList');
    if (!container) return;

    const activeLoans = window.LibraryData.loans.filter(l => l.status === 'borrowed' || l.status === 'overdue');

    if (activeLoans.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align: center; color: var(--text-muted); padding: 32px 16px;">
          <p style="font-size: 24px; margin-bottom: 6px;">🎉</p>
          <p><strong>ไม่มีรายการหนังสือที่รอส่งคืนในขณะนี้</strong></p>
          <p style="font-size: 13px;">หนังสือทุกเล่มถูกคืนครบถ้วน หรืออยู่ในสถานะพร้อมใช้งาน</p>
        </div>
      `;
      return;
    }

    container.innerHTML = activeLoans.map(loan => {
      const isOverdue = loan.status === 'overdue';
      return `
        <div class="card" style="margin-bottom: 12px; border-left: 4px solid ${isOverdue ? '#ef4444' : 'var(--primary)'};">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
            <div>
              <div style="font-weight: 700; font-size: 15px;">${escapeHtml(loan.bookTitle)}</div>
              <div style="font-size: 13px; color: var(--text-muted); margin-top: 2px;">
                ผู้ยืม: <strong>${escapeHtml(loan.memberName)}</strong> (รหัส: ${loan.memberId})
              </div>
              <div style="font-size: 12.5px; margin-top: 4px;">
                <span>วันที่ยืม: ${loan.borrowDate}</span> | 
                <span>กำหนดคืน: <strong>${loan.dueDate}</strong></span>
              </div>
            </div>
            <span class="badge ${isOverdue ? 'badge-overdue' : 'badge-borrowed'}">
              ${isOverdue ? '● เกินกำหนด' : '● กำลังยืม'}
            </span>
          </div>
          <div style="margin-top: 12px; display: flex; justify-content: flex-end;">
            <button class="btn btn-primary btn-sm" onclick="promptConfirmReturn('${loan.id}')">
              บันทึกการส่งคืน
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  window.promptConfirmReturn = function (loanId) {
    const loan = window.LibraryData.loans.find(l => l.id === loanId);
    if (!loan) return;

    const returnToday = new Date().toISOString().split('T')[0];

    const title = `บันทึกการคืนหนังสือ`;
    const body = `
      <div style="font-size: 14px; line-height: 1.6;">
        <p>ยืนยันการรับคืนหนังสือรายการนี้:</p>
        <div class="card" style="background: #f8fafc; margin: 10px 0;">
          <div><strong>หนังสือ:</strong> ${escapeHtml(loan.bookTitle)}</div>
          <div><strong>สมาชิก:</strong> ${escapeHtml(loan.memberName)}</div>
          <div><strong>วันที่ส่งคืนจริง:</strong> ${returnToday}</div>
        </div>
        <p style="font-size: 12.5px; color: #166534;">
          เมื่อยืนยัน ระบบจำลองจะปรับสถานะหนังสือเป็น <strong>"พร้อมให้ยืม"</strong> ทันที
        </p>
        <div style="background: #fffbeb; border: 1px solid #fde68a; padding: 8px; border-radius: 4px; font-size: 11.5px; color: #92400e; margin-top: 8px;">
          ⚠️ <strong>โหมดจำลอง Frontend:</strong> อัปเดตเฉพาะข้อมูลในหน่วยความจำเบราว์เซอร์ (ไม่มี Backend จริง)
        </div>
      </div>
    `;

    const footer = `
      <button class="btn btn-secondary" onclick="closeAppModal()">ยกเลิก</button>
      <button class="btn btn-primary" onclick="confirmSimulatedReturn('${loan.id}', '${returnToday}')">
        ยืนยันการคืน (จำลอง)
      </button>
    `;

    openModal(title, body, footer);
  };

  window.confirmSimulatedReturn = function (loanId, returnDate) {
    const loan = window.LibraryData.loans.find(l => l.id === loanId);
    if (loan) {
      loan.status = 'returned';
      loan.returnDate = returnDate;

      // คืนจำนวนเล่มหนังสือกลับเข้าสต็อก
      const book = window.LibraryData.books.find(b => b.id === loan.bookId);
      if (book) {
        book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
        book.status = 'available';
      }
    }

    closeAppModal();
    showToast(`[จำลองผลลัพธ์] บันทึกการคืนหนังสือเรียบร้อย และปรับสถานะเป็นพร้อมให้ยืม (ไม่มี Backend)`, 4000);
    renderReturnScreen();
  };

  // --------------------------------------------------------------------------
  // Screen G: ประวัติการยืมของฉัน (สมาชิก - แสดงเฉพาะของตนเอง)
  // --------------------------------------------------------------------------
  function renderHistoryScreen() {
    const container = document.getElementById('historyListContainer');
    if (!container) return;

    // กรองประวัติตามผู้ใช้ปัจจุบัน (ถ้าเป็นสมาชิกแสดงเฉพาะของตนเอง ตามเกณฑ์ NFR ความปลอดภัย)
    const currentMemberId = state.currentUser.role === 'member' ? state.currentUser.memberId : null;
    const filterStatus = document.getElementById('historyFilterStatus')?.value || '';

    const myLoans = window.LibraryData.loans.filter(l => {
      const matchMember = currentMemberId ? l.memberId === currentMemberId : true;
      const matchStatus = !filterStatus || l.status === filterStatus;
      return matchMember && matchStatus;
    });

    const infoNotice = document.getElementById('historyMemberNotice');
    if (infoNotice) {
      if (state.currentUser.role === 'member') {
        infoNotice.textContent = `แสดงประวัติเฉพาะของคุณ: ${state.currentUser.name} (${state.currentUser.memberId})`;
      } else {
        infoNotice.textContent = `แสดงประวัติการยืม-คืนทั้งหมดในระบบ (โหมดเจ้าหน้าที่/ผู้ดูแล)`;
      }
    }

    if (myLoans.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align: center; color: var(--text-muted); padding: 32px 16px;">
          <p>ไม่มีประวัติการยืมหนังสือตามเงื่อนไขที่เลือก</p>
        </div>
      `;
      return;
    }

    container.innerHTML = myLoans.map(l => {
      let badgeClass = 'badge-borrowed';
      let statusText = 'กำลังยืม';
      if (l.status === 'returned') {
        badgeClass = 'badge-returned';
        statusText = 'คืนเรียบร้อยแล้ว';
      } else if (l.status === 'overdue') {
        badgeClass = 'badge-overdue';
        statusText = 'เกินกำหนดส่ง';
      }

      return `
        <div class="card" style="margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
            <div style="font-weight: 700; font-size: 15px;">${escapeHtml(l.bookTitle)}</div>
            <span class="badge ${badgeClass}">● ${statusText}</span>
          </div>
          <div style="font-size: 12.5px; color: var(--text-muted); margin-top: 6px;">
            <div>ยืมวันที่: ${l.borrowDate} | กำหนดคืน: <strong>${l.dueDate}</strong></div>
            ${l.returnDate ? `<div style="color: #3730a3; margin-top: 2px;">วันที่ส่งคืนจริง: ${l.returnDate}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  // --------------------------------------------------------------------------
  // Screen H: หนังสือเกินกำหนด (เจ้าหน้าที่)
  // --------------------------------------------------------------------------
  function renderOverdueScreen() {
    const container = document.getElementById('overdueListContainer');
    if (!container) return;

    // คำนวณวันเกินกำหนด (อิงกับวันที่ปัจจุบัน 2026-11-16)
    const today = new Date('2026-11-16');
    const overdueLoans = window.LibraryData.loans.filter(l => {
      if (l.status === 'overdue') return true;
      if (l.status === 'borrowed' && new Date(l.dueDate) < today) {
        l.status = 'overdue';
        return true;
      }
      return false;
    });

    if (overdueLoans.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align: center; color: var(--text-muted); padding: 32px 16px;">
          <p style="font-size: 24px; margin-bottom: 6px;">✨</p>
          <p><strong>ไม่มีรายการหนังสือเกินกำหนดส่งคืน</strong></p>
          <p style="font-size: 13px;">สมาชิกทุกคนส่งคืนหนังสือตรงตามกำหนดเวลา</p>
        </div>
      `;
      return;
    }

    container.innerHTML = overdueLoans.map(l => {
      const due = new Date(l.dueDate);
      const diffTime = Math.abs(today - due);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return `
        <div class="card" style="margin-bottom: 12px; border-left: 4px solid #ef4444;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
            <div>
              <div style="font-weight: 700; font-size: 15px;">${escapeHtml(l.bookTitle)}</div>
              <div style="font-size: 13px; color: var(--text-muted); margin-top: 2px;">
                สมาชิก: <strong>${escapeHtml(l.memberName)}</strong> (รหัส: ${l.memberId})
              </div>
              <div style="font-size: 12.5px; margin-top: 4px;">
                <span>วันกำหนดคืน: <strong>${l.dueDate}</strong></span>
              </div>
            </div>
            <span class="badge badge-overdue">
              เกินกำหนดแล้ว ${diffDays} วัน
            </span>
          </div>
          <div style="margin-top: 10px; display: flex; justify-content: flex-end; gap: 8px;">
            <button class="btn btn-outline btn-sm" onclick="showContactMemberModal('${l.memberId}')">
              ข้อมูลติดต่อสมาชิก
            </button>
            <button class="btn btn-primary btn-sm" onclick="promptConfirmReturn('${l.id}')">
              รับคืนหนังสือ
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  window.showContactMemberModal = function (memberId) {
    const member = window.LibraryData.members.find(m => m.id === memberId);
    if (!member) return;

    const title = `ข้อมูลติดต่อสมาชิก`;
    const body = `
      <div style="font-size: 14px; line-height: 1.6;">
        <p><strong>ชื่อ-นามสกุล:</strong> ${escapeHtml(member.name)}</p>
        <p><strong>รหัสสมาชิก:</strong> ${escapeHtml(member.id)}</p>
        <p><strong>อีเมล:</strong> <a href="mailto:${member.email}">${escapeHtml(member.email)}</a></p>
        <p><strong>เบอร์โทรศัพท์:</strong> <a href="tel:${member.phone}">${escapeHtml(member.phone)}</a></p>
      </div>
    `;
    openModal(title, body, `<button class="btn btn-secondary" onclick="closeAppModal()">ปิด</button>`);
  };

  // --------------------------------------------------------------------------
  // Screen I: รายงานสรุป (เจ้าหน้าที่)
  // --------------------------------------------------------------------------
  function renderReportsScreen() {
    const totalBooks = window.LibraryData.books.reduce((acc, b) => acc + b.totalCopies, 0);
    const activeBorrowed = window.LibraryData.loans.filter(l => l.status === 'borrowed' || l.status === 'overdue').length;
    const overdueCount = window.LibraryData.loans.filter(l => l.status === 'overdue').length;
    const totalMembers = window.LibraryData.members.length;

    // อัปเดตตัวเลขการ์ดสรุป
    const elTotalBooks = document.getElementById('reportTotalBooks');
    const elActiveLoans = document.getElementById('reportActiveLoans');
    const elOverdueLoans = document.getElementById('reportOverdueLoans');
    const elTotalMembers = document.getElementById('reportTotalMembers');

    if (elTotalBooks) elTotalBooks.textContent = totalBooks;
    if (elActiveLoans) elActiveLoans.textContent = activeBorrowed;
    if (elOverdueLoans) elOverdueLoans.textContent = overdueCount;
    if (elTotalMembers) elTotalMembers.textContent = totalMembers;

    // คำนวณสถิติหมวดหมู่หนังสือ
    const catMap = {};
    window.LibraryData.books.forEach(b => {
      catMap[b.category] = (catMap[b.category] || 0) + b.totalCopies;
    });

    const chartContainer = document.getElementById('categoryChartContainer');
    if (chartContainer) {
      chartContainer.innerHTML = Object.entries(catMap).map(([cat, count]) => {
        const percent = Math.round((count / totalBooks) * 100);
        return `
          <div class="chart-row">
            <div style="display: flex; justify-content: space-between; font-weight: 500;">
              <span>${cat}</span>
              <span>${count} เล่ม (${percent}%)</span>
            </div>
            <div class="chart-bar-bg">
              <div class="chart-bar-fill" style="width: ${percent}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // --------------------------------------------------------------------------
  // Screen J: จัดการหนังสือ และ จัดการสมาชิก (เจ้าหน้าที่ / ผู้ดูแล)
  // --------------------------------------------------------------------------
  function renderManageBooks() {
    const container = document.getElementById('manageBooksList');
    if (!container) return;

    container.innerHTML = window.LibraryData.books.map(b => `
      <div class="card" style="margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
          <div>
            <div style="font-weight: 700; font-size: 15px;">${escapeHtml(b.title)}</div>
            <div style="font-size: 12.5px; color: var(--text-muted); margin-top: 2px;">
              รหัส: <strong>${b.id}</strong> | หมวดหมู่: ${escapeHtml(b.category)} | ผู้แต่ง: ${escapeHtml(b.author)}
            </div>
            <div style="font-size: 12.5px; margin-top: 2px;">
              ทั้งหมด ${b.totalCopies} เล่ม (ว่าง ${b.availableCopies} เล่ม)
            </div>
          </div>
          <span class="badge ${b.status === 'available' ? 'badge-available' : 'badge-borrowed'}">
            ${b.status === 'available' ? 'พร้อมยืม' : 'ถูกยืม'}
          </span>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px;">
          <button class="btn btn-outline btn-sm" onclick="openEditBookModal('${b.id}')">แก้ไข</button>
          <button class="btn btn-danger btn-sm" onclick="promptDeleteBook('${b.id}')">ลบ</button>
        </div>
      </div>
    `).join('');
  }

  window.openAddBookModal = function () {
    state.editingBookId = null;
    showBookFormModal('เพิ่มข้อมูลหนังสือใหม่', {
      id: `B00${window.LibraryData.books.length + 1}`,
      title: '',
      author: '',
      category: 'เทคโนโลยี',
      totalCopies: 1,
      isbn: '',
      description: ''
    });
  };

  window.openEditBookModal = function (bookId) {
    const book = window.LibraryData.books.find(b => b.id === bookId);
    if (!book) return;
    state.editingBookId = bookId;
    showBookFormModal(`แก้ไขข้อมูลหนังสือ (${book.id})`, book);
  };

  function showBookFormModal(title, initial) {
    const body = `
      <form id="bookModalForm" action="form-handler.php" method="POST" onsubmit="event.preventDefault(); submitBookForm();">
        <input type="hidden" name="form_type" value="book">
        <input type="hidden" name="book_id" value="${escapeHtml(state.editingBookId || '')}">
        <div class="form-group">
          <label class="form-label required">ชื่อหนังสือ</label>
          <input type="text" id="formBookTitle" name="title" class="form-control" value="${escapeHtml(initial.title || '')}" placeholder="ระบุชื่อเรื่อง">
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label required">ชื่อผู้แต่ง</label>
          <input type="text" id="formBookAuthor" name="author" class="form-control" value="${escapeHtml(initial.author || '')}" placeholder="ระบุชื่อผู้แต่ง">
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label required">หมวดหมู่</label>
          <select id="formBookCategory" name="category" class="form-control">
            <option value="เทคโนโลยี" ${initial.category === 'เทคโนโลยี' ? 'selected' : ''}>เทคโนโลยี</option>
            <option value="วรรณกรรม" ${initial.category === 'วรรณกรรม' ? 'selected' : ''}>วรรณกรรม</option>
            <option value="จิตวิทยา" ${initial.category === 'จิตวิทยา' ? 'selected' : ''}>จิตวิทยา</option>
            <option value="บริหารธุรกิจ" ${initial.category === 'บริหารธุรกิจ' ? 'selected' : ''}>บริหารธุรกิจ</option>
            <option value="ประวัติศาสตร์" ${initial.category === 'ประวัติศาสตร์' ? 'selected' : ''}>ประวัติศาสตร์</option>
          </select>
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label required">จำนวนเล่มทั้งหมด</label>
          <input type="number" id="formBookCopies" name="total_copies" class="form-control" min="1" value="${initial.totalCopies || 1}">
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label">คำอธิบายย่อ</label>
          <textarea id="formBookDesc" name="description" class="form-control" rows="2" placeholder="เรื่องย่อหรือเนื้อหาสำคัญ">${escapeHtml(initial.description || '')}</textarea>
        </div>
        <div style="background: #fffbeb; border: 1px solid #fde68a; padding: 8px; border-radius: 4px; font-size: 11.5px; color: #92400e;">
          ⚠️ <strong>โหมดส่งข้อมูลเข้า PHP:</strong> ข้อมูลจะถูกส่งไปตรวจสอบที่ <code>form-handler.php</code> (ยังไม่มี Database จริง)
        </div>
      </form>
    `;

    const footer = `
      <button class="btn btn-secondary" onclick="closeAppModal()">ยกเลิก</button>
      <button class="btn btn-primary" onclick="submitBookForm()">ส่งข้อมูลไปตรวจสอบ (PHP)</button>
    `;

    openModal(title, body, footer);
  }

  window.submitBookForm = function () {
    const form = document.getElementById('bookModalForm');
    FormValidator.clearErrors(form);

    const titleEl = document.getElementById('formBookTitle');
    const authorEl = document.getElementById('formBookAuthor');
    const categoryEl = document.getElementById('formBookCategory');
    const copiesEl = document.getElementById('formBookCopies');

    const data = {
      title: titleEl.value,
      author: authorEl.value,
      category: categoryEl.value,
      totalCopies: copiesEl.value
    };

    const isValid = FormValidator.validateBookForm(data, {
      title: titleEl,
      author: authorEl,
      category: categoryEl,
      totalCopies: copiesEl
    });

    if (!isValid) return;

    form.submit();
  };

  window.promptDeleteBook = function (bookId) {
    const book = window.LibraryData.books.find(b => b.id === bookId);
    if (!book) return;

    if (confirm(`คุณต้องการลบหนังสือ "${book.title}" ออกจากข้อมูลจำลองใช่หรือไม่?\n(การกระทำนี้จะเปลี่ยนเฉพาะข้อมูลจำลองในหน่วยความจำเบราว์เซอร์)`)) {
      window.LibraryData.books = window.LibraryData.books.filter(b => b.id !== bookId);
      showToast(`[จำลองผลลัพธ์] ลบหนังสือออกจากข้อมูลจำลองเรียบร้อย (ไม่มี Backend)`);
      renderManageBooks();
      renderBooksList();
    }
  };

  // จัดการสมาชิก (Screen J - Members)
  function renderManageMembers() {
    const container = document.getElementById('manageMembersList');
    if (!container) return;

    container.innerHTML = window.LibraryData.members.map(m => `
      <div class="card" style="margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
          <div>
            <div style="font-weight: 700; font-size: 15px;">${escapeHtml(m.name)}</div>
            <div style="font-size: 12.5px; color: var(--text-muted); margin-top: 2px;">
              รหัส: <strong>${m.id}</strong> | เบอร์โทร: ${m.phone} | อีเมล: ${m.email}
            </div>
            <div style="font-size: 12.5px; margin-top: 2px;">
              โควตายืมสูงสุด: <strong>${m.maxQuota} เล่ม</strong>
            </div>
          </div>
          <span class="badge ${m.status === 'active' ? 'badge-available' : 'badge-overdue'}">
            ${m.status === 'active' ? 'ปกติ' : 'ระงับสิทธิ์'}
          </span>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px;">
          <button class="btn btn-outline btn-sm" onclick="openEditMemberModal('${m.id}')">แก้ไข</button>
        </div>
      </div>
    `).join('');
  }

  window.openAddMemberModal = function () {
    state.editingMemberId = null;
    showMemberFormModal('เพิ่มสมาชิกใหม่', {
      id: `M00${window.LibraryData.members.length + 1}`,
      name: '',
      email: '',
      phone: '',
      status: 'active'
    });
  };

  window.openEditMemberModal = function (memberId) {
    const member = window.LibraryData.members.find(m => m.id === memberId);
    if (!member) return;
    state.editingMemberId = memberId;
    showMemberFormModal(`แก้ไขข้อมูลสมาชิก (${member.id})`, member);
  };

  function showMemberFormModal(title, initial) {
    const body = `
      <form id="memberModalForm" action="form-handler.php" method="POST" onsubmit="event.preventDefault(); submitMemberForm();">
        <input type="hidden" name="form_type" value="member">
        <input type="hidden" name="mode" value="${state.editingMemberId ? 'edit' : 'add'}">
        <div class="form-group">
          <label class="form-label required">รหัสสมาชิก</label>
          <input type="text" id="formMemberId" name="member_id" class="form-control" value="${escapeHtml(initial.id || '')}" ${state.editingMemberId ? 'readonly style="background:#f1f5f9;"' : ''}>
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label required">ชื่อ-นามสกุล</label>
          <input type="text" id="formMemberName" name="name" class="form-control" value="${escapeHtml(initial.name || '')}">
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label required">อีเมล</label>
          <input type="email" id="formMemberEmail" name="email" class="form-control" value="${escapeHtml(initial.email || '')}">
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label required">เบอร์โทรศัพท์ (เช่น 081-234-5678)</label>
          <input type="tel" id="formMemberPhone" name="phone" class="form-control" value="${escapeHtml(initial.phone || '')}">
          <div class="form-error-msg"></div>
        </div>
        <div class="form-group">
          <label class="form-label">สถานะการใช้งาน</label>
          <select id="formMemberStatus" name="status" class="form-control">
            <option value="active" ${initial.status === 'active' ? 'selected' : ''}>ปกติ (ยืมได้)</option>
            <option value="suspended" ${initial.status === 'suspended' ? 'selected' : ''}>ระงับสิทธิ์ชั่วคราว</option>
          </select>
        </div>
        <div style="background: #fffbeb; border: 1px solid #fde68a; padding: 8px; border-radius: 4px; font-size: 11.5px; color: #92400e;">
          ⚠️ <strong>โหมดส่งข้อมูลเข้า PHP:</strong> ข้อมูลจะถูกส่งไปตรวจสอบที่ <code>form-handler.php</code> (ยังไม่มี Database จริง)
        </div>
      </form>
    `;

    const footer = `
      <button class="btn btn-secondary" onclick="closeAppModal()">ยกเลิก</button>
      <button class="btn btn-primary" onclick="submitMemberForm()">ส่งข้อมูลไปตรวจสอบ (PHP)</button>
    `;

    openModal(title, body, footer);
  }

  window.submitMemberForm = function () {
    const form = document.getElementById('memberModalForm');
    FormValidator.clearErrors(form);

    const idEl = document.getElementById('formMemberId');
    const nameEl = document.getElementById('formMemberName');
    const emailEl = document.getElementById('formMemberEmail');
    const phoneEl = document.getElementById('formMemberPhone');
    const statusEl = document.getElementById('formMemberStatus');

    const data = {
      id: idEl.value,
      name: nameEl.value,
      email: emailEl.value,
      phone: phoneEl.value,
      status: statusEl.value
    };

    const isValid = FormValidator.validateMemberForm(data, {
      id: idEl,
      name: nameEl,
      email: emailEl,
      phone: phoneEl
    });

    if (!isValid) return;

    form.submit();
  };

  // --------------------------------------------------------------------------
  // Event Listeners Setup
  // --------------------------------------------------------------------------
  // Role Switcher
  if (roleSelect) {
    roleSelect.addEventListener('change', function (e) {
      handleRoleChange(e.target.value);
    });
  }

  // Navigation Click Handlers
  navTabs.forEach(tab => {
    tab.addEventListener('click', function () {
      const targetView = this.dataset.view;
      if (targetView) {
        navigateTo(targetView);
      }
    });
  });

  // Search & Filter Listeners (Debounced / Instant)
  const searchInput = document.getElementById('searchBookInput');
  const catFilter = document.getElementById('categoryFilter');
  const statFilter = document.getElementById('statusFilter');

  if (searchInput) searchInput.addEventListener('input', renderBooksList);
  if (catFilter) catFilter.addEventListener('change', renderBooksList);
  if (statFilter) statFilter.addEventListener('change', renderBooksList);

  const histFilter = document.getElementById('historyFilterStatus');
  if (histFilter) histFilter.addEventListener('change', renderHistoryScreen);

  // Close modal when click backdrop or ESC
  if (modalOverlay) {
    modalOverlay.addEventListener('click', function (e) {
      if (e.target === modalOverlay) closeAppModal();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modalOverlay.classList.contains('open')) {
      closeAppModal();
    }
  });

  // Helper Escape HTML ป้องกัน XSS
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Initialize
  handleRoleChange('staff'); // ค่าเริ่มต้น
  navigateTo('search');
});
