const User = require("../models/users");
const Class = require("../models/subject"); 
const Attendance = require("../models/attandance"); 
const bcrypt = require("bcrypt");

// User signup
async function handleUserSignup(req, res) {
  try {
    const { name, email, password, role, rollNumber } = req.body;

    if (role === "student") {
      const rollRegex = /^23\/[A-Z]{2}\/\d{3}$/;
      if (!rollNumber || !rollRegex.test(rollNumber.toUpperCase())) {
        return res.render("signup", { error: "Roll number format invalid! Must be 23/XX/XXX" });
      }
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.render("signup", { error: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      rollNumber: role === "student" ? rollNumber : undefined,
    });

    return res.redirect("/login");
  } catch (err) {
    console.error(err);
    return res.render("signup", { error: "Something went wrong" });
  }
}

// User login
async function handleUserLogin(req, res) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.render("login", { error: "Invalid email or password" });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.render("login", { error: "Invalid email or password" });

    // ✅ Store user in session
    req.session.userId = user._id;
    req.session.role = user.role;
    req.session.user = user;

    if (user.role === "student") {
      const classes = await Class.find({ students: user._id });
      const attendance = await Attendance.find({ student: user._id }).populate("class");
      return res.render("student", { user, classes, attendance });
    }

   if (user.role === "teacher") {
  // Save user in session
  req.session.user = user;

  // Redirect to dashboard (no data needed here)
  return res.redirect("/teacher/dashboard");
}

    return res.send("Admin role not implemented");
  } catch (err) {
    console.error(err);
    return res.render("login", { error: "Something went wrong" });
  }
}

module.exports = { handleUserSignup, handleUserLogin };
