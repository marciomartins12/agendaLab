const { Setting } = require('../models');

exports.getSettings = async (req, res) => {
  const facultyId = req.session.user.facultyId;
  const items = await Setting.findAll({ where: { facultyId } });
  res.json({ settings: items });
};

exports.putSettings = async (req, res) => {
  const facultyId = req.session.user.facultyId;
  const { key, value } = req.body;
  let s = await Setting.findOne({ where: { facultyId, key } });
  if (!s) s = await Setting.create({ facultyId, key, value });
  else { s.value = value; await s.save(); }
  res.json({ setting: s });
};