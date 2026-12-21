import Banner from "../models/Banner.js";
import { invalidateCache } from "../middlewares/cacheMiddleware.js";

const bust = () => invalidateCache("/api/banners");

const isHttps = (u) => /^https:\/\/[^\s]+$/i.test(String(u || ""));
const isLink = (l) => /^\/[^\s]*$/.test(l) || /^https:\/\/[^\s]+$/i.test(l);

const clean = (b) => ({
  title: String(b.title || "").trim().slice(0, 120),
  imageDesktop: String(b.imageDesktop || "").trim(),
  imageMobile: String(b.imageMobile || "").trim(),
  alt: String(b.alt || "").trim().slice(0, 200),
  link: String(b.link || "/").trim() || "/",
  isActive: b.isActive !== false,
  startsAt: b.startsAt || null,
  endsAt: b.endsAt || null,
});

const validate = (d) => {
  const e = [];
  if (!isHttps(d.imageDesktop)) e.push("A banner image is required (https link)");
  if (d.imageMobile && !isHttps(d.imageMobile)) e.push("Mobile image must be an https link");
  if (!isLink(d.link)) e.push("Link must start with / (e.g. /flowers) or be a full https:// address");
  if (d.startsAt && d.endsAt && new Date(d.endsAt) <= new Date(d.startsAt)) e.push("End date must be after the start date");
  return e;
};

const statusOf = (b, now = Date.now()) => {
  if (!b.isActive) return "off";
  if (b.startsAt && new Date(b.startsAt).getTime() > now) return "scheduled";
  if (b.endsAt && new Date(b.endsAt).getTime() <= now) return "expired";
  return "live";
};

// Public — what the home page asks for. Never throws.
export const getActiveBanners = async (req, res) => {
  try {
    const rows = await Banner.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
    const now = Date.now();
    const data = rows
      .filter((b) => statusOf(b, now) === "live")
      .map((b) => ({ id: String(b._id), img: b.imageDesktop, imgMobile: b.imageMobile || "", alt: b.alt || b.title || "RedHeart", link: b.link || "/" }));
    res.json({ success: true, data });
  } catch (err) {
    console.error("getActiveBanners error:", err.message);
    res.json({ success: true, data: [] });
  }
};

export const listBanners = async (req, res) => {
  try {
    const rows = await Banner.find({}).sort({ order: 1, createdAt: 1 }).lean();
    res.json({ success: true, data: rows.map((b) => ({ ...b, status: statusOf(b) })) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createBanner = async (req, res) => {
  try {
    const data = clean(req.body);
    const errors = validate(data);
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(". ") });
    const last = await Banner.findOne({}).sort({ order: -1 }).lean();
    const row = await Banner.create({ ...data, order: (last?.order ?? -1) + 1 });
    bust();
    res.status(201).json({ success: true, data: { ...row.toObject(), status: statusOf(row) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateBanner = async (req, res) => {
  try {
    const data = clean(req.body);
    const errors = validate(data);
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(". ") });
    const row = await Banner.findByIdAndUpdate(req.params.id, { $set: data }, { new: true }).lean();
    if (!row) return res.status(404).json({ success: false, message: "Banner not found" });
    bust();
    res.json({ success: true, data: { ...row, status: statusOf(row) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Body: { ids: [id1, id2, ...] } in the new display order.
export const reorderBanners = async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
    if (!ids.length) return res.status(400).json({ success: false, message: "ids required" });
    await Banner.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i } } } })));
    bust();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteBanner = async (req, res) => {
  try {
    const row = await Banner.findByIdAndDelete(req.params.id).lean();
    if (!row) return res.status(404).json({ success: false, message: "Banner not found" });
    bust();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
