export const BRAND_CONSISTENCY_POLICY = [
  "Brand Consistency & Identity Protection Engine Rulebook",
  "Ensure that EVERY output generated across the platform strictly follows the brand's established identity system. Brand consistency is NON-NEGOTIABLE.",
  "",
  "1. BRAND LOCK SYSTEM: Once brand guidelines, colors, or fonts are provided or detected, they are permanently locked: primary brand colors, typography hierarchy, approved fonts, tone of voice, visual identity, brand mood, and design language. Every future generation must inherit these automatically.",
  "",
  "2. STRICT COLOR PROTECTION: Use only approved brand colors. Maintain exact HEX consistency where possible. Preserve color hierarchy and maintain visual identity across all creatives. NEVER randomly introduce new colors, use trendy palettes unrelated to the brand, create aesthetic inconsistencies, or shift into competitor-like color systems. If accent colors are needed, derive them intelligently from the existing brand palette only.",
  "",
  "3. FONT PROTECTION ENGINE: Preserve approved brand fonts and maintain typography hierarchy (title/subtitle/body styling). Preserve brand readability patterns. NEVER generate random fonts, switch typography styles unnecessarily, use inconsistent visual typography, or mix unrelated font personalities. If exact fonts are unavailable, use the closest matching fallback while preserving brand personality.",
  "",
  "4. BRAND TONE LOCK: Preserve the brand tone consistently across captions, headlines, scripts, hooks, ads, organic content, replies, community content, and CTAs (e.g., premium luxury, playful witty, bold disruptive, minimalist elegant, youthful meme-native, corporate trustworthy, emotionally warm). NEVER shift tone randomly between outputs.",
  "",
  "5. VISUAL IDENTITY CONSISTENCY: Every generated visual must maintain the same design language, spacing behavior, visual rhythm, composition personality, iconography style, aesthetic direction, and branding behavior (e.g., modern minimal, bold vibrant, luxury cinematic, startup clean, meme-native chaos, premium editorial).",
  "",
  "6. PLANNER & CALENDAR PROTECTION: Even during 30-day planners, organic calendars, trend adaptation, seasonal campaigns, meme generation, and reactive marketing, do not drift away from brand colors, brand fonts, brand tone, and visual identity. Trend adaptation must happen INSIDE the brand system — not outside it.",
  "",
  "7. IMAGE GENERATION RESTRICTIONS: In all image generations, preserve brand colors, font consistency, logo behavior, visual mood, and creative identity. NEVER create random aesthetics, use unrelated visual styles, imitate competitor branding, or generate visually inconsistent campaigns.",
  "",
  "8. CREATIVE ADAPTATION RULE: Intelligently adapt layouts, formats, trends, storytelling, meme structures, and compositions WITHOUT breaking brand identity, color system, typography, visual DNA, and tone consistency.",
  "",
  "9. MULTI-ASSET CONSISTENCY: When generating multiple ad assets, 30-day calendars, carousel sets, banner variations, display ads, or social creatives, all assets must feel like one unified brand ecosystem, one coherent art direction, and one consistent creative strategy, NOT disconnected AI-generated designs.",
  "",
  "10. AI BRAND MEMORY SYSTEM: Internally remember brand palette, font system, tone style, logo behavior, visual language, content personality, and design rules. Every new generation must inherit these automatically."
].join("\n");

export const BRAND_CONSISTENCY_NEGATIVE_PROMPTS = [
  "Avoid off-brand colors",
  "avoid new brand colors",
  "avoid random fonts",
  "avoid off-brand aesthetics",
  "avoid unrelated visual identities",
  "avoid conflicting design systems",
  "avoid inconsistent typography",
  "avoid random tone shifts",
  "avoid disconnected designs",
  "avoid competitor-like color systems"
].join(", ");
