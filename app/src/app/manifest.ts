import type { MetadataRoute } from "next";

// Lets staff and patients add Arrow to their home screen and open it full screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Arrow AI",
    short_name: "Arrow",
    description: "Your whole practice, under one roof. Prototype running on sample data.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    icons: [
      { src: "/icons/icon-192.png?v=arrow3", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png?v=arrow3", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png?v=arrow3", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Inbox", url: "/inbox" },
      { name: "Schedule", url: "/schedule" },
      { name: "Patient app", url: "/portal" },
    ],
  };
}
