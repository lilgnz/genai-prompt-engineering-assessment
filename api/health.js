module.exports = (req, res) => {
  res.status(200).json({ ok: true, service: "nocturne-boards", time: new Date().toISOString() });
};
