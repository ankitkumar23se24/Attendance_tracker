function isAuthenticated(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
}

function isTeacher(req, res, next) {
  if (req.session.role !== "teacher") {
    return res.status(403).send("Access denied");
  }
  next();
}

module.exports = { isAuthenticated, isTeacher };
