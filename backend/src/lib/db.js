import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const { MONGODB_URI } = process.env;
    if (!MONGODB_URI) throw new Error("MONGODB_URI is not set");

    const conn = await mongoose.connect(MONGODB_URI);
    console.log("Mongodb connected as ", conn.connection.host);
  } catch (e) {
    console.error("Mongodb failed to connect.");
    process.exit(1);
  }
};
