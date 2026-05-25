---
name: Visionary Creative Engine
colors:
  surface: '#faf8ff'
  surface-dim: '#d9d9e4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3fd'
  surface-container: '#ededf8'
  surface-container-high: '#e7e7f2'
  surface-container-highest: '#e1e2ec'
  on-surface: '#191b23'
  on-surface-variant: '#434654'
  inverse-surface: '#2e3038'
  inverse-on-surface: '#f0f0fb'
  outline: '#737685'
  outline-variant: '#c3c6d6'
  surface-tint: '#0c56d0'
  primary: '#003d9b'
  on-primary: '#ffffff'
  primary-container: '#0052cc'
  on-primary-container: '#c4d2ff'
  inverse-primary: '#b2c5ff'
  secondary: '#5d5f5f'
  on-secondary: '#ffffff'
  secondary-container: '#dfe0e0'
  on-secondary-container: '#616363'
  tertiary: '#7b2600'
  on-tertiary: '#ffffff'
  tertiary-container: '#a33500'
  on-tertiary-container: '#ffc6b2'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2ff'
  primary-fixed-dim: '#b2c5ff'
  on-primary-fixed: '#001848'
  on-primary-fixed-variant: '#0040a2'
  secondary-fixed: '#e2e2e2'
  secondary-fixed-dim: '#c6c6c7'
  on-secondary-fixed: '#1a1c1c'
  on-secondary-fixed-variant: '#454747'
  tertiary-fixed: '#ffdbcf'
  tertiary-fixed-dim: '#ffb59b'
  on-tertiary-fixed: '#380d00'
  on-tertiary-fixed-variant: '#812800'
  background: '#faf8ff'
  on-background: '#191b23'
  surface-variant: '#e1e2ec'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  container-max: 1440px
  gutter: 24px
  sidebar-width: 280px
---

## Brand & Style

The design system is engineered for a premium AI Creative Generation Platform, blending the structured efficiency of professional enterprise tools with the ethereal, imaginative qualities of generative AI. The brand personality is **sophisticated, authoritative, and magically capable**. It targets high-level creators and enterprise marketing teams who require a reliable yet inspiring workspace.

The visual direction follows an **Ultra-Modern Glassmorphic** style. It utilizes high-quality translucent layers, subtle background blurs, and "glow" states to signify AI activity. This creates an interface that feels lightweight and "cloud-native," where content takes center stage and the UI serves as a refined frame for creative output.

## Colors

The color strategy for the design system prioritizes clarity and premium feel. 
- **Royal Blue (#0052CC)** acts as the functional anchor, used for primary actions and signifying systemic reliability.
- **White (#FFFFFF)** is used for the base of glassmorphic layers and high-contrast surfaces.
- **Gold (#D4AF37)** is our "AI Essence" color. It is used sparingly for premium features, AI-generated highlights, and status indicators that represent successful generation.
- **Neutrals** leverage a cool-gray spectrum to maintain a clean, professional aesthetic. Text is rendered in **#172B4D** for maximum legibility, while backgrounds utilize **#F4F5F7** to provide a soft contrast against white cards.

## Typography

The design system utilizes **Inter** for its exceptional legibility and systematic feel across technical interfaces. 
- **Headlines** use tighter letter spacing and semi-bold weights to create a strong visual hierarchy and a modern, "tech-first" look.
- **Body text** maintains generous line heights (1.5x) to ensure readability in data-heavy dashboard environments.
- **Labels** leverage medium weights and slight tracking increases to differentiate them from body copy, particularly in sidebar navigation and metadata tags.
- For mobile, `display-lg` scales down to 32px to prevent overflow while maintaining its bold character.

## Layout & Spacing

This design system follows a **Fluid Grid** philosophy with fixed breakpoints for consistency.
- **Desktop (1440px+):** A 12-column grid with 24px gutters and 48px margins. The sidebar is fixed at 280px, with the content area expanding fluidly.
- **Tablet (768px - 1439px):** Margins reduce to 24px, and the sidebar can collapse into an icon-only rail or a hidden drawer.
- **Mobile (<767px):** A 4-column grid with 16px margins. Sections stack vertically, and glassmorphic cards span the full width.

Spacing is based on a **4px baseline grid**, ensuring all elements (padding, margins, heights) are multiples of 4. This creates a rhythmic, predictable layout that feels engineered and intentional.

## Elevation & Depth

Depth in the design system is achieved through **Glassmorphism** and **Ambient Shadows**. Instead of traditional solid shadows, we use a tiered system of translucency:

1.  **Level 0 (Base):** Soft Gray (#F4F5F7) solid background.
2.  **Level 1 (Standard Cards):** White at 70% opacity with a `20px` backdrop blur and a `1px` white border at 20% opacity. This creates a "frosted glass" edge.
3.  **Level 2 (Active/Floating):** White at 90% opacity with a soft, diffused shadow: `0px 12px 32px rgba(23, 43, 77, 0.08)`.
4.  **AI Focus:** For elements actively processing or generated by AI, a subtle **Gold Glow** (`0px 0px 15px rgba(212, 175, 55, 0.3)`) is applied to the container's outer edge.

## Shapes

The shape language is approachable and modern, moving away from harsh angles to reflect the "softness" of creative AI.
- **Standard Components:** Buttons, input fields, and small chips use a `rounded-md` (0.5rem / 8px) radius.
- **Containers:** Dashboard cards and main content areas use `rounded-lg` (1rem / 16px).
- **Navigation:** Active states in the sidebar use a `rounded-lg` clip for a nested, integrated look.
- **AI Action Buttons:** Use the **Pill-shaped** (3) setting to distinguish "Generate" and "Magic" functions from standard CRUD operations.

## Components

### Buttons & AI Actions
- **Primary:** Royal Blue with white text.
- **AI Magic Button:** A royal blue to gold gradient with a subtle "shimmer" animation and a gold outer glow.
- **Ghost:** Transparent background with a 1px border of #DFE1E6, intended for secondary actions.

### Glassmorphic Cards
Cards must have a `backdrop-filter: blur(20px)` and a `border: 1px solid rgba(255, 255, 255, 0.3)`. They should never be 100% opaque, allowing the background colors to peak through subtly.

### Sidebar Navigation
A clean, vertical sidebar with high-contrast icons. Active states use a soft blue background (`rgba(0, 82, 204, 0.05)`) and a bold blue vertical indicator on the left.

### Sophisticated Input Fields
Inputs are minimal: white background with a 1px soft gray border. Upon focus, the border transitions to Royal Blue, and the shadow increases to Level 2. For AI prompt fields, the border uses a subtle Gold gradient.

### Elegant Charts
Data visualization uses a palette of Royal Blue, Teal, and Gold. Chart lines are smoothed (curved) and use semi-transparent area fills to maintain the airy, glassmorphic aesthetic.