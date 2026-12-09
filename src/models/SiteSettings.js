import mongoose from "mongoose";

const defaultSettings = {
  brandName: "Novasa",
  subBrand: "Premium Streetwear Tshirt · Best Quality, Most Trending",
  tagline: "For women · @novasa.in",
  announcementBar:
    "✦ PREMIUM STREETWEAR TEES ✦ BEST QUALITY · MOST TRENDING ✦ GOTA, AHMEDABAD ✦ @novasa.in ✦",
  contact: {
    email: "",
    phone: "9904601485",
    whatsapp: "9904601485",
    addressLine1: "Sikotar Pan Parlour, Devnagar Gam Rd",
    addressLine2: "",
    city: "Gota",
    state: "Gujarat",
    pinCode: "382481",
    country: "India",
  },
  social: {
    instagramHandle: "@novasa.in",
    instagramUrl: "https://www.instagram.com/novasa.in/",
  },
  returnRefundPolicy: "All sales are final. No returns, refunds, or exchanges.",
  storyCopy: {
    headline: "Street to scroll — fits that hit",
    body: `Novasa is a Gen Z clothing label for women and men — bold silhouettes, honest prices, and drops that feel like your feed come to life. Update banners, hero videos, and product photos anytime from admin.`,
    highlight: "Main character energy, daily.",
  },
  offerBannerImage: "",
  offerBannerImageMobile: "",
  heroVideoDesktop:
    "https://res.cloudinary.com/wqqwyp5t/video/upload/v1796734710/10378786-uhd_4096_2160_25fps.mp4",
  heroVideoMobile:
    "https://res.cloudinary.com/wqqwyp5t/video/upload/v1796734705/7667424-uhd_4096_2160_25fps.mp4",
};

const siteSettingsSchema = new mongoose.Schema(
  {
    brandName: String,
    subBrand: String,
    tagline: String,
    announcementBar: String,
    contact: {
      email: String,
      phone: String,
      whatsapp: String,
      addressLine1: String,
      addressLine2: String,
      city: String,
      state: String,
      pinCode: String,
      country: String,
    },
    social: {
      instagramHandle: String,
      instagramUrl: String,
    },
    returnRefundPolicy: String,
    storyCopy: {
      headline: String,
      body: String,
      highlight: String,
    },
    /** Cloudinary URL for homepage offer strip (below hero). */
    offerBannerImage: { type: String, default: "" },
    offerBannerImageMobile: { type: String, default: "" },
    /** Cloudinary MP4 URLs for homepage hero background video. */
    heroVideoDesktop: { type: String, default: "" },
    heroVideoMobile: { type: String, default: "" },
  },
  { timestamps: true },
);

export const SiteSettings =
  mongoose.models.SiteSettings || mongoose.model("SiteSettings", siteSettingsSchema);

export async function getOrCreateSiteSettings() {
  let doc = await SiteSettings.findOne();
  if (!doc) {
    doc = await SiteSettings.create(defaultSettings);
  }
  return doc;
}
