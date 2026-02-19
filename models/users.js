const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    role: {
      type: String,
      enum: ["student", "teacher", "admin"],
      required: true,
    },
    rollNumber: {
      type: String, // only for students
    },
    password: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);
const user= mongoose.model("User", userSchema);
module.exports =user

