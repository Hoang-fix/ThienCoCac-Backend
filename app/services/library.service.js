const { ObjectId } = require("mongodb");

const FREE_BORROW_DAYS_PER_YEAR = 100;
const RENTAL_PACKAGES = {
  3: 12000,
  7: 20000,
  14: 30000,
  30: 50000,
};

class LibraryService {
  constructor(client) {
    this.db = client.db();
    this.NhaXuatBan = this.db.collection("nhaxuatban");
    this.TheLoai = this.db.collection("theloai");
    this.Sach = this.db.collection("sach");
    this.DocGia = this.db.collection("docgia");
    this.NhanVien = this.db.collection("nhanvien");
    this.TheoDoiMuonSach = this.db.collection("theodoimuonsach");
  }

  // ==================== 1. NHÀ XUẤT BẢN (NHAXUATBAN) ====================
  async getAllPublishers() {
    return await this.NhaXuatBan.find({}).toArray();
  }

  async createPublisher(payload) {
    const maNXB = (payload.MANXB || `NXB${Date.now().toString().slice(-4)}`).trim();
    const tenNXB = (payload.TENNXB || "").trim();
    const diaChi = (payload.DIACHI || "").trim();

    if (!tenNXB) throw new Error("Tên Nhà xuất bản không được để trống!");

    const duplicate = await this.NhaXuatBan.findOne({
      $or: [
        { MANXB: { $regex: new RegExp(`^${maNXB}$`, "i") } },
        { TENNXB: { $regex: new RegExp(`^${tenNXB}$`, "i") } },
      ],
    });
    if (duplicate) {
      throw new Error(`Mã NXB "${maNXB}" hoặc Tên NXB "${tenNXB}" đã tồn tại trong hệ thống!`);
    }

    const doc = { MANXB: maNXB, TENNXB: tenNXB, DIACHI: diaChi };
    const result = await this.NhaXuatBan.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async updatePublisher(id, payload) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const oldPub = await this.NhaXuatBan.findOne(filter);
    if (!oldPub) throw new Error("Không tìm thấy Nhà xuất bản cần cập nhật!");

    const maNXB = (payload.MANXB || oldPub.MANXB).trim();
    const tenNXB = (payload.TENNXB || "").trim();
    const diaChi = (payload.DIACHI || "").trim();

    if (!tenNXB) throw new Error("Tên Nhà xuất bản không được để trống!");

    const duplicate = await this.NhaXuatBan.findOne({
      _id: { $ne: oldPub._id },
      $or: [
        { MANXB: { $regex: new RegExp(`^${maNXB}$`, "i") } },
        { TENNXB: { $regex: new RegExp(`^${tenNXB}$`, "i") } },
      ],
    });
    if (duplicate) {
      throw new Error("Mã NXB hoặc Tên NXB bị trùng với một Nhà xuất bản khác!");
    }

    const updated = await this.NhaXuatBan.findOneAndUpdate(
      filter,
      { $set: { MANXB: maNXB, TENNXB: tenNXB, DIACHI: diaChi } },
      { returnDocument: "after" }
    );

    // Đồng bộ tên NXB mới sang toàn bộ đầu sách đang liên kết
    if (oldPub.TENNXB !== tenNXB) {
      await this.Sach.updateMany(
        { MANXB: oldPub.TENNXB },
        { $set: { MANXB: tenNXB } }
      );
    }

    return updated;
  }

  async deletePublisher(id) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const pub = await this.NhaXuatBan.findOne(filter);
    if (!pub) throw new Error("Không tìm thấy Nhà xuất bản!");

    // Chặn xóa nếu đang có sách liên kết với NXB này
    const linkedBooksCount = await this.Sach.countDocuments({
      $or: [{ MANXB: pub.TENNXB }, { MANXB: pub.MANXB }],
    });
    if (linkedBooksCount > 0) {
      throw new Error(
        `Không thể xóa "${pub.TENNXB}" vì hiện có ${linkedBooksCount} đầu sách thuộc Nhà xuất bản này!`
      );
    }

    return await this.NhaXuatBan.findOneAndDelete(filter);
  }

  // ==================== 1.5. THỂ LOẠI SÁCH (THELOAI) ====================
  async getAllGenres() {
    return await this.TheLoai.find({}).toArray();
  }

  async createGenre(payload) {
    const maTL = (payload.MATL || `TL${Date.now().toString().slice(-3)}`).trim();
    const tenTL = (payload.TENTHELOAI || "").trim();
    const icon = (payload.ICON || "fas fa-bookmark").trim();
    const moTa = (payload.MOTA || "").trim();

    if (!tenTL) throw new Error("Tên Thể loại không được để trống!");

    const duplicate = await this.TheLoai.findOne({
      $or: [
        { MATL: { $regex: new RegExp(`^${maTL}$`, "i") } },
        { TENTHELOAI: { $regex: new RegExp(`^${tenTL}$`, "i") } },
      ],
    });
    if (duplicate) {
      throw new Error(`Mã thể loại "${maTL}" hoặc Tên thể loại "${tenTL}" đã tồn tại!`);
    }

    const doc = { MATL: maTL, TENTHELOAI: tenTL, ICON: icon, MOTA: moTa };
    const result = await this.TheLoai.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async updateGenre(id, payload) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const oldGenre = await this.TheLoai.findOne(filter);
    if (!oldGenre) throw new Error("Không tìm thấy Thể loại cần cập nhật!");

    const maTL = (payload.MATL || oldGenre.MATL).trim();
    const tenTL = (payload.TENTHELOAI || "").trim();
    const icon = (payload.ICON || oldGenre.ICON || "fas fa-bookmark").trim();
    const moTa = (payload.MOTA || "").trim();

    if (!tenTL) throw new Error("Tên Thể loại không được để trống!");

    const duplicate = await this.TheLoai.findOne({
      _id: { $ne: oldGenre._id },
      $or: [
        { MATL: { $regex: new RegExp(`^${maTL}$`, "i") } },
        { TENTHELOAI: { $regex: new RegExp(`^${tenTL}$`, "i") } },
      ],
    });
    if (duplicate) {
      throw new Error("Mã thể loại hoặc Tên thể loại bị trùng với thể loại khác!");
    }

    const updated = await this.TheLoai.findOneAndUpdate(
      filter,
      { $set: { MATL: maTL, TENTHELOAI: tenTL, ICON: icon, MOTA: moTa } },
      { returnDocument: "after" }
    );

    // Tự động đồng bộ tên thể loại mới sang tất cả đầu sách liên quan
    if (oldGenre.TENTHELOAI !== tenTL) {
      await this.Sach.updateMany(
        { THELOAI: oldGenre.TENTHELOAI },
        { $set: { THELOAI: tenTL } }
      );
    }

    return updated;
  }

  async deleteGenre(id) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const genre = await this.TheLoai.findOne(filter);
    if (!genre) throw new Error("Không tìm thấy Thể loại!");

    // Chặn xóa nếu đang có sách thuộc thể loại này
    const linkedBooksCount = await this.Sach.countDocuments({
      THELOAI: genre.TENTHELOAI,
    });
    if (linkedBooksCount > 0) {
      throw new Error(
        `Không thể xóa thể loại "${genre.TENTHELOAI}" vì hiện có ${linkedBooksCount} đầu sách thuộc thể loại này!`
      );
    }

    return await this.TheLoai.findOneAndDelete(filter);
  }

  async verifyGenreExists(genreValue) {
    const val = (genreValue || "").trim();
    if (!val) throw new Error("Vui lòng chọn Thể loại cho cuốn sách!");
    const genre = await this.TheLoai.findOne({
      $or: [{ TENTHELOAI: val }, { MATL: val }],
    });
    if (!genre) {
      throw new Error(
        `Thể loại "${val}" chưa có trong danh mục! Vui lòng thêm Thể loại trước khi gắn cho sách.`
      );
    }
    return genre.TENTHELOAI;
  }

  // ==================== 2. SÁCH (SACH) ====================
  async getAllBooks(keyword = "", theloai = "") {
    const conditions = [];
    if (keyword) {
      const regex = new RegExp(keyword, "i");
      conditions.push({
        $or: [
          { TENSACH: { $regex: regex } },
          { TACGIA: { $regex: regex } },
          { MASACH: { $regex: regex } },
          { THELOAI: { $regex: regex } },
          { MANXB: { $regex: regex } },
        ],
      });
    }
    if (theloai && theloai !== "Tất cả") {
      conditions.push({ THELOAI: theloai });
    }
    const filter = conditions.length > 0 ? { $and: conditions } : {};
    return await this.Sach.find(filter).toArray();
  }

  async getBookById(id) {
    const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { MASACH: id };
    return await this.Sach.findOne(filter);
  }

  async verifyPublisherExists(nxbValue) {
    const val = (nxbValue || "").trim();
    if (!val) {
      throw new Error("Vui lòng chọn Nhà xuất bản cho cuốn sách!");
    }
    const pub = await this.NhaXuatBan.findOne({
      $or: [{ TENNXB: val }, { MANXB: val }],
    });
    if (!pub) {
      throw new Error(
        `Nhà xuất bản "${val}" chưa có trong danh mục! Vui lòng thêm Nhà xuất bản trước khi gắn cho sách.`
      );
    }
    return pub.TENNXB;
  }

  validateBookNumbers(payload) {
    const donGia = Number(payload.DONGIA);
    const soQuyen = Number(payload.SOQUYEN);
    const namXB = Number(payload.NAMXUATBAN);
    const soTrang = Number(payload.SOTRANG || 250);

    if (isNaN(donGia) || donGia < 0) throw new Error("Đơn giá sách phải lớn hơn hoặc bằng 0!");
    if (isNaN(soQuyen) || soQuyen < 0) throw new Error("Số quyển trong kho không được nhỏ hơn 0!");
    if (isNaN(namXB) || namXB < 1800 || namXB > new Date().getFullYear() + 1) {
      throw new Error("Năm xuất bản không hợp lệ!");
    }
    if (isNaN(soTrang) || soTrang <= 0) throw new Error("Số trang sách phải lớn hơn 0!");

    return { donGia, soQuyen, namXB, soTrang };
  }

  async createBook(payload) {
    const maSach = (payload.MASACH || `MS${Date.now().toString().slice(-4)}`).trim();
    const tenSach = (payload.TENSACH || "").trim();
    if (!tenSach) throw new Error("Tên sách không được để trống!");

    const duplicate = await this.Sach.findOne({
      MASACH: { $regex: new RegExp(`^${maSach}$`, "i") },
    });
    if (duplicate) {
      throw new Error(`Mã sách "${maSach}" đã tồn tại! Vui lòng sử dụng mã sách khác.`);
    }

    // Kiểm tra liên kết NXB bắt buộc phải tồn tại trong NHAXUATBAN
    const validPublisherName = await this.verifyPublisherExists(payload.MANXB);
    const validGenreName = await this.verifyGenreExists(payload.THELOAI);
    const { donGia, soQuyen, namXB, soTrang } = this.validateBookNumbers(payload);

    const doc = {
      MASACH: maSach,
      TENSACH: tenSach,
      THELOAI: payload.THELOAI || "Văn học Việt Nam",
      DONGIA: donGia,
      SOQUYEN: soQuyen,
      NAMXUATBAN: namXB,
      MANXB: validPublisherName,
      TACGIA: (payload.TACGIA || "").trim(),
      SOTRANG: soTrang,
      NGONNGU: (payload.NGONNGU || "Tiếng Việt").trim(),
      NOIBAT: Boolean(payload.NOIBAT),
      MOTA: (payload.MOTA || "").trim() || "Đang cập nhật phần giới thiệu chi tiết cho tác phẩm này.",
      HINHANH: (payload.HINHANH || "").trim(),
    };
    const result = await this.Sach.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async updateBook(id, payload) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const oldBook = await this.Sach.findOne(filter);
    if (!oldBook) throw new Error("Không tìm thấy đầu sách cần chỉnh sửa!");

    const maSach = (payload.MASACH || oldBook.MASACH).trim();
    const tenSach = (payload.TENSACH || "").trim();
    if (!tenSach) throw new Error("Tên sách không được để trống!");

    const duplicate = await this.Sach.findOne({
      _id: { $ne: oldBook._id },
      MASACH: { $regex: new RegExp(`^${maSach}$`, "i") },
    });
    if (duplicate) {
      throw new Error(`Mã sách "${maSach}" đã trùng với một đầu sách khác!`);
    }

    const validPublisherName = await this.verifyPublisherExists(payload.MANXB);
    const validGenreName = await this.verifyGenreExists(payload.THELOAI);
    const { donGia, soQuyen, namXB, soTrang } = this.validateBookNumbers(payload);

    const update = {
      $set: {
        MASACH: maSach,
        TENSACH: tenSach,
        THELOAI: payload.THELOAI || "Văn học Việt Nam",
        DONGIA: donGia,
        SOQUYEN: soQuyen,
        NAMXUATBAN: namXB,
        MANXB: validPublisherName,
        TACGIA: (payload.TACGIA || "").trim(),
        SOTRANG: soTrang,
        NGONNGU: (payload.NGONNGU || "Tiếng Việt").trim(),
        NOIBAT: Boolean(payload.NOIBAT),
        MOTA: (payload.MOTA || "").trim(),
        HINHANH: (payload.HINHANH || "").trim(),
      },
    };
    const updated = await this.Sach.findOneAndUpdate(filter, update, {
      returnDocument: "after",
    });

    // Đồng bộ tên/mã sách sang bảng phiếu mượn nếu có thay đổi
    if (oldBook.MASACH !== maSach || oldBook.TENSACH !== tenSach) {
      await this.TheoDoiMuonSach.updateMany(
        { MASACH: oldBook.MASACH },
        { $set: { MASACH: maSach, TENSACH: tenSach } }
      );
    }

    return updated;
  }

  async deleteBook(id) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const book = await this.Sach.findOne(filter);
    if (!book) throw new Error("Không tìm thấy sách cần xóa!");

    // Chặn xóa sách đang có độc giả mượn chưa trả
    const activeBorrowCount = await this.TheoDoiMuonSach.countDocuments({
      MASACH: book.MASACH,
      TRANGTHAI: "Đang mượn",
    });
    if (activeBorrowCount > 0) {
      throw new Error(
        `Không thể xóa sách "${book.TENSACH}" vì hiện đang có ${activeBorrowCount} phiếu mượn chưa trả!`
      );
    }

    return await this.Sach.findOneAndDelete(filter);
  }

  // ==================== 3. ĐỘC GIẢ (DOCGIA) ====================
  async registerReader(payload) {
    const dienThoai = (payload.DIENTHOAI || "").trim();
    const existing = await this.DocGia.findOne({ DIENTHOAI: dienThoai });
    if (existing) {
      throw new Error("Số điện thoại này đã được đăng ký!");
    }
    const doc = {
      MADOCGIA: payload.MADOCGIA || `DG${Date.now().toString().slice(-4)}`,
      HOLOT: (payload.HOLOT || "").trim(),
      TEN: (payload.TEN || "").trim(),
      NGAYSINH: payload.NGAYSINH || "",
      PHAI: payload.PHAI || "Nam",
      DIACHI: (payload.DIACHI || "").trim(),
      DIENTHOAI: dienThoai,
      PASSWORD: payload.PASSWORD,
    };
    const result = await this.DocGia.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async loginReader(dienthoai, password) {
    return await this.DocGia.findOne({
      $or: [{ DIENTHOAI: dienthoai }, { MADOCGIA: dienthoai }],
      PASSWORD: password,
    });
  }

  async getAllReaders() {
    const readers = await this.DocGia.find({}).toArray();
    const enriched = await Promise.all(
      readers.map(async (r) => {
        const quota = await this.getReaderQuota(r.MADOCGIA);
        return {
          ...r,
          USED_FREE_DAYS: quota.usedDays,
          REMAINING_FREE_DAYS: quota.remainingDays,
        };
      })
    );
    return enriched;
  }

  async updateReader(id, payload) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const existing = await this.DocGia.findOne(filter);
    if (!existing) throw new Error("Không tìm thấy Độc giả!");

    const holot = (payload.HOLOT ?? existing.HOLOT ?? "").trim();
    const ten = (payload.TEN ?? existing.TEN ?? "").trim();
    const dienthoai = (payload.DIENTHOAI ?? existing.DIENTHOAI ?? "").trim();

    if (!holot || !ten || !dienthoai) {
      throw new Error("Họ lót, Tên và Số điện thoại không được để trống!");
    }

    // Kiểm tra trùng số điện thoại với các độc giả khác
    const duplicatePhone = await this.DocGia.findOne({
      DIENTHOAI: dienthoai,
      _id: { $ne: existing._id },
    });
    if (duplicatePhone) {
      throw new Error("Số điện thoại này đã được đăng ký cho độc giả khác!");
    }

    const updateData = {
      HOLOT: holot,
      TEN: ten,
      NGAYSINH: payload.NGAYSINH ?? existing.NGAYSINH ?? "",
      PHAI: payload.PHAI || existing.PHAI || "Nam",
      DIACHI: (payload.DIACHI ?? existing.DIACHI ?? "").trim(),
      DIENTHOAI: dienthoai,
    };

    // Chỉ đổi mật khẩu nếu Admin có nhập mật khẩu mới
    if (payload.PASSWORD && payload.PASSWORD.trim() !== "") {
      if (payload.PASSWORD.trim().length < 6) {
        throw new Error("Mật khẩu mới phải có ít nhất 6 ký tự!");
      }
      updateData.PASSWORD = payload.PASSWORD.trim();
    }

    await this.DocGia.updateOne(filter, { $set: updateData });

    // Đồng bộ họ tên mới sang các phiếu mượn/thuê liên quan
    const oldFullName = `${existing.HOLOT || ""} ${existing.TEN || ""}`.trim();
    const newFullName = `${holot} ${ten}`.trim();
    if (newFullName !== oldFullName) {
      await this.TheoDoiMuonSach.updateMany(
        { MADOCGIA: existing.MADOCGIA },
        { $set: { TEN_DOCGIA: newFullName } }
      );
    }

    return await this.DocGia.findOne(filter);
  }

  

  async deleteReader(id) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const reader = await this.DocGia.findOne(filter);
    if (!reader) throw new Error("Không tìm thấy Độc giả!");

    const activeBorrowCount = await this.TheoDoiMuonSach.countDocuments({
      MADOCGIA: reader.MADOCGIA,
      TRANGTHAI: "Đang mượn",
    });
    if (activeBorrowCount > 0) {
      throw new Error(
        `Không thể xóa độc giả "${reader.HOLOT} ${reader.TEN}" vì đang giữ ${activeBorrowCount} quyển sách chưa trả!`
      );
    }

    return await this.DocGia.findOneAndDelete(filter);
  }

  // ==================== 4. NHÂN VIÊN / ADMIN (NhanVien) ====================
  async loginStaff(msnv, password) {
    return await this.NhanVien.findOne({
      $or: [{ MSNV: msnv }, { SoDienThoai: msnv }],
      Password: password,
    });
  }

  async getAllStaff() {
    return await this.NhanVien.find({}).toArray();
  }

  async createStaff(payload) {
    const msnv = (payload.MSNV || `NV${Date.now().toString().slice(-4)}`).trim();
    const existing = await this.NhanVien.findOne({
      MSNV: { $regex: new RegExp(`^${msnv}$`, "i") },
    });
    if (existing) {
      throw new Error("Mã số nhân viên (MSNV) đã tồn tại!");
    }
    const doc = {
      MSNV: msnv,
      HoTenNV: (payload.HoTenNV || "").trim(),
      Password: payload.Password || "123456",
      ChucVu: (payload.ChucVu || "Thủ thư").trim(),
      DiaChi: (payload.DiaChi || "").trim(),
      SoDienThoai: (payload.SoDienThoai || "").trim(),
    };
    const result = await this.NhanVien.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async updateStaff(id, payload) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const updateData = {
      HoTenNV: (payload.HoTenNV || "").trim(),
      ChucVu: (payload.ChucVu || "").trim(),
      DiaChi: (payload.DiaChi || "").trim(),
      SoDienThoai: (payload.SoDienThoai || "").trim(),
    };
    if (payload.Password && payload.Password.trim()) {
      updateData.Password = payload.Password.trim();
    }
    return await this.NhanVien.findOneAndUpdate(
      filter,
      { $set: updateData },
      { returnDocument: "after" }
    );
  }

  async deleteStaff(id) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const staff = await this.NhanVien.findOne(filter);
    if (!staff) throw new Error("Không tìm thấy nhân viên!");
    if (staff.MSNV === "admin") {
      throw new Error("Không thể xóa tài khoản Quản trị viên gốc (admin)!");
    }
    return await this.NhanVien.findOneAndDelete(filter);
  }

  // ==================== 5. THEO DÕI MƯỢN / THUÊ SÁCH (THEODOIMUONSACH) ====================
  getTodayVNStr() {
    const nowVN = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return nowVN.toISOString().split("T")[0];
  }
  
  calculateDaysBetween(startStr, endStr) {
    if (!startStr || !endStr) return 0;
    const start = new Date(startStr + "T00:00:00");
    const end = new Date(endStr + "T00:00:00");
    return Math.round((end - start) / 86400000);
  }

  addDaysToDateStr(dateStr, days) {
    const d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + Number(days));
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  calculateLateFee(ngayTra, compareDateStr = null) {
    if (!ngayTra) return { lateDays: 0, lateFee: 0 };
    const refDate = compareDateStr || this.getTodayVNStr();
    const lateDays = Math.max(0, this.calculateDaysBetween(ngayTra, refDate));

    let lateFee = 0;
    if (lateDays <= 0) {
      lateFee = 0;
    } else if (lateDays <= 2) {
      lateFee = lateDays * 2000; // 1 ngày = 2.000đ, 2 ngày = 4.000đ
    } else if (lateDays <= 6) {
      lateFee = 10000; // Mốc 3 ngày = 10.000đ
    } else if (lateDays <= 13) {
      lateFee = 20000; // Mốc 7 ngày = 20.000đ
    } else if (lateDays <= 29) {
      lateFee = 50000; // Mốc 14 ngày = 50.000đ
    } else {
      lateFee = 100000; // Mốc từ 30 ngày trở lên = 100.000đ
    }

    return { lateDays, lateFee };
  }

  async getReaderQuota(madocgia) {
    const currentYear = Number(this.getTodayVNStr().slice(0, 4));
    const records = await this.TheoDoiMuonSach.find({
      MADOCGIA: madocgia,
      LOAIGIAODICH: { $ne: "Thuê sách" },
    }).toArray();

    let usedDays = 0;
    for (const r of records) {
      const yearOfBorrow = r.NGAYMUON ? new Date(r.NGAYMUON).getFullYear() : currentYear;
      if (yearOfBorrow === currentYear) {
        const days =
          Number(r.SONGAY) > 0
            ? Number(r.SONGAY)
            : Math.max(1, this.calculateDaysBetween(r.NGAYMUON, r.NGAYTRA));
        usedDays += days;
      }
    }

    return {
      year: currentYear,
      totalLimit: FREE_BORROW_DAYS_PER_YEAR,
      usedDays,
      remainingDays: Math.max(0, FREE_BORROW_DAYS_PER_YEAR - usedDays),
    };
  }

  async createBorrow(payload) {
    // 1. Kiểm tra Độc giả tồn tại
    const reader = await this.DocGia.findOne({ MADOCGIA: payload.MADOCGIA });
    if (!reader) {
      throw new Error("Tài khoản Độc giả không tồn tại trong hệ thống!");
    }

    // 2. Kiểm tra Sách tồn tại và còn số quyển
    const book = await this.Sach.findOne({ MASACH: payload.MASACH });
    if (!book) {
      throw new Error("Không tìm thấy đầu sách này!");
    }
    if (book.SOQUYEN <= 0) {
      throw new Error("Sách này hiện đã hết trong kho, không thể mượn hoặc thuê!");
    }

    // 3. Kiểm tra số lượng đang giữ cùng lúc (tối đa 3 quyển) & chống mượn/thuê trùng 1 đầu sách
    const activeBorrows = await this.TheoDoiMuonSach.find({
      MADOCGIA: payload.MADOCGIA,
      TRANGTHAI: "Đang mượn",
    }).toArray();

    if (activeBorrows.length >= 3) {
      throw new Error("Mỗi độc giả chỉ được giữ tối đa 3 quyển sách (mượn/thuê) cùng lúc!");
    }

    if (activeBorrows.some((b) => b.MASACH === payload.MASACH)) {
      throw new Error(`Bạn hiện đang giữ cuốn "${book.TENSACH}" và chưa trả!`);
    }

    // 4. Phân luồng nghiệp vụ: Mượn sách (miễn phí 100 ngày/năm) vs Thuê sách (trả phí theo gói)
    const loaiGiaoDich = payload.LOAIGIAODICH === "Thuê sách" ? "Thuê sách" : "Mượn sách";
    const ngayMuon = payload.NGAYMUON || this.getTodayVNStr();
    let ngayTra = payload.NGAYTRA || "";
    let soNgay = 0;
    let phiThue = 0;

    if (loaiGiaoDich === "Thuê sách") {
      const goiThue = Number(payload.GOITHUE);
      if (!RENTAL_PACKAGES[goiThue]) {
        throw new Error("Gói thuê không hợp lệ! Vui lòng chọn gói 3, 7, 14 hoặc 30 ngày.");
      }
      soNgay = goiThue;
      phiThue = RENTAL_PACKAGES[goiThue];
      ngayTra = this.addDaysToDateStr(ngayMuon, soNgay);
    } else {
      if (!ngayTra || this.calculateDaysBetween(ngayMuon, ngayTra) <= 0) {
        throw new Error("Ngày hẹn trả phải lớn hơn ngày mượn!");
      }
      soNgay = this.calculateDaysBetween(ngayMuon, ngayTra);
      if (soNgay > 30) {
        throw new Error("Mỗi lượt mượn miễn phí tối đa 30 ngày!");
      }

      // Kiểm tra hạn mức 100 ngày mượn miễn phí/năm
      const quota = await this.getReaderQuota(reader.MADOCGIA);
      if (quota.remainingDays <= 0) {
        throw new Error(
          `Bạn đã dùng hết hạn mức ${quota.totalLimit} ngày mượn miễn phí trong năm ${quota.year}. Vui lòng chuyển sang hình thức Thuê sách!`
        );
      }
      if (soNgay > quota.remainingDays) {
        throw new Error(
          `Bạn chỉ còn ${quota.remainingDays} ngày mượn miễn phí trong năm ${quota.year} (không đủ cho ${soNgay} ngày). Hãy giảm số ngày mượn hoặc chọn gói Thuê sách!`
        );
      }
    }

    // 5. Trừ số lượng sách trong kho đi 1
    await this.Sach.updateOne({ MASACH: payload.MASACH }, { $inc: { SOQUYEN: -1 } });

    const doc = {
      MADOCGIA: reader.MADOCGIA,
      TEN_DOCGIA: `${reader.HOLOT} ${reader.TEN}`.trim(),
      MASACH: book.MASACH,
      TENSACH: book.TENSACH,
      HINHANH: book.HINHANH || "",
      LOAIGIAODICH: loaiGiaoDich,
      SONGAY: soNgay,
      PHITHUE: phiThue,
      SONGAYTRE: 0,
      PHIPHAT: 0,
      TONGTIEN: phiThue,
      NGAYMUON: ngayMuon,
      NGAYTRA: ngayTra,
      NGAYTHUCTRA: null,
      TRANGTHAI: "Đang mượn",
    };
    const result = await this.TheoDoiMuonSach.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async getAllBorrows(madocgia = "") {
    const filter = madocgia ? { MADOCGIA: madocgia } : {};
    const list = await this.TheoDoiMuonSach.find(filter).sort({ _id: -1 }).toArray();

    return list.map((item) => {
      const loai = item.LOAIGIAODICH || "Mượn sách";
      const phiThue = Number(item.PHITHUE) || 0;
      const soNgay =
        Number(item.SONGAY) > 0
          ? Number(item.SONGAY)
          : Math.max(1, this.calculateDaysBetween(item.NGAYMUON, item.NGAYTRA));

      if (item.TRANGTHAI === "Đã trả") {
        const phiPhat = Number(item.PHIPHAT) || 0;
        return {
          ...item,
          LOAIGIAODICH: loai,
          SONGAY: soNgay,
          PHITHUE: phiThue,
          SONGAYTRE: Number(item.SONGAYTRE) || 0,
          PHIPHAT: phiPhat,
          TONGTIEN: phiThue + phiPhat,
        };
      }

      // Tính phí trễ hạn tạm tính theo ngày hiện tại nếu vẫn đang mượn/thuê
      const { lateDays, lateFee } = this.calculateLateFee(item.NGAYTRA);
      return {
        ...item,
        LOAIGIAODICH: loai,
        SONGAY: soNgay,
        PHITHUE: phiThue,
        SONGAYTRE: lateDays,
        PHIPHAT: lateFee,
        TONGTIEN: phiThue + lateFee,
      };
    });
  }

  async updateBorrowStatus(id, status, returnDateStr = null) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const borrowRecord = await this.TheoDoiMuonSach.findOne(filter);
    if (!borrowRecord) {
      throw new Error("Không tìm thấy phiếu mượn/thuê!");
    }

    const actualReturnDate =
      status === "Đã trả"
        ? returnDateStr || this.getTodayVNStr()
        : null;

    let lateDays = 0;
    let lateFee = 0;
    const phiThue = Number(borrowRecord.PHITHUE) || 0;

    if (borrowRecord.TRANGTHAI !== "Đã trả" && status === "Đã trả") {
      await this.Sach.updateOne(
        { MASACH: borrowRecord.MASACH },
        { $inc: { SOQUYEN: 1 } }
      );
      const calc = this.calculateLateFee(borrowRecord.NGAYTRA, actualReturnDate);
      lateDays = calc.lateDays;
      lateFee = calc.lateFee;
    }

    return await this.TheoDoiMuonSach.findOneAndUpdate(
      filter,
      {
        $set: {
          TRANGTHAI: status,
          NGAYTHUCTRA: actualReturnDate,
          SONGAYTRE: lateDays,
          PHIPHAT: lateFee,
          TONGTIEN: phiThue + lateFee,
        },
      },
      { returnDocument: "after" }
    );
  }

  async deleteBorrow(id) {
    const filter = { _id: ObjectId.isValid(id) ? new ObjectId(id) : null };
    const borrowRecord = await this.TheoDoiMuonSach.findOne(filter);
    if (borrowRecord && borrowRecord.TRANGTHAI === "Đang mượn") {
      await this.Sach.updateOne(
        { MASACH: borrowRecord.MASACH },
        { $inc: { SOQUYEN: 1 } }
      );
    }
    return await this.TheoDoiMuonSach.findOneAndDelete(filter);
  }
}

module.exports = LibraryService;