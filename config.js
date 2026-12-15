const APP_VERSION = "V.01.05";
// =========================================================================
// ตั้งค่าระบบกลางสำหรับแอดมิน (แก้ไขเพียง 3 บรรทัดนี้ก่อนอัปโหลดขึ้น GitHub)
// =========================================================================
const ADMIN_EMAIL = "admin.airpro@gmail.com"; // อีเมลแอดมิน (เห็นปุ่มตั้งค่าระบบกลางและลิงก์ Sheet/Drive รวม)
const ADMIN_SETUP_PIN = "9999";              // รหัส PIN แอดมินสำหรับเปิดหน้าตั้งค่าจากไอคอนแม่กุญแจ 🔐
const DEFAULT_CENTRAL_GAS_URL = "https://script.google.com/macros/s/AKfycbyZG43HnW1XtVTQVKLGYcHXZcZwn00--u058spjrmF4KSPyzaJwgusH9kECJw8t_7-Y/exec";          // วางลิงก์ Web App URL (/exec) ที่ได้จาก Google Apps Script ที่นี่

// โค้ดต้นแบบ backend/Code.gs สำหรับกดคัดลอกในหน้าตั้งค่าแอดมิน
const GAS_CODE_TEMPLATE = "// =========================================================================\n// PUROnG Electric Pro — Central Google Sheets & Drive Backend (Code.gs)\n// แอดมินติดตั้งครั้งเดียวในบัญชี Google กลาง — แยกชีตและโฟลเดอร์รายสมาชิกอัตโนมัติ\n// =========================================================================\n\nvar SPREADSHEET_ID = \"\"; // เว้นว่างไว้ได้ถ้าเปิด Apps Script จากไฟล์ Google Sheet นั้นโดยตรง\nvar MASTER_FOLDER_NAME = \"PUROnG_Electric_Central_Slips\";\n\nfunction getDb() {\n  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();\n}\n\nfunction getMasterFolder() {\n  var folders = DriveApp.getFoldersByName(MASTER_FOLDER_NAME);\n  if (folders.hasNext()) return folders.next();\n  return DriveApp.createFolder(MASTER_FOLDER_NAME);\n}\n\nfunction getUserSubfolder(email) {\n  var parent = getMasterFolder();\n  var subName = email.toLowerCase().trim();\n  var subs = parent.getFoldersByName(subName);\n  if (subs.hasNext()) return subs.next();\n  return parent.createFolder(subName);\n}\n\nfunction sanitizeTabName(email) {\n  return email.toLowerCase().trim().replace(/[^a-z0-9]/g, \"_\").substring(0, 45);\n}\n\nfunction getOrCreateSheet(ss, name, headers) {\n  var sheet = ss.getSheetByName(name);\n  if (!sheet) {\n    sheet = ss.insertSheet(name);\n    if (headers && headers.length) {\n      sheet.appendRow(headers);\n      sheet.getRange(1, 1, 1, headers.length).setFontWeight(\"bold\").setBackground(\"#0f172a\").setFontColor(\"#ffffff\");\n    }\n  }\n  return sheet;\n}\n\nfunction hashPassword(pass, salt) {\n  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + \":\" + pass);\n  return raw.map(function(b) {\n    var v = (b < 0 ? b + 256 : b).toString(16);\n    return v.length === 1 ? \"0\" + v : v;\n  }).join(\"\");\n}\n\nfunction jsonOut(obj) {\n  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);\n}\n\nfunction doGet(e) {\n  return jsonOut({ status: \"ok\", service: \"PUROnG Electric Pro Central Cloud\" });\n}\n\nfunction doPost(e) {\n  try {\n    var req = JSON.parse(e.postData.contents);\n    var action = req.action || \"save_doc\";\n    var ss = getDb();\n\n    if (action === \"ping\") {\n      return jsonOut({ status: \"ok\", message: \"เชื่อมต่อระบบคลาวด์กลาง PUROnG Electric Pro สำเร็จ\" });\n    }\n\n    var userHeaders = [\"Email\", \"Name\", \"Phone\", \"PassHash\", \"Salt\", \"SheetTab\", \"FolderUrl\", \"CreatedAt\", \"LastLogin\"];\n    var usersSheet = getOrCreateSheet(ss, \"Users\", userHeaders);\n    var docHeaders = [\"Timestamp\", \"Email\", \"MemberName\", \"DocType\", \"DocNo\", \"Customer\", \"TotalAmount\", \"DepositAmount\", \"ItemsSummary\", \"SlipLinks\"];\n    var masterSheet = getOrCreateSheet(ss, \"Master_All\", docHeaders);\n\n    if (action === \"register\") {\n      var email = (req.email || \"\").toLowerCase().trim();\n      var name = (req.name || \"\").trim();\n      var phone = (req.phone || \"\").trim();\n      var pass = (req.password || \"\").trim();\n      if (!email || !name || pass.length < 4) {\n        return jsonOut({ status: \"error\", message: \"กรุณากรอกข้อมูลให้ครบและรหัสผ่านอย่างน้อย 4 ตัว\" });\n      }\n\n      var data = usersSheet.getDataRange().getValues();\n      for (var i = 1; i < data.length; i++) {\n        if ((data[i][0] || \"\").toLowerCase() === email) {\n          return jsonOut({ status: \"error\", message: \"อีเมลนี้สมัครสมาชิกไว้แล้ว กรุณาเข้าสู่ระบบ\" });\n        }\n      }\n\n      var salt = Utilities.getUuid().substring(0, 8);\n      var pHash = hashPassword(pass, salt);\n      var tabName = sanitizeTabName(email);\n      getOrCreateSheet(ss, tabName, docHeaders);\n      var folder = getUserSubfolder(email);\n      var now = new Date().toLocaleString(\"th-TH\");\n\n      usersSheet.appendRow([email, name, phone, pHash, salt, tabName, folder.getUrl(), now, now]);\n      return jsonOut({ status: \"ok\", user: { email: email, name: name, phone: phone, passHash: pHash, sheetTab: tabName } });\n    }\n\n    if (action === \"login\") {\n      var email = (req.email || \"\").toLowerCase().trim();\n      var pass = (req.password || \"\").trim();\n      var data = usersSheet.getDataRange().getValues();\n      for (var i = 1; i < data.length; i++) {\n        if ((data[i][0] || \"\").toLowerCase() === email) {\n          var pHash = hashPassword(pass, data[i][4]);\n          if (pHash === data[i][3]) {\n            usersSheet.getRange(i + 1, 9).setValue(new Date().toLocaleString(\"th-TH\"));\n            return jsonOut({ status: \"ok\", user: { email: email, name: data[i][1], phone: data[i][2], passHash: pHash, sheetTab: data[i][5] } });\n          }\n          return jsonOut({ status: \"error\", message: \"รหัสผ่านไม่ถูกต้อง\" });\n        }\n      }\n      return jsonOut({ status: \"error\", message: \"ไม่พบบัญชีอีเมลนี้ในระบบ กรุณาสมัครสมาชิกก่อน\" });\n    }\n\n    if (action === \"forgot_password\") {\n      var email = (req.email || \"\").toLowerCase().trim();\n      var data = usersSheet.getDataRange().getValues();\n      var found = false;\n      for (var i = 1; i < data.length; i++) {\n        if ((data[i][0] || \"\").toLowerCase() === email) { found = true; break; }\n      }\n      if (!found) return jsonOut({ status: \"error\", message: \"ไม่พบอีเมลนี้ในระบบ\" });\n\n      var otp = String(Math.floor(100000 + Math.random() * 900000));\n      PropertiesService.getScriptProperties().setProperty(\"OTP_\" + email, otp + \"|\" + (Date.now() + 15 * 60 * 1000));\n      MailApp.sendEmail(email, \"รหัส OTP กู้คืนรหัสผ่าน — PUROnG Electric Pro\", \"รหัส OTP ของคุณคือ: \" + otp + \"\\n(รหัสมีอายุ 15 นาที)\");\n      return jsonOut({ status: \"ok\", message: \"ส่งรหัส OTP ไปที่ \" + email + \" แล้ว\" });\n    }\n\n    if (action === \"reset_password\") {\n      var email = (req.email || \"\").toLowerCase().trim();\n      var otp = (req.otp || \"\").trim();\n      var newPass = (req.newPassword || \"\").trim();\n      var saved = PropertiesService.getScriptProperties().getProperty(\"OTP_\" + email);\n      if (!saved) return jsonOut({ status: \"error\", message: \"กรุณากดขอรหัส OTP ใหม่\" });\n      var parts = saved.split(\"|\");\n      if (parts[0] !== otp || Date.now() > Number(parts[1])) {\n        return jsonOut({ status: \"error\", message: \"รหัส OTP ไม่ถูกต้องหรือหมดอายุ\" });\n      }\n\n      var data = usersSheet.getDataRange().getValues();\n      for (var i = 1; i < data.length; i++) {\n        if ((data[i][0] || \"\").toLowerCase() === email) {\n          var newSalt = Utilities.getUuid().substring(0, 8);\n          var newHash = hashPassword(newPass, newSalt);\n          usersSheet.getRange(i + 1, 4).setValue(newHash);\n          usersSheet.getRange(i + 1, 5).setValue(newSalt);\n          PropertiesService.getScriptProperties().deleteProperty(\"OTP_\" + email);\n          return jsonOut({ status: \"ok\", message: \"เปลี่ยนรหัสผ่านเรียบร้อยแล้ว\" });\n        }\n      }\n      return jsonOut({ status: \"error\", message: \"ไม่พบบัญชีผู้ใช้\" });\n    }\n\n    // VERIFY MEMBER TOKEN FOR SAVE_DOC & GET_MY_DOCS\n    var authEmail = (req.email || \"\").toLowerCase().trim();\n    var authHash = (req.passHash || \"\").trim();\n    var uRows = usersSheet.getDataRange().getValues();\n    var validUser = null;\n    for (var j = 1; j < uRows.length; j++) {\n      if ((uRows[j][0] || \"\").toLowerCase() === authEmail && uRows[j][3] === authHash) {\n        validUser = { email: authEmail, name: uRows[j][1], tabName: uRows[j][5] || sanitizeTabName(authEmail) };\n        break;\n      }\n    }\n    if (!validUser) return jsonOut({ status: \"error\", message: \"สิทธิ์การเข้าถึงไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่\" });\n\n    if (action === \"save_doc\") {\n      var folder = getUserSubfolder(validUser.email);\n      var slipUrls = [];\n      var slips = req.slips || [];\n      for (var s = 0; s < slips.length; s++) {\n        var b64 = slips[s].split(\",\")[1];\n        if (b64) {\n          var blob = Utilities.newBlob(Utilities.base64Decode(b64), \"image/jpeg\", (req.docNo || \"DOC\") + \"_slip_\" + (s + 1) + \".jpg\");\n          var file = folder.createFile(blob);\n          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);\n          slipUrls.push(file.getUrl());\n        }\n      }\n      var row = [\n        new Date().toLocaleString(\"th-TH\"),\n        validUser.email,\n        validUser.name,\n        req.docType || \"\",\n        req.docNo || \"\",\n        req.customer || \"\",\n        req.totalAmount || 0,\n        req.depositAmount || 0,\n        req.itemsSummary || \"\",\n        slipUrls.join(\" , \")\n      ];\n      var userTab = getOrCreateSheet(ss, validUser.tabName, docHeaders);\n      userTab.appendRow(row);\n      masterSheet.appendRow(row);\n      return jsonOut({ status: \"ok\", message: \"บันทึกเอกสารและอัปโหลดสลิป (\" + slipUrls.length + \" รูป) เรียบร้อยแล้ว\" });\n    }\n\n    if (action === \"get_my_docs\") {\n      var userTab = getOrCreateSheet(ss, validUser.tabName, docHeaders);\n      var rows = userTab.getDataRange().getValues();\n      var docs = [];\n      for (var r = rows.length - 1; r >= 1 && docs.length < 30; r--) {\n        docs.push({\n          date: rows[r][0],\n          docType: rows[r][3],\n          docNo: rows[r][4],\n          customer: rows[r][5],\n          total: rows[r][6],\n          slips: rows[r][9]\n        });\n      }\n      return jsonOut({ status: \"ok\", docs: docs });\n    }\n\n    return jsonOut({ status: \"error\", message: \"Unknown action\" });\n  } catch (err) {\n    return jsonOut({ status: \"error\", message: err.toString() });\n  }\n}\n";

// SAFE STORAGE & UI HELPERS
function safeGet(k, def) {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : def;
  } catch (e) {
    return def;
  }
}

function safeSet(k, val) {
  try {
    localStorage.setItem(k, JSON.stringify(val));
  } catch (e) {}
}

function el(id) {
  return document.getElementById(id);
}

function showToast(msg) {
  const t = el('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 2800);
}

function copyTextSafe(txt, successMsg) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => showToast(successMsg)).catch(() => fallbackCopy(txt, successMsg));
    } else {
      fallbackCopy(txt, successMsg);
    }
  } catch (e) {
    fallbackCopy(txt, successMsg);
  }
}

function fallbackCopy(txt, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMsg);
  } catch (e) {
    showToast('ไม่สามารถคัดลอกอัตโนมัติได้');
  }
  document.body.removeChild(ta);
}
