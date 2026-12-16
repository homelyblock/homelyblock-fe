/** Shared marketing imagery for static pages — reuse assets, keep headers compact. */

export const publicVisuals = {
  society: {
    src: "/marketing/landing-hero-society.jpg",
    altKey: "landing.heroImageAlt",
    captionKey: "publicVisuals.societyCaption",
  },
  lobby: {
    src: "/marketing/landing-product-lobby.jpg",
    altKey: "landing.productImageAlt",
    captionKey: "publicVisuals.lobbyCaption",
  },
  buildings: {
    src: "/marketing/landing-buildings.jpg",
    altKey: "landing.tourHomesAlt",
    captionKey: "publicVisuals.buildingsCaption",
  },
  billing: {
    src: "/marketing/landing-billing.jpg",
    altKey: "landing.tourBillsAlt",
    captionKey: "publicVisuals.billingCaption",
  },
  notices: {
    src: "/marketing/landing-notices.jpg",
    altKey: "landing.tourNoticesAlt",
    captionKey: "publicVisuals.noticesCaption",
  },
  visitors: {
    src: "/marketing/landing-visitors-gate.jpg",
    altKey: "landing.visitorsImageAlt",
    captionKey: "publicVisuals.visitorsCaption",
  },
  household: {
    src: "/marketing/landing-household.jpg",
    altKey: "featuresPage.householdsAlt",
    captionKey: "publicVisuals.householdCaption",
  },
  contact: {
    src: "/marketing/contact-desk.jpg",
    altKey: "contactPage.deskAlt",
    captionKey: "publicVisuals.contactCaption",
  },
  auth: {
    src: "/marketing/auth-society-panel.jpg",
    altKey: "auth.panelImageAlt",
    captionKey: "publicVisuals.authCaption",
  },
} as const;

export type PublicVisualId = keyof typeof publicVisuals;
