/**
 * validation.js
 * ยูทิลิตี้สำหรับตรวจสอบความถูกต้องของข้อมูลในแบบฟอร์ม (Form Validation)
 * เป็น Vanilla JavaScript ไม่ใช้ไลบรารีภายนอก
 * แสดงข้อความข้อผิดพลาดใต้ช่องกรอกตามหลัก UI/UX
 */

const FormValidator = {
  // กฎการตรวจสอบพื้นฐาน
  patterns: {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    phone: /^0[0-9]{1,2}-[0-9]{3,4}-[0-9]{4}$|^0[0-9]{8,9}$/,
    isbn: /^(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[- 0-9X]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[- 0-9]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]$/
  },

  /**
   * ล้างข้อความแจ้งเตือนความผิดพลาดทั้งหมดในแบบฟอร์ม
   */
  clearErrors: function(formElement) {
    if (!formElement) return;
    const errorContainers = formElement.querySelectorAll('.form-error-msg');
    errorContainers.forEach(el => {
      el.textContent = '';
      el.classList.remove('visible');
    });
    const errorInputs = formElement.querySelectorAll('.is-invalid');
    errorInputs.forEach(el => el.classList.remove('is-invalid'));
  },

  /**
   * แสดงข้อความข้อผิดพลาดใต้ช่องกรอก
   */
  showError: function(inputElement, message) {
    if (!inputElement) return;
    inputElement.classList.add('is-invalid');
    
    // ค้นหากล่องแสดง error ใกล้เคียง
    let errorBox = inputElement.parentElement.querySelector('.form-error-msg');
    if (!errorBox) {
      errorBox = document.createElement('div');
      errorBox.className = 'form-error-msg';
      inputElement.parentElement.appendChild(errorBox);
    }
    errorBox.textContent = message;
    errorBox.classList.add('visible');
  },

  /**
   * ตรวจสอบฟอร์มเพิ่ม/แก้ไขหนังสือ (Screen J - Book Form)
   */
  validateBookForm: function(data, elements) {
    let isValid = true;
    const firstInvalidEl = [];

    if (!data.title || data.title.trim() === '') {
      this.showError(elements.title, 'กรุณาระบุชื่อหนังสือ');
      firstInvalidEl.push(elements.title);
      isValid = false;
    }

    if (!data.author || data.author.trim() === '') {
      this.showError(elements.author, 'กรุณาระบุชื่อผู้แต่ง');
      firstInvalidEl.push(elements.author);
      isValid = false;
    }

    if (!data.category || data.category.trim() === '') {
      this.showError(elements.category, 'กรุณาเลือกหมวดหมู่หนังสือ');
      firstInvalidEl.push(elements.category);
      isValid = false;
    }

    const copies = parseInt(data.totalCopies, 10);
    if (isNaN(copies) || copies <= 0) {
      this.showError(elements.totalCopies, 'จำนวนเล่มต้องเป็นตัวเลขมากกว่า 0');
      firstInvalidEl.push(elements.totalCopies);
      isValid = false;
    }

    if (firstInvalidEl.length > 0 && firstInvalidEl[0]) {
      firstInvalidEl[0].focus();
    }

    return isValid;
  },

  /**
   * ตรวจสอบฟอร์มเพิ่ม/แก้ไขสมาชิก (Screen J - Member Form)
   */
  validateMemberForm: function(data, elements) {
    let isValid = true;
    const firstInvalidEl = [];

    if (!data.id || data.id.trim() === '') {
      this.showError(elements.id, 'กรุณาระบุรหัสสมาชิก (เช่น M005)');
      firstInvalidEl.push(elements.id);
      isValid = false;
    }

    if (!data.name || data.name.trim() === '') {
      this.showError(elements.name, 'กรุณาระบุชื่อ-นามสกุลสมาชิก');
      firstInvalidEl.push(elements.name);
      isValid = false;
    }

    if (!data.email || !this.patterns.email.test(data.email.trim())) {
      this.showError(elements.email, 'กรุณาระบุอีเมลที่ถูกต้อง (เช่น example@email.com)');
      firstInvalidEl.push(elements.email);
      isValid = false;
    }

    if (!data.phone || !this.patterns.phone.test(data.phone.trim())) {
      this.showError(elements.phone, 'กรุณาระบุเบอร์โทรศัพท์ที่ถูกต้อง (เช่น 081-234-5678)');
      firstInvalidEl.push(elements.phone);
      isValid = false;
    }

    if (firstInvalidEl.length > 0 && firstInvalidEl[0]) {
      firstInvalidEl[0].focus();
    }

    return isValid;
  },

  /**
   * ตรวจสอบเงื่อนไขการยืมหนังสือ (Screen D & E - Borrow Flow)
   */
  validateBorrowing: function(member, book, borrowDate, dueDate) {
    const errors = [];

    // ตรวจสอบสมาชิก
    if (!member) {
      errors.push('ยังไม่ได้เลือกสมาชิก หรือไม่พบข้อมูลสมาชิกในระบบ');
    } else if (member.status === 'suspended') {
      errors.push(`สมาชิก "${member.name}" อยู่ในสถานะระงับสิทธิ์ ไม่สามารถยืมหนังสือได้`);
    }

    // ตรวจสอบโควต้าสมาชิก (สูงสุด 3 เล่มตามสมมติฐาน)
    if (member) {
      const activeMemberLoans = window.LibraryData.loans.filter(
        l => l.memberId === member.id && (l.status === 'borrowed' || l.status === 'overdue')
      );
      if (activeMemberLoans.length >= (member.maxQuota || 3)) {
        errors.push(`สมาชิก "${member.name}" ยืมหนังสือครบตามโควตาสูงสุดแล้ว (${member.maxQuota || 3} เล่ม) ต้องคืนเล่มเดิมก่อน`);
      }
    }

    // ตรวจสอบหนังสือ
    if (!book) {
      errors.push('ยังไม่ได้เลือกหนังสือ หรือไม่พบข้อมูลหนังสือในระบบ');
    } else if (book.availableCopies <= 0 || book.status !== 'available') {
      errors.push(`หนังสือ "${book.title}" ไม่มีเล่มว่างพร้อมให้ยืมในขณะนี้`);
    }

    // ตรวจสอบวันที่
    if (!borrowDate) {
      errors.push('กรุณาระบุวันที่เริ่มยืม');
    }
    if (!dueDate) {
      errors.push('กรุณาระบุวันกำหนดส่งคืน');
    }
    if (borrowDate && dueDate && new Date(dueDate) <= new Date(borrowDate)) {
      errors.push('วันกำหนดส่งคืนต้องอยู่หลังจากวันที่เริ่มยืม');
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }
};
