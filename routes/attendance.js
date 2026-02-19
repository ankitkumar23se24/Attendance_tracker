const express = require("express");
const router = express.Router();

const { getTakeAttendance, postTakeAttendance } = require("../controller/attendance");
const { isAuthenticated, isTeacher } = require("../middlewares/auth");

// Show attendance form
router.get("/take-attendance", isAuthenticated, isTeacher, getTakeAttendance);

// Submit attendance
router.post("/take-attendance", isAuthenticated, isTeacher, postTakeAttendance);

module.exports = router;
