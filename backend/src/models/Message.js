import mongoose, { Mongoose } from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      require: true,
    },

    receiverId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      require: true,
    },

    text: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    image: {
      type: String,
    },
  },
  { timestamps: true } // createdAt, updatedAt
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
