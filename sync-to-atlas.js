const { MongoClient } = require("mongodb");

// 1. Địa chỉ MongoDB trên máy tính cá nhân (nơi đang chứa ảnh bìa & tài khoản cũ)
const LOCAL_URI = "mongodb://127.0.0.1:27017/quanlymuonsach";

// 2. DÁN ĐÚNG CHUỖI MONGODB_URI (đang dùng trên Render) VÀO GIỮA HAI DẤU NGOẶC KÉP DƯỚI ĐÂY:
const ATLAS_URI = "mongodb+srv://chanlang0705_db_user:vjnFSw5L9jchTbGF@thiencocac.t53vvni.mongodb.net/quanlymuonsach?retryWrites=true&w=majority";

const COLLECTIONS = [
  "nhaxuatban",
  "theloai",
  "sach",
  "docgia",
  "nhanvien",
  "theodoimuonsach",
];

async function syncLocalToAtlas() {
  const localClient = new MongoClient(LOCAL_URI);
  const atlasClient = new MongoClient(ATLAS_URI);

  try {
    console.log("Dang ket noi MongoDB cuc bo...");
    await localClient.connect();
    const localDb = localClient.db("quanlymuonsach");

    // Kiem tra an toan: dam bao DB o may co du lieu truoc khi ghi de len Atlas
    const localBookCount = await localDb.collection("sach").countDocuments();
    if (localBookCount === 0) {
      console.error("Loi: Khong tim thay sach o MongoDB cuc bo. Huy dong bo!");
      return;
    }

    console.log("Dang ket noi MongoDB Atlas...");
    await atlasClient.connect();
    const atlasDb = atlasClient.db("quanlymuonsach");

    for (const name of COLLECTIONS) {
      const docs = await localDb.collection(name).find({}).toArray();
      await atlasDb.collection(name).deleteMany({});
      if (docs.length > 0) {
        await atlasDb.collection(name).insertMany(docs);
      }
      console.log(`✔ Da dong bo [${name}]: ${docs.length} ban ghi`);
    }

    console.log("\n=== HOAN TAT! TOAN BO DU LIEU DA LEN MONGODB ATLAS ===");
  } catch (err) {
    console.error("Co loi xay ra:", err.message);
  } finally {
    await localClient.close();
    await atlasClient.close();
  }
}

syncLocalToAtlas();