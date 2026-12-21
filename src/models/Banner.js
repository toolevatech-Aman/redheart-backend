import mongoose from "mongoose";

// A home-page hero banner. Images live in Firebase Storage (uploaded from the
// admin); this document just stores the URLs and how/when to show it.
const bannerSchema = new mongoose.Schema(
  {
    title:        { type: String, default: "", trim: true },     // internal name, e.g. "Valentine's sale"
    imageDesktop: { type: String, required: true },              // https URL (used on all screens unless a mobile image is set)
    imageMobile:  { type: String, default: "" },                 // optional phone-specific image
    alt:          { type: String, default: "", trim: true },
    link:         { type: String, default: "/", trim: true },    // "/flowers/valentines-day" or a full https URL
    order:        { type: Number, default: 0 },                  // lower = first
    isActive:     { type: Boolean, default: true },
    startsAt:     { type: Date, default: null },                 // blank = from now
    endsAt:       { type: Date, default: null },                 // blank = until switched off
  },
  { timestamps: true }
);

export default mongoose.model("Banner", bannerSchema);
