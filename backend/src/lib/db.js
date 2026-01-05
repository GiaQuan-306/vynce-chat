import mongoose from "mongoose";

export const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI);
        console.log("Mongodb connected as ", conn.connection.host);
    } catch (e) {
        console.error("Mongodb failed to connect.");
        process.exit(1);
    }
}