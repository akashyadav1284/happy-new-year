import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "facebookexternalhit",
          "meta-externalagent",
          "Instagram",
          "WhatsApp",
          "Twitterbot",
          "TelegramBot",
          "Discordbot",
        ],
        allow: ["/", "/og-cover.jpg"],
        disallow: ["/admin", "/api"],
      },
      {
        userAgent: "*",
        disallow: "/",
      },
    ],
  };
}
