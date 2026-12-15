// =========================================================================
// PUROnG Electric Pro — Central Google Sheets & Drive Backend (Code.gs)
// แอดมินติดตั้งครั้งเดียวในบัญชี Google กลาง — แยกชีตและโฟลเดอร์รายสมาชิกอัตโนมัติ
// =========================================================================

var SPREADSHEET_ID = ""; // เว้นว่างไว้ได้ถ้าเปิด Apps Script จากไฟล์ Google Sheet นั้นโดยตรง
var MASTER_FOLDER_NAME = "PUROnG_Electric_Central_Slips";

function getDb() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function getMasterFolder() {
  var folders = DriveApp.getFoldersByName(MASTER_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(MASTER_FOLDER_NAME);
}

function getUserSubfolder(email) {
  var parent = getMasterFolder();
  var subName = email.toLowerCase().trim();
  var subs = parent.getFoldersByName(subName);
  if (subs.hasNext()) return subs.next();
  return parent.createFolder(subName);
}

function sanitizeTabName(email) {
  return email.toLowerCase().trim().replace(/[^a-z0-9]/g, "_").substring(0, 45);
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#0f172a").setFontColor("#ffffff");
    }
  }
  return sheet;
}

function hashPassword(pass, salt) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ":" + pass);
  return raw.map(function(b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? "0" + v : v;
  }).join("");
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  return jsonOut({ status: "ok", service: "PUROnG Electric Pro Central Cloud" });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var action = req.action || "save_doc";
    var ss = getDb();

    if (action === "ping") {
      return jsonOut({ status: "ok", message: "เชื่อมต่อระบบคลาวด์กลาง PUROnG Electric Pro สำเร็จ" });
    }

    var userHeaders = ["Email", "Name", "Phone", "PassHash", "Salt", "SheetTab", "FolderUrl", "CreatedAt", "LastLogin"];
    var usersSheet = getOrCreateSheet(ss, "Users", userHeaders);
    var docHeaders = ["Timestamp", "Email", "MemberName", "DocType", "DocNo", "Customer", "TotalAmount", "DepositAmount", "ItemsSummary", "SlipLinks"];
    var masterSheet = getOrCreateSheet(ss, "Master_All", docHeaders);

    if (action === "register") {
      var email = (req.email || "").toLowerCase().trim();
      var name = (req.name || "").trim();
      var phone = (req.phone || "").trim();
      var pass = (req.password || "").trim();
      if (!email || !name || pass.length < 4) {
        return jsonOut({ status: "error", message: "กรุณากรอกข้อมูลให้ครบและรหัสผ่านอย่างน้อย 4 ตัว" });
      }

      var data = usersSheet.getDataRange().getValues();
      for (var i = 1; i < data.length; i++) {
        if ((data[i][0] || "").toLowerCase() === email) {
          return jsonOut({ status: "error", message: "อีเมลนี้สมัครสมาชิกไว้แล้ว กรุณาเข้าสู่ระบบ" });
        }
      }

      var salt = Utilities.getUuid().substring(0, 8);
      var pHash = hashPassword(pass, salt);
      var tabName = sanitizeTabName(email);
      getOrCreateSheet(ss, tabName, docHeaders);
      var folder = getUserSubfolder(email);
      var now = new Date().toLocaleString("th-TH");

      usersSheet.appendRow([email, name, phone, pHash, salt, tabName, folder.getUrl(), now, now]);
      return jsonOut({ status: "ok", user: { email: email, name: name, phone: phone, passHash: pHash, sheetTab: tabName } });
    }

    if (action === "login") {
      var email = (req.email || "").toLowerCase().trim();
      var pass = (req.password || "").trim();
      var data = usersSheet.getDataRange().getValues();
      for (var i = 1; i < data.length; i++) {
        if ((data[i][0] || "").toLowerCase() === email) {
          var pHash = hashPassword(pass, data[i][4]);
          if (pHash === data[i][3]) {
            usersSheet.getRange(i + 1, 9).setValue(new Date().toLocaleString("th-TH"));
            return jsonOut({ status: "ok", user: { email: email, name: data[i][1], phone: data[i][2], passHash: pHash, sheetTab: data[i][5] } });
          }
          return jsonOut({ status: "error", message: "รหัสผ่านไม่ถูกต้อง" });
        }
      }
      return jsonOut({ status: "error", message: "ไม่พบบัญชีอีเมลนี้ในระบบ กรุณาสมัครสมาชิกก่อน" });
    }

    if (action === "forgot_password") {
      var email = (req.email || "").toLowerCase().trim();
      var data = usersSheet.getDataRange().getValues();
      var found = false;
      for (var i = 1; i < data.length; i++) {
        if ((data[i][0] || "").toLowerCase() === email) { found = true; break; }
      }
      if (!found) return jsonOut({ status: "error", message: "ไม่พบอีเมลนี้ในระบบ" });

      var otp = String(Math.floor(100000 + Math.random() * 900000));
      PropertiesService.getScriptProperties().setProperty("OTP_" + email, otp + "|" + (Date.now() + 15 * 60 * 1000));
      MailApp.sendEmail(email, "รหัส OTP กู้คืนรหัสผ่าน — PUROnG Electric Pro", "รหัส OTP ของคุณคือ: " + otp + "\n(รหัสมีอายุ 15 นาที)");
      return jsonOut({ status: "ok", message: "ส่งรหัส OTP ไปที่ " + email + " แล้ว" });
    }

    if (action === "reset_password") {
      var email = (req.email || "").toLowerCase().trim();
      var otp = (req.otp || "").trim();
      var newPass = (req.newPassword || "").trim();
      var saved = PropertiesService.getScriptProperties().getProperty("OTP_" + email);
      if (!saved) return jsonOut({ status: "error", message: "กรุณากดขอรหัส OTP ใหม่" });
      var parts = saved.split("|");
      if (parts[0] !== otp || Date.now() > Number(parts[1])) {
        return jsonOut({ status: "error", message: "รหัส OTP ไม่ถูกต้องหรือหมดอายุ" });
      }

      var data = usersSheet.getDataRange().getValues();
      for (var i = 1; i < data.length; i++) {
        if ((data[i][0] || "").toLowerCase() === email) {
          var newSalt = Utilities.getUuid().substring(0, 8);
          var newHash = hashPassword(newPass, newSalt);
          usersSheet.getRange(i + 1, 4).setValue(newHash);
          usersSheet.getRange(i + 1, 5).setValue(newSalt);
          PropertiesService.getScriptProperties().deleteProperty("OTP_" + email);
          return jsonOut({ status: "ok", message: "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว" });
        }
      }
      return jsonOut({ status: "error", message: "ไม่พบบัญชีผู้ใช้" });
    }

    if (action === "update_profile") {
      var email = (req.email || "").toLowerCase().trim();
      var passHash = (req.passHash || "").trim();
      var newName = (req.name || "").trim();
      var newPhone = (req.phone || "").trim();
      var newPass = (req.newPassword || "").trim();
      if (!email || !newName) {
        return jsonOut({ status: "error", message: "กรุณากรอกชื่อ-นามสกุล / ชื่อช่าง" });
      }
      var data = usersSheet.getDataRange().getValues();
      for (var i = 1; i < data.length; i++) {
        if ((data[i][0] || "").toLowerCase() === email) {
          if (passHash && data[i][3] !== passHash) {
            return jsonOut({ status: "error", message: "การยืนยันตัวตนไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่" });
          }
          usersSheet.getRange(i + 1, 2).setValue(newName);
          usersSheet.getRange(i + 1, 3).setValue(newPhone);
          var outHash = data[i][3];
          if (newPass && newPass.length >= 4) {
            var nSalt = Utilities.getUuid().substring(0, 8);
            outHash = hashPassword(newPass, nSalt);
            usersSheet.getRange(i + 1, 4).setValue(outHash);
            usersSheet.getRange(i + 1, 5).setValue(nSalt);
          }
          return jsonOut({
            status: "ok",
            message: "อัปเดตข้อมูลสมาชิกในระบบกลางเรียบร้อยแล้ว",
            user: { email: email, name: newName, phone: newPhone, passHash: outHash, sheetTab: data[i][5] }
          });
        }
      }
      return jsonOut({ status: "error", message: "ไม่พบบัญชีสมาชิกในระบบ" });
    }

    // VERIFY MEMBER TOKEN FOR SAVE_DOC & GET_MY_DOCS
    var authEmail = (req.email || "").toLowerCase().trim();
    var authHash = (req.passHash || "").trim();
    var uRows = usersSheet.getDataRange().getValues();
    var validUser = null;
    for (var j = 1; j < uRows.length; j++) {
      if ((uRows[j][0] || "").toLowerCase() === authEmail && uRows[j][3] === authHash) {
        validUser = { email: authEmail, name: uRows[j][1], tabName: uRows[j][5] || sanitizeTabName(authEmail) };
        break;
      }
    }
    if (!validUser) return jsonOut({ status: "error", message: "สิทธิ์การเข้าถึงไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่" });

    if (action === "save_doc") {
      var folder = getUserSubfolder(validUser.email);
      var slipUrls = [];
      var slips = req.slips || [];
      for (var s = 0; s < slips.length; s++) {
        var b64 = slips[s].split(",")[1];
        if (b64) {
          var blob = Utilities.newBlob(Utilities.base64Decode(b64), "image/jpeg", (req.docNo || "DOC") + "_slip_" + (s + 1) + ".jpg");
          var file = folder.createFile(blob);
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
          slipUrls.push(file.getUrl());
        }
      }
      var row = [
        new Date().toLocaleString("th-TH"),
        validUser.email,
        validUser.name,
        req.docType || "",
        req.docNo || "",
        req.customer || "",
        req.totalAmount || 0,
        req.depositAmount || 0,
        req.itemsSummary || "",
        slipUrls.join(" , ")
      ];
      var userTab = getOrCreateSheet(ss, validUser.tabName, docHeaders);
      userTab.appendRow(row);
      masterSheet.appendRow(row);
      return jsonOut({ status: "ok", message: "บันทึกเอกสารและอัปโหลดสลิป (" + slipUrls.length + " รูป) เรียบร้อยแล้ว" });
    }

    if (action === "get_my_docs") {
      var userTab = getOrCreateSheet(ss, validUser.tabName, docHeaders);
      var rows = userTab.getDataRange().getValues();
      var docs = [];
      for (var r = rows.length - 1; r >= 1 && docs.length < 30; r--) {
        docs.push({
          date: rows[r][0],
          docType: rows[r][3],
          docNo: rows[r][4],
          customer: rows[r][5],
          total: rows[r][6],
          slips: rows[r][9]
        });
      }
      return jsonOut({ status: "ok", docs: docs });
    }

    if (action === "get_all_docs") {
      if (String(validUser.email).toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        return jsonOut({ status: "error", message: "เฉพาะแอดมินเท่านั้น" });
      }
      var rows = masterSheet.getDataRange().getValues();
      var docs = [];
      for (var r = rows.length - 1; r >= 1 && docs.length < 150; r--) {
        docs.push({
          date: rows[r][0],
          email: rows[r][1],
          name: rows[r][2],
          docType: rows[r][3],
          docNo: rows[r][4],
          customer: rows[r][5],
          total: rows[r][6],
          deposit: rows[r][7],
          slips: rows[r][9]
        });
      }
      return jsonOut({ status: "ok", docs: docs });
    }

    return jsonOut({ status: "error", message: "Unknown action" });
  } catch (err) {
    return jsonOut({ status: "error", message: err.toString() });
  }
}
