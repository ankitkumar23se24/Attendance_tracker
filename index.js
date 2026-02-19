const express = require("express");
const path = require("path");
const session = require("express-session");
const { connectToMongoDB } = require("./connect");

const app = express();
const PORT = 8001;

const staticRoute = require("./routes/staticRouter");
const userRoutes = require("./routes/user");
const classRoute = require("./routes/class");
const attendanceRoute = require("./routes/attendance");
const teacherRoutes = require("./routes/teacher");


connectToMongoDB("mongodb://127.0.0.1:27017/attendence_track")
  .then(() => console.log("MongoDB connected"));

app.set("view engine", "ejs");
app.set("views", path.resolve("./views"));

/* ---------------- MIDDLEWARES ---------------- */

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🔐 Session middleware (MUST be before routes)
app.use(
  session({
    secret: "attendance_secret_key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60, // 1 hour
    },
  })
);

// Optional: make session available in EJS
app.use((req, res, next) => {
  res.locals.userId = req.session.userId;
  res.locals.role = req.session.role;
  next();
});

/* ---------------- ROUTES ---------------- */

app.use("/", staticRoute);
app.use("/user", userRoutes);
app.use("/teacher", classRoute);
app.use("/attendance", attendanceRoute);
app.use("/teacher", teacherRoutes);

/* ---------------- SERVER ---------------- */

app.listen(PORT, () =>
  console.log(`Server started at PORT: ${PORT}`)
);
