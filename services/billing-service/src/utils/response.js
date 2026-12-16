function ok(res, data, message = "Success", status = 200) {
  return res.status(status).json({ success: true, message, data });
}
function fail(res, status, message) {
  return res.status(status).json({ success: false, message });
}
module.exports = { ok, fail };
