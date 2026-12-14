/**
 * mock-data.js
 * ข้อมูลจำลองสำหรับระบบจัดการห้องสมุดขนาดเล็ก (Small Library Management System)
 * หมายเหตุ: ข้อมูลนี้ถูกเก็บในหน่วยความจำของเบราว์เซอร์เพื่อการทดสอบ UI/UX เท่านั้น
 * ไม่มีการบันทึกลงฐานข้อมูลหรือส่งไปยังเซิร์ฟเวอร์จริง (ไม่มี Backend)
 */

const INITIAL_BOOKS = [
  {
    id: "B001",
    isbn: "978-616-04-1234-1",
    title: "เทคโนโลยีเว็บสมัยใหม่ด้วย HTML, CSS และ JavaScript",
    author: "ดร. สมเกียรติ พัฒนาการ",
    category: "เทคโนโลยี",
    totalCopies: 3,
    availableCopies: 1,
    status: "available", // "available" | "borrowed"
    description: "คู่มือการพัฒนาเว็บแอปพลิเคชันยุคใหม่ ครอบคลุมพื้นฐาน HTML5, สไตล์ชีต CSS3 แบบ Responsive และ Vanilla JavaScript สำหรับสร้างเว็บที่เร็วและเบา",
    coverColor: "#2563eb"
  },
  {
    id: "B002",
    isbn: "978-616-04-5678-2",
    title: "จิตวิทยาสื่อสารเพื่อการทำงานร่วมกัน",
    author: "ณิชารีย์ สันติธรรม",
    category: "จิตวิทยา",
    totalCopies: 2,
    availableCopies: 0,
    status: "borrowed",
    description: "เทคนิคการสื่อสารระหว่างบุคคลอย่างสร้างสรรค์ การรับฟังอย่างเข้าอกเข้าใจ และการจัดการความขัดแย้งในองค์กร",
    coverColor: "#7c3aed"
  },
  {
    id: "B003",
    isbn: "978-616-04-9012-3",
    title: "การออกแบบประสบการณ์ผู้ใช้ (UX/UI Design Thinking)",
    author: "อาจารย์ธนวรรธน์ ศิลป์สิริ",
    category: "เทคโนโลยี",
    totalCopies: 4,
    availableCopies: 2,
    status: "available",
    description: "กระบวนการคิดเชิงออกแบบ การทำ User Research, Wireframing, และ Prototyping ให้ตอบโจทย์ผู้ใช้งานจริงอย่างแท้จริง",
    coverColor: "#059669"
  },
  {
    id: "B004",
    isbn: "978-616-04-3456-4",
    title: "ประวัติศาสตร์สยามผ่านบันทึกโบราณ",
    author: "ไกรสร รัตนโกสินทร์",
    category: "ประวัติศาสตร์",
    totalCopies: 2,
    availableCopies: 1,
    status: "available",
    description: "เจาะลึกเรื่องราววิถีชีวิต ศิลปวัฒนธรรม และการค้าในอดีตผ่านหลักฐานทางประวัติศาสตร์และจดหมายเหตุโบราณ",
    coverColor: "#d97706"
  },
  {
    id: "B005",
    isbn: "978-616-04-7890-5",
    title: "การเงินส่วนบุคคลและการลงทุนเบื้องต้น",
    author: "ก้องภพ อุ่นศิริ",
    category: "บริหารธุรกิจ",
    totalCopies: 3,
    availableCopies: 0,
    status: "borrowed",
    description: "พื้นฐานการบริหารกระแสเงินสด การออม การวางแผนเกษียณ และการลงทุนในกองทุนรวมสำหรับผู้เริ่มต้น",
    coverColor: "#dc2626"
  },
  {
    id: "B006",
    isbn: "978-616-04-2345-6",
    title: "แดดร่มลมตก (รวมเรื่องสั้นวรรณกรรมร่วมสมัย)",
    author: "กัลยา วิถีไทย",
    category: "วรรณกรรม",
    totalCopies: 5,
    availableCopies: 3,
    status: "available",
    description: "ผลงานรวมเรื่องสั้นสะท้อนชีวิตชุมชน วิถีธรรมชาติ และความอบอุ่นในชนบทไทยที่ค่อยๆ เลือนหายไป",
    coverColor: "#0891b2"
  }
];

const INITIAL_MEMBERS = [
  {
    id: "M001",
    name: "สมชาย ใจดี",
    email: "somchai.j@example.com",
    phone: "081-234-5678",
    role: "member",
    maxQuota: 3,
    status: "active"
  },
  {
    id: "M002",
    name: "นุชรี รักการอ่าน",
    email: "nucharee.r@example.com",
    phone: "089-876-5432",
    role: "member",
    maxQuota: 3,
    status: "active"
  },
  {
    id: "M003",
    name: "กิตติศักดิ์ มีวินัย",
    email: "kittisak.m@example.com",
    phone: "086-555-1122",
    role: "member",
    maxQuota: 3,
    status: "active"
  },
  {
    id: "M004",
    name: "วนิดา ใฝ่รู้",
    email: "wanida.f@example.com",
    phone: "084-333-7788",
    role: "member",
    maxQuota: 3,
    status: "suspended" // สิทธิ์ถูกระงับเพื่อทดสอบ validation
  }
];

// รายการยืม-คืนจำลอง
// หมายเหตุ: มีทั้งรายการที่กำลังยืม, คืนแล้ว และเกินกำหนดส่ง เพื่อทดสอบได้ครบทุกหน้าจอ
const INITIAL_LOANS = [
  {
    id: "LN2026-001",
    memberId: "M001",
    memberName: "สมชาย ใจดี",
    bookId: "B002",
    bookTitle: "จิตวิทยาสื่อสารเพื่อการทำงานร่วมกัน",
    borrowDate: "2026-11-01",
    dueDate: "2026-11-08",
    returnDate: null,
    status: "overdue" // เกินกำหนด (อิงกับวันที่ปัจจุบัน 2026-11-16)
  },
  {
    id: "LN2026-002",
    memberId: "M002",
    memberName: "นุชรี รักการอ่าน",
    bookId: "B005",
    bookTitle: "การเงินส่วนบุคคลและการลงทุนเบื้องต้น",
    borrowDate: "2026-11-12",
    dueDate: "2026-11-19",
    returnDate: null,
    status: "borrowed" // กำลังยืม (ยังไม่ครบกำหนด)
  },
  {
    id: "LN2026-003",
    memberId: "M002",
    memberName: "นุชรี รักการอ่าน",
    bookId: "B001",
    bookTitle: "เทคโนโลยีเว็บสมัยใหม่ด้วย HTML, CSS และ JavaScript",
    borrowDate: "2026-10-15",
    dueDate: "2026-10-22",
    returnDate: "2026-10-21",
    status: "returned" // คืนแล้ว
  },
  {
    id: "LN2026-004",
    memberId: "M003",
    memberName: "กิตติศักดิ์ มีวินัย",
    bookId: "B004",
    bookTitle: "ประวัติศาสตร์สยามผ่านบันทึกโบราณ",
    borrowDate: "2026-11-02",
    dueDate: "2026-11-09",
    returnDate: null,
    status: "overdue" // เกินกำหนด
  }
];

// โคลนข้อมูลเพื่อไม่ให้กระทบค่าเริ่มต้นเมื่อมีการรีเซ็ต
window.LibraryData = {
  books: JSON.parse(JSON.stringify(INITIAL_BOOKS)),
  members: JSON.parse(JSON.stringify(INITIAL_MEMBERS)),
  loans: JSON.parse(JSON.stringify(INITIAL_LOANS)),
  
  // ผู้ใช้งานปัจจุบันในระบบจำลอง
  currentUser: {
    id: "ST001",
    name: "วิภาวรรณ เจ้าหน้าที่ห้องสมุด",
    role: "staff", // "staff" | "member" | "admin" | "public"
    memberRefId: null
  },

  // ฟังก์ชันรีเซ็ตข้อมูลจำลองกลับเป็นค่าเริ่มต้น
  resetData: function() {
    this.books = JSON.parse(JSON.stringify(INITIAL_BOOKS));
    this.members = JSON.parse(JSON.stringify(INITIAL_MEMBERS));
    this.loans = JSON.parse(JSON.stringify(INITIAL_LOANS));
  }
};
