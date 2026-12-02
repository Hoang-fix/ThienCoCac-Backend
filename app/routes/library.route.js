const express = require("express");
const ctrl = require("../controllers/library.controller");
const router = express.Router();

// Auth
router.post("/auth/register", ctrl.registerReader);
router.post("/auth/login", ctrl.login);

// Nhà xuất bản (NHAXUATBAN)
router.route("/publishers").get(ctrl.getAllPublishers).post(ctrl.createPublisher);
router.route("/publishers/:id").put(ctrl.updatePublisher).delete(ctrl.deletePublisher);

// Thể loại sách (THELOAI)
router.route("/genres").get(ctrl.getAllGenres).post(ctrl.createGenre);
router.route("/genres/:id").put(ctrl.updateGenre).delete(ctrl.deleteGenre);

// Sách (SACH)
router.route("/books").get(ctrl.getAllBooks).post(ctrl.createBook);
router.route("/books/:id").get(ctrl.getBookById).put(ctrl.updateBook).delete(ctrl.deleteBook);

// Độc giả (DOCGIA)
router.route("/readers").get(ctrl.getAllReaders);
router.route("/readers/:id").put(ctrl.updateReader).delete(ctrl.deleteReader);

router.route("/readers/:madocgia/quota").get(ctrl.getReaderQuota);

// Nhân viên (NhanVien)
router.route("/staff").get(ctrl.getAllStaff).post(ctrl.createStaff);
router.route("/staff/:id").put(ctrl.updateStaff).delete(ctrl.deleteStaff);

// Theo dõi mượn sách (THEODOIMUONSACH)
router.route("/borrows").get(ctrl.getAllBorrows).post(ctrl.createBorrow);
router.route("/borrows/:id").put(ctrl.updateBorrowStatus).delete(ctrl.deleteBorrow);

module.exports = router;