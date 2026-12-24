import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, trim: true, maxlength: 2000 },
  image: { type: String },
  imagePublicId: { type: String },
  imageFormat: { type: String },
  clientMessageId: { type: String },
}, { timestamps: true });

messageSchema.index({ senderId: 1, receiverId: 1, _id: -1 });
messageSchema.index({ receiverId: 1, senderId: 1 });
messageSchema.index({ senderId: 1, clientMessageId: 1 }, {
  unique: true,
  partialFilterExpression: { clientMessageId: { $type: "string" } },
});

export default mongoose.model("Message", messageSchema);
