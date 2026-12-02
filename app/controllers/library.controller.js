const LibraryService = require("../services/library.service");
const MongoDB = require("../utils/mongodb.util");
const ApiError = require("../api-error");

const getService = () => new LibraryService(MongoDB.client);

// --- NHÀ XUẤT BẢN ---
exports.getAllPublishers = async (_req, res, next) => {
  try {
    return res.send(await getService().getAllPublishers());
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.createPublisher = async (req, res, next) => {
  if (!req.body?.TENNXB) return next(new ApiError(400, "Tên NXB không được trống"));
  try {
    return res.send(await getService().createPublisher(req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.updatePublisher = async (req, res, next) => {
  try {
    return res.send(await getService().updatePublisher(req.params.id, req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.deletePublisher = async (req, res, next) => {
  try {
    await getService().deletePublisher(req.params.id);
    return res.send({ message: "Đã xóa Nhà xuất bản thành công" });
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

// --- THỂ LOẠI SÁCH ---
exports.getAllGenres = async (_req, res, next) => {
  try {
    return res.send(await getService().getAllGenres());
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.createGenre = async (req, res, next) => {
  if (!req.body?.TENTHELOAI) return next(new ApiError(400, "Tên thể loại không được trống"));
  try {
    return res.send(await getService().createGenre(req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.updateGenre = async (req, res, next) => {
  try {
    return res.send(await getService().updateGenre(req.params.id, req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.deleteGenre = async (req, res, next) => {
  try {
    await getService().deleteGenre(req.params.id);
    return res.send({ message: "Đã xóa Thể loại thành công" });
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

// --- SÁCH ---
exports.getAllBooks = async (req, res, next) => {
  try {
    return res.send(await getService().getAllBooks(req.query.q || "", req.query.theloai || ""));
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.getBookById = async (req, res, next) => {
  try {
    const data = await getService().getBookById(req.params.id);
    if (!data) return next(new ApiError(404, "Không tìm thấy sách"));
    return res.send(data);
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.createBook = async (req, res, next) => {
  if (!req.body?.TENSACH) return next(new ApiError(400, "Tên sách không được trống"));
  try {
    return res.send(await getService().createBook(req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.updateBook = async (req, res, next) => {
  try {
    return res.send(await getService().updateBook(req.params.id, req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.deleteBook = async (req, res, next) => {
  try {
    await getService().deleteBook(req.params.id);
    return res.send({ message: "Đã xóa sách thành công" });
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

// --- ĐỘC GIẢ & ĐĂNG NHẬP ---
exports.registerReader = async (req, res, next) => {
  if (!req.body?.TEN || !req.body?.DIENTHOAI || !req.body?.PASSWORD) {
    return next(new ApiError(400, "Vui lòng nhập đầy đủ Tên, Số điện thoại và Mật khẩu"));
  }
  try {
    return res.send(await getService().registerReader(req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.login = async (req, res, next) => {
  const { username, password, role } = req.body;
  try {
    if (role === "admin") {
      const staff = await getService().loginStaff(username, password);
      if (!staff) return next(new ApiError(401, "Sai MSNV hoặc mật khẩu Quản trị viên!"));
      return res.send({ role: "admin", user: staff });
    } else {
      const reader = await getService().loginReader(username, password);
      if (!reader) return next(new ApiError(401, "Sai Số điện thoại/Mã ĐG hoặc mật khẩu!"));
      return res.send({ role: "reader", user: reader });
    }
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.getAllReaders = async (_req, res, next) => {
  try {
    return res.send(await getService().getAllReaders());
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.updateReader = async (req, res, next) => {
  try {
    const libraryService = new LibraryService(MongoDB.client);
    const updated = await libraryService.updateReader(req.params.id, req.body);
    return res.send(updated);
  } catch (error) {
    return next(new ApiError(400, error.message));
  }
};

exports.deleteReader = async (req, res, next) => {
  try {
    await getService().deleteReader(req.params.id);
    return res.send({ message: "Đã xóa độc giả thành công" });
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.getReaderQuota = async (req, res, next) => {
  try {
    return res.send(await getService().getReaderQuota(req.params.madocgia));
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

// --- NHÂN VIÊN ---
exports.getAllStaff = async (_req, res, next) => {
  try {
    return res.send(await getService().getAllStaff());
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.createStaff = async (req, res, next) => {
  try {
    return res.send(await getService().createStaff(req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.updateStaff = async (req, res, next) => {
  try {
    return res.send(await getService().updateStaff(req.params.id, req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.deleteStaff = async (req, res, next) => {
  try {
    await getService().deleteStaff(req.params.id);
    return res.send({ message: "Đã xóa nhân viên thành công" });
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

// --- MƯỢN TRẢ SÁCH ---
exports.createBorrow = async (req, res, next) => {
  try {
    return res.send(await getService().createBorrow(req.body));
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.getAllBorrows = async (req, res, next) => {
  try {
    return res.send(await getService().getAllBorrows(req.query.madocgia || ""));
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};

exports.updateBorrowStatus = async (req, res, next) => {
  try {
    return res.send(
      await getService().updateBorrowStatus(
        req.params.id,
        req.body.TRANGTHAI,
        req.body.NGAYTHUCTRA || null
      )
    );
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};

exports.deleteBorrow = async (req, res, next) => {
  try {
    await getService().deleteBorrow(req.params.id);
    return res.send({ message: "Đã xóa phiếu mượn thành công" });
  } catch (err) {
    return next(new ApiError(400, err.message));
  }
};