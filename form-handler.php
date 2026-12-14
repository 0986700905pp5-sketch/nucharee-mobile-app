<?php
/**
 * form-handler.php
 * ตัวจัดการฟอร์มฝั่ง Server ด้วย Vanilla PHP (ไม่มี Framework และยังไม่ใช้ MySQL / Database)
 * หน้าที่:
 * 1. รับข้อมูลที่ส่งมาจากฟอร์มด้วยเมธอด POST ($_POST)
 * 2. ตรวจสอบความถูกต้องของข้อมูลฝั่ง Server (Server-side Validation)
 * 3. แสดงผลข้อมูลที่ผู้ใช้ส่งมาอย่างปลอดภัยด้วย htmlspecialchars()
 *    พร้อมระบุชัดเจนว่ายังไม่ได้บันทึกลงฐานข้อมูลจริง
 */

declare(strict_types=1);

/**
 * ฟังก์ชันช่วยป้องกัน XSS (Cross-Site Scripting)
 * แปลงอักขระพิเศษ HTML เช่น <, >, ", ' ให้เป็น HTML Entities ก่อนแสดงผล
 */
function e(mixed $value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

/**
 * ตรวจสอบรูปแบบวันที่ YYYY-MM-DD ให้ถูกต้องตามปฏิทินจริง
 */
function isValidDateYmd(string $date): bool
{
    $dt = DateTime::createFromFormat('Y-m-d', $date);
    return $dt !== false && $dt->format('Y-m-d') === $date;
}

/**
 * ตรวจสอบข้อมูลฟอร์มเข้าสู่ระบบ (login)
 * @return array{title: string, errors: string[], fields: array<string, string>}
 */
function validateLoginForm(array $post): array
{
    $username = trim((string)($post['username'] ?? ''));
    $password = (string)($post['password'] ?? '');
    $errors = [];

    if ($username === '') {
        $errors[] = 'กรุณาระบุอีเมลหรือชื่อผู้ใช้';
    }
    if ($password === '') {
        $errors[] = 'กรุณาระบุรหัสผ่าน';
    }

    // ไม่แสดงรหัสผ่านจริงกลับบนหน้าเว็บเพื่อความปลอดภัย
    $maskedPassword = $password !== '' ? str_repeat('•', min(strlen($password), 12)) . ' (รับค่าแล้ว ' . strlen($password) . ' ตัวอักษร)' : '';

    return [
        'title' => 'ผลการส่งฟอร์มเข้าสู่ระบบ',
        'errors' => $errors,
        'fields' => [
            'อีเมล / ชื่อผู้ใช้' => $username,
            'รหัสผ่าน' => $maskedPassword,
        ],
    ];
}

/**
 * ตรวจสอบข้อมูลฟอร์มยืมหนังสือ (borrow)
 * @return array{title: string, errors: string[], fields: array<string, string>}
 */
function validateBorrowForm(array $post): array
{
    $memberId = trim((string)($post['member_id'] ?? ''));
    $bookId = trim((string)($post['book_id'] ?? ''));
    $borrowDate = trim((string)($post['borrow_date'] ?? ''));
    $dueDate = trim((string)($post['due_date'] ?? ''));
    $errors = [];

    if ($memberId === '') {
        $errors[] = 'กรุณาเลือกสมาชิกผู้ขอยืม';
    }
    if ($bookId === '') {
        $errors[] = 'กรุณาเลือกหนังสือที่ต้องการยืม';
    }
    if ($borrowDate === '' || !isValidDateYmd($borrowDate)) {
        $errors[] = 'กรุณาระบุวันที่เริ่มยืมให้ถูกต้อง (รูปแบบ YYYY-MM-DD)';
    }
    if ($dueDate === '' || !isValidDateYmd($dueDate)) {
        $errors[] = 'กรุณาระบุวันกำหนดส่งคืนให้ถูกต้อง (รูปแบบ YYYY-MM-DD)';
    }
    if (isValidDateYmd($borrowDate) && isValidDateYmd($dueDate) && $dueDate <= $borrowDate) {
        $errors[] = 'วันกำหนดส่งคืนต้องอยู่หลังจากวันที่เริ่มยืม';
    }

    return [
        'title' => 'ผลการส่งฟอร์มยืมหนังสือ',
        'errors' => $errors,
        'fields' => [
            'รหัสสมาชิก' => $memberId,
            'รหัสหนังสือ' => $bookId,
            'วันที่เริ่มยืม' => $borrowDate,
            'วันกำหนดส่งคืน' => $dueDate,
        ],
    ];
}

/**
 * ตรวจสอบข้อมูลฟอร์มเพิ่ม / แก้ไขหนังสือ (book)
 * @return array{title: string, errors: string[], fields: array<string, string>}
 */
function validateBookForm(array $post): array
{
    $bookId = trim((string)($post['book_id'] ?? ''));
    $title = trim((string)($post['title'] ?? ''));
    $author = trim((string)($post['author'] ?? ''));
    $category = trim((string)($post['category'] ?? ''));
    $totalCopiesRaw = trim((string)($post['total_copies'] ?? ''));
    $description = trim((string)($post['description'] ?? ''));

    $allowedCategories = ['เทคโนโลยี', 'วรรณกรรม', 'จิตวิทยา', 'บริหารธุรกิจ', 'ประวัติศาสตร์'];
    $errors = [];

    if ($title === '') {
        $errors[] = 'กรุณาระบุชื่อหนังสือ';
    }
    if ($author === '') {
        $errors[] = 'กรุณาระบุชื่อผู้แต่ง';
    }
    if ($category === '' || !in_array($category, $allowedCategories, true)) {
        $errors[] = 'กรุณาเลือกหมวดหมู่หนังสือที่ถูกต้อง';
    }

    $totalCopies = filter_var($totalCopiesRaw, FILTER_VALIDATE_INT);
    if ($totalCopies === false || $totalCopies <= 0) {
        $errors[] = 'จำนวนเล่มทั้งหมดต้องเป็นตัวเลขจำนวนเต็มมากกว่า 0';
    }

    $fields = [
        'โหมดการทำงาน' => $bookId !== '' ? 'แก้ไขหนังสือ (' . $bookId . ')' : 'เพิ่มหนังสือใหม่',
        'ชื่อหนังสือ' => $title,
        'ชื่อผู้แต่ง' => $author,
        'หมวดหมู่' => $category,
        'จำนวนเล่มทั้งหมด' => $totalCopiesRaw,
        'คำอธิบายย่อ' => $description !== '' ? $description : '-',
    ];

    return [
        'title' => 'ผลการส่งฟอร์มข้อมูลหนังสือ',
        'errors' => $errors,
        'fields' => $fields,
    ];
}

/**
 * ตรวจสอบข้อมูลฟอร์มเพิ่ม / แก้ไขสมาชิก (member)
 * @return array{title: string, errors: string[], fields: array<string, string>}
 */
function validateMemberForm(array $post): array
{
    $mode = trim((string)($post['mode'] ?? 'add'));
    $memberId = trim((string)($post['member_id'] ?? ''));
    $name = trim((string)($post['name'] ?? ''));
    $email = trim((string)($post['email'] ?? ''));
    $phone = trim((string)($post['phone'] ?? ''));
    $status = trim((string)($post['status'] ?? 'active'));

    $allowedStatuses = ['active', 'suspended'];
    $phonePattern = '/^0[0-9]{1,2}-[0-9]{3,4}-[0-9]{4}$|^0[0-9]{8,9}$/';
    $errors = [];

    if ($memberId === '') {
        $errors[] = 'กรุณาระบุรหัสสมาชิก (เช่น M005)';
    }
    if ($name === '') {
        $errors[] = 'กรุณาระบุชื่อ-นามสกุลสมาชิก';
    }
    if ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        $errors[] = 'กรุณาระบุอีเมลให้ถูกต้อง (เช่น example@email.com)';
    }
    if ($phone === '' || preg_match($phonePattern, $phone) !== 1) {
        $errors[] = 'กรุณาระบุเบอร์โทรศัพท์ให้ถูกต้อง (เช่น 081-234-5678)';
    }
    if (!in_array($status, $allowedStatuses, true)) {
        $errors[] = 'สถานะการใช้งานไม่ถูกต้อง';
    }

    $statusLabel = $status === 'suspended' ? 'ระงับสิทธิ์ชั่วคราว (suspended)' : 'ปกติ (active)';

    return [
        'title' => 'ผลการส่งฟอร์มข้อมูลสมาชิก',
        'errors' => $errors,
        'fields' => [
            'โหมดการทำงาน' => $mode === 'edit' ? 'แก้ไขข้อมูลสมาชิก' : 'เพิ่มสมาชิกใหม่',
            'รหัสสมาชิก' => $memberId,
            'ชื่อ-นามสกุล' => $name,
            'อีเมล' => $email,
            'เบอร์โทรศัพท์' => $phone,
            'สถานะการใช้งาน' => $statusLabel,
        ],
    ];
}

// ============================================================================
// จุดเริ่มต้นการทำงานหลัก (Request Handling)
// ============================================================================
$isPostRequest = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$result = [
    'title' => 'ตัวรับข้อมูลฟอร์ม (PHP Form Handler)',
    'errors' => [],
    'fields' => [],
];

if (!$isPostRequest) {
    $result['errors'][] = 'หน้านี้สำหรับรับข้อมูลจากฟอร์มด้วยเมธอด POST เท่านั้น กรุณากรอกข้อมูลจากหน้าหลักก่อนกดส่ง';
} else {
    $formType = trim((string)($_POST['form_type'] ?? ''));

    switch ($formType) {
        case 'login':
            $result = validateLoginForm($_POST);
            break;
        case 'borrow':
            $result = validateBorrowForm($_POST);
            break;
        case 'book':
            $result = validateBookForm($_POST);
            break;
        case 'member':
            $result = validateMemberForm($_POST);
            break;
        default:
            $result['errors'][] = 'ไม่พบประเภทฟอร์มที่รองรับ (form_type ไม่ถูกต้อง)';
            break;
    }
}

$hasErrors = count($result['errors']) > 0;
?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($result['title']) ?> - ระบบจัดการห้องสมุดขนาดเล็ก</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>

  <aside class="sim-banner" role="alert">
    <div>
      <strong><span class="badge-sim">PHP HANDLER</span> ⚠️ ยังไม่เชื่อมต่อฐานข้อมูล:</strong>
      หน้านี้ประมวลผลและตรวจสอบข้อมูลด้วย Vanilla PHP เท่านั้น ข้อมูลไม่ได้ถูกบันทึกลง MySQL หรือฐานข้อมูลจริง
    </div>
    <div style="font-size: 11.5px; opacity: 0.9;">PHP <?= e(PHP_VERSION) ?></div>
  </aside>

  <header class="top-header">
    <div class="brand-area">
      <div class="brand-icon" aria-hidden="true">📚</div>
      <div>
        <h1 class="brand-title">ห้องสมุดของเรา</h1>
        <div class="brand-subtitle">ผลลัพธ์การรับข้อมูลฟอร์มฝั่ง Server (PHP)</div>
      </div>
    </div>
    <div>
      <a href="index.html" class="btn btn-outline btn-sm">← กลับหน้าหลัก</a>
    </div>
  </header>

  <main style="max-width: 760px; margin: 24px auto; padding: 0 16px;">
    <div class="card" style="padding: 24px;">
      <h2 class="page-title" style="margin-bottom: 8px;"><?= e($result['title']) ?></h2>

      <?php if ($hasErrors): ?>
        <div style="background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 14px; border-radius: 8px; margin-top: 16px;">
          <strong>❌ พบข้อผิดพลาดจากการตรวจสอบข้อมูลฝั่ง Server:</strong>
          <ul style="margin: 8px 0 0 20px; line-height: 1.7;">
            <?php foreach ($result['errors'] as $error): ?>
              <li><?= e($error) ?></li>
            <?php endforeach; ?>
          </ul>
        </div>
      <?php else: ?>
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; padding: 14px; border-radius: 8px; margin-top: 16px;">
          <strong>✅ ตรวจสอบข้อมูลฝั่ง Server ผ่านเรียบร้อย</strong>
          <div style="font-size: 13px; margin-top: 4px;">
            หมายเหตุ: ข้อมูลด้านล่างเป็นเพียงการแสดงผลค่าที่ผู้ใช้ส่งมายัง <code>form-handler.php</code> เท่านั้น <strong>ยังไม่ได้บันทึกลงฐานข้อมูลจริง</strong>
          </div>
        </div>
      <?php endif; ?>

      <?php if (count($result['fields']) > 0): ?>
        <h3 style="font-size: 16px; margin: 20px 0 12px; color: var(--text-main);">ข้อมูลที่ส่งมาจากฟอร์ม</h3>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 2px solid var(--border-color); text-align: left;">
                <th style="padding: 10px 12px; width: 35%;">ชื่อฟิลด์</th>
                <th style="padding: 10px 12px;">ค่าที่ได้รับ (ผ่าน htmlspecialchars)</th>
              </tr>
            </thead>
            <tbody>
              <?php foreach ($result['fields'] as $label => $value): ?>
                <tr style="border-bottom: 1px solid var(--border-color);">
                  <td style="padding: 10px 12px; font-weight: 600; color: var(--text-muted);"><?= e($label) ?></td>
                  <td style="padding: 10px 12px;"><?= e($value) ?></td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>

      <div style="margin-top: 24px; display: flex; gap: 12px;">
        <a href="index.html" class="btn btn-primary">← กลับไปหน้าแบบฟอร์ม</a>
      </div>
    </div>
  </main>

</body>
</html>
