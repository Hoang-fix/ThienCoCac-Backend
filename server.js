const app = require("./app");
const config = require("./app/config");
const MongoDB = require("./app/utils/mongodb.util");
const { seedPublishers, seedGenres, seedBooks } = require("./app/data/seedBooks");

async function seedInitialData(client) {
  const db = client.db();

  // 1. Tạo sẵn 1 Nhân viên Admin mặc định nếu chưa có
  const staffCount = await db.collection("nhanvien").countDocuments();
  if (staffCount === 0) {
    await db.collection("nhanvien").insertOne({
      MSNV: "admin",
      HoTenNV: "Hà Hoàng Hùng (Admin)",
      Password: "123456",
      ChucVu: "Quản trị viên hệ thống",
      DiaChi: "Đại học Cần Thơ",
      SoDienThoai: "0912345678",
    });
    console.log("-> Đã tạo tài khoản Admin mặc định: MSNV = admin | Password = 123456");
  }

  // 2. Kiểm tra xem đã nạp bộ 30 sách có Thể loại & Mô tả hay chưa
  const hasRichBooks = await db.collection("sach").findOne({ THELOAI: { $exists: true } });
  if (!hasRichBooks) {
    await db.collection("nhaxuatban").deleteMany({});
    await db.collection("nhaxuatban").insertMany(seedPublishers);

    await db.collection("sach").deleteMany({});
    await db.collection("sach").insertMany(seedBooks);
    console.log(`-> Đã khởi tạo ${seedPublishers.length} Nhà xuất bản và ${seedBooks.length} đầu sách mẫu (5 thể loại)!`);
  }

  // 1.5. Tạo sẵn 5 Thể loại mặc định nếu bảng theloai chưa có dữ liệu
  const genreCount = await db.collection("theloai").countDocuments();
  if (genreCount === 0) {
    await db.collection("theloai").insertMany(seedGenres);
    console.log(`-> Đã khởi tạo ${seedGenres.length} Thể loại sách mặc định!`);
  }
}

async function startServer() {
  try {
    const client = await MongoDB.connect(config.db.uri);
    console.log("Connected to the database!");
    await seedInitialData(client);

    const PORT = config.app.port;
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}.`);
    });
  } catch (error) {
    console.log("Cannot connect to the database!", error);
    process.exit();
  }
}

startServer();