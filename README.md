# PRO-FIT HUB — 3D Animated Fitness E-Commerce with Product AI Assistant

> **Tagline:** BUILD YOUR BODY. UPGRADE YOUR PERFORMANCE.  
> **Footer:** PRO-FIT HUB: YOUR FITNESS. YOUR POWER. YOUR STORE.

A frontend portfolio e-commerce application built with **React (Vite)**, **React Router**, **Context API**, **LocalStorage**, **lucide-react**, CSS 3D transforms/parallax, and lazy-loaded **@react-three/fiber** + **@react-three/drei**.

---

## Quick Start
```bash
npm install
npm run dev
```

## Demo Authentication (LocalStorage Prototype — Not Production-Secure)
- **Admin Login:** `Mani@admin.com` / `admin123` → redirects to `/admin`
- **User Login:** `Mani@user.com` / `user123` → redirects to `/`

## Coupons Included
- `FIT500` — Flat ₹500 OFF (min purchase ₹2,000)
- `WELCOME10` — 10% OFF (min purchase ₹1,000)
- `BEAST15` — 15% OFF (min purchase ₹3,000)
- `GEAR200` — Flat ₹200 OFF (min purchase ₹1,500)

---

## Product AI Assistant Architecture (`src/ai/`)
- **Default (`LocalProvider` in `src/ai/aiProvider.js`):** Runs 100% offline using keyword/synonym intent matching and fuzzy FAQ scoring in `src/ai/productAssistant.js`. Strictly scoped to the active product, refuses off-topic/other-product questions, states honestly when a field is missing, and includes a non-medical disclaimer for supplements.
- **Optional (`RemoteProvider`):** Set `VITE_AI_ENDPOINT` in `.env` to point to your own backend/serverless proxy (Cloudflare Worker, Vercel Edge Function, or Express API) that holds your Claude / Gemini / OpenAI API key. **Never put LLM API keys in frontend React code.**

---

## Manual Assets You Can Download & Replace
Currently, all 132 products and the male athlete hero use clean generated temporary SVG visuals (`public/images/products/*.svg` and `public/characters/athlete-hero.svg`).

### 1. Hero Character & 3D GLB Models
- **Realistic Male Athlete Cutout (Optional Hero Upgrade):** Download or export a transparent cutout of a muscular male athlete (`.png` / `.webp`) and save it at:
  `public/characters/athlete-hero.png` (or `public/characters/athlete-hero.webp`).
  *(When omitted, the Hero automatically displays the animated **Gym Power Stage** with Olympic barbell lift loop, spinning 20 KG plates, kettlebell swing, ECG heartbeat, and rep counter HUD—no placeholder instructions appear on the live storefront.)*
- **Optional Hero 3D Model:** Place a rigged male athlete GLB at `public/models/athlete.glb` (Hero lazy-loads `@react-three/fiber` + `@react-three/drei` with slow auto-rotate & drag-to-rotate, using the PNG as fallback).
- **Alternate Hero Themes (one CSS class on `<Hero themeClass="..." />`):**
  - Default: Charcoal `#0B0B0F` → `#16161D` with Orange/Red/Gold glow
  - `theme-royal`: Deep purple `#2A0A4A` → electric blue `#0A3CFF` with Gold glow
  - `theme-light`: White `#FFFFFF` → silver background with purple/blue glow and dark text
- **Optional Product 3D Models:** Place any product GLB at `public/models/<slug>.glb` (Product3DViewer automatically upgrades from the 360° CSS 3D Multi-Angle Viewer to WebGL GLB).
- **Free Sources & Licence Notes:**
  - **Unsplash** (https://unsplash.com) & **Pexels** (https://pexels.com): Free for commercial/portfolio use without attribution required; verify brand trademarks before commercial launch.
  - **Pixabay** (https://pixabay.com): Pixabay Content License (free for portfolio use).
  - **Sketchfab** (https://sketchfab.com) & **Adobe Mixamo** (https://www.mixamo.com): Filter Sketchfab by CC0 or CC-BY (credit creator if CC-BY), auto-rig in Mixamo, export as `.glb` via Blender.

### 2. Product Images Checklist (132 Products)
| ID | Product | Brand | Target Real Image Filename |
| :--- | :--- | :--- | :--- |
| `mb-1` | Biozyme Performance Whey | MuscleBlaze | `public/images/products/muscleblaze-biozyme-performance-whey.webp` (temp: `muscleblaze-biozyme-performance-whey.svg`) |
| `mb-2` | Whey Gold 100% Isolate | MuscleBlaze | `public/images/products/muscleblaze-whey-gold-100-isolate.webp` (temp: `muscleblaze-whey-gold-100-isolate.svg`) |
| `mb-3` | Raw Whey Protein 80% | MuscleBlaze | `public/images/products/muscleblaze-raw-whey-protein-80.webp` (temp: `muscleblaze-raw-whey-protein-80.svg`) |
| `mb-4` | Creatine Monohydrate CreAMP | MuscleBlaze | `public/images/products/muscleblaze-creatine-monohydrate-creamp.webp` (temp: `muscleblaze-creatine-monohydrate-creamp.svg`) |
| `mb-5` | Pre Workout 300 Explosive | MuscleBlaze | `public/images/products/muscleblaze-pre-workout-300-explosive.webp` (temp: `muscleblaze-pre-workout-300-explosive.svg`) |
| `mb-6` | Super Gainer XXL + Omega-3 Fish Oil Stack | MuscleBlaze | `public/images/products/muscleblaze-super-gainer-xxl-omega-3-fish-oil-stack.webp` (temp: `muscleblaze-super-gainer-xxl-omega-3-fish-oil-stack.svg`) |
| `on-1` | Gold Standard 100% Whey | Optimum Nutrition | `public/images/products/optimum-nutrition-gold-standard-100-whey.webp` (temp: `optimum-nutrition-gold-standard-100-whey.svg`) |
| `on-2` | Serious Mass High-Calorie Gainer | Optimum Nutrition | `public/images/products/optimum-nutrition-serious-mass-high-calorie-gainer.webp` (temp: `optimum-nutrition-serious-mass-high-calorie-gainer.svg`) |
| `on-3` | Micronized Creatine Powder 250g | Optimum Nutrition | `public/images/products/optimum-nutrition-micronized-creatine-powder-250g.webp` (temp: `optimum-nutrition-micronized-creatine-powder-250g.svg`) |
| `on-4` | Essential Amino Energy + Electrolytes | Optimum Nutrition | `public/images/products/optimum-nutrition-essential-amino-energy-electrolytes.webp` (temp: `optimum-nutrition-essential-amino-energy-electrolytes.svg`) |
| `on-5` | Gold Standard 100% Casein | Optimum Nutrition | `public/images/products/optimum-nutrition-gold-standard-100-casein.webp` (temp: `optimum-nutrition-gold-standard-100-casein.svg`) |
| `myp-1` | Impact Whey Protein 1kg | MyProtein | `public/images/products/myprotein-impact-whey-protein-1kg.webp` (temp: `myprotein-impact-whey-protein-1kg.svg`) |
| `myp-2` | Impact Whey Isolate 1kg | MyProtein | `public/images/products/myprotein-impact-whey-isolate-1kg.webp` (temp: `myprotein-impact-whey-isolate-1kg.svg`) |
| `myp-3` | Clear Whey Isolate Juicy Protein | MyProtein | `public/images/products/myprotein-clear-whey-isolate-juicy-protein.webp` (temp: `myprotein-clear-whey-isolate-juicy-protein.svg`) |
| `myp-4` | Creatine Monohydrate Powder 250g | MyProtein | `public/images/products/myprotein-creatine-monohydrate-powder-250g.webp` (temp: `myprotein-creatine-monohydrate-powder-250g.svg`) |
| `myp-5` | THE Pre-Workout Extreme | MyProtein | `public/images/products/myprotein-the-pre-workout-extreme.webp` (temp: `myprotein-the-pre-workout-extreme.svg`) |
| `gnc-1` | Pro Performance 100% Whey | GNC | `public/images/products/gnc-pro-performance-100-whey.webp` (temp: `gnc-pro-performance-100-whey.svg`) |
| `gnc-2` | Amplified Wheybolic Extreme | GNC | `public/images/products/gnc-amplified-wheybolic-extreme.webp` (temp: `gnc-amplified-wheybolic-extreme.svg`) |
| `gnc-3` | Triple Strength Fish Oil 1500mg | GNC | `public/images/products/gnc-triple-strength-fish-oil-1500mg.webp` (temp: `gnc-triple-strength-fish-oil-1500mg.svg`) |
| `gnc-4` | Mega Men Sport Multivitamin | GNC | `public/images/products/gnc-mega-men-sport-multivitamin.webp` (temp: `gnc-mega-men-sport-multivitamin.svg`) |
| `asitis-1` | ATOM Whey Protein Concentrate | AS-IT-IS Nutrition | `public/images/products/as-it-is-nutrition-atom-whey-protein-concentrate.webp` (temp: `as-it-is-nutrition-atom-whey-protein-concentrate.svg`) |
| `asitis-2` | Pure Micronized Creatine Monohydrate | AS-IT-IS Nutrition | `public/images/products/as-it-is-nutrition-pure-micronized-creatine-monohydrate.webp` (temp: `as-it-is-nutrition-pure-micronized-creatine-monohydrate.svg`) |
| `asitis-3` | ATOM Fury Pre-Workout | AS-IT-IS Nutrition | `public/images/products/as-it-is-nutrition-atom-fury-pre-workout.webp` (temp: `as-it-is-nutrition-atom-fury-pre-workout.svg`) |
| `asitis-4` | Pea & Brown Rice Plant Protein | AS-IT-IS Nutrition | `public/images/products/as-it-is-nutrition-pea-brown-rice-plant-protein.webp` (temp: `as-it-is-nutrition-pea-brown-rice-plant-protein.svg`) |
| `asitis-5` | Pure L-Glutamine Recovery Powder 250g | AS-IT-IS Nutrition | `public/images/products/as-it-is-nutrition-pure-l-glutamine-recovery-powder-250g.webp` (temp: `as-it-is-nutrition-pure-l-glutamine-recovery-powder-250g.svg`) |
| `dym-1` | ISO100 Hydrolyzed Whey Isolate | Dymatize | `public/images/products/dymatize-iso100-hydrolyzed-whey-isolate.webp` (temp: `dymatize-iso100-hydrolyzed-whey-isolate.svg`) |
| `dym-2` | Elite Casein Night Protein | Dymatize | `public/images/products/dymatize-elite-casein-night-protein.webp` (temp: `dymatize-elite-casein-night-protein.svg`) |
| `dym-3` | Super Mass Gainer 2.7kg | Dymatize | `public/images/products/dymatize-super-mass-gainer-2-7kg.webp` (temp: `dymatize-super-mass-gainer-2-7kg.svg`) |
| `un-1` | Prostar 100% Whey Protein 2.39kg | Ultimate Nutrition | `public/images/products/ultimate-nutrition-prostar-100-whey-protein-2-39kg.webp` (temp: `ultimate-nutrition-prostar-100-whey-protein-2-39kg.svg`) |
| `un-2` | Iso Sensation 93 Whey Isolate | Ultimate Nutrition | `public/images/products/ultimate-nutrition-iso-sensation-93-whey-isolate.webp` (temp: `ultimate-nutrition-iso-sensation-93-whey-isolate.svg`) |
| `un-3` | Muscle Juice Revolution 2600 | Ultimate Nutrition | `public/images/products/ultimate-nutrition-muscle-juice-revolution-2600.webp` (temp: `ultimate-nutrition-muscle-juice-revolution-2600.svg`) |
| `avv-1` | Whey Protein Fresh Milk 2kg | Avvatar | `public/images/products/avvatar-whey-protein-fresh-milk-2kg.webp` (temp: `avvatar-whey-protein-fresh-milk-2kg.svg`) |
| `avv-2` | Isorich 100% Whey Isolate 1kg | Avvatar | `public/images/products/avvatar-isorich-100-whey-isolate-1kg.webp` (temp: `avvatar-isorich-100-whey-isolate-1kg.svg`) |
| `avv-3` | Micronized Creatine Monohydrate | Avvatar | `public/images/products/avvatar-micronized-creatine-monohydrate.webp` (temp: `avvatar-micronized-creatine-monohydrate.svg`) |
| `avv-4` | Nitro Energy Pre-Workout | Avvatar | `public/images/products/avvatar-nitro-energy-pre-workout.webp` (temp: `avvatar-nitro-energy-pre-workout.svg`) |
| `bm-1` | Premium Gold Whey 1kg | BigMuscles Nutrition | `public/images/products/bigmuscles-nutrition-premium-gold-whey-1kg.webp` (temp: `bigmuscles-nutrition-premium-gold-whey-1kg.svg`) |
| `bm-2` | Real Mass Gainer 3kg | BigMuscles Nutrition | `public/images/products/bigmuscles-nutrition-real-mass-gainer-3kg.webp` (temp: `bigmuscles-nutrition-real-mass-gainer-3kg.svg`) |
| `bm-3` | Micronized Creatine 250g | BigMuscles Nutrition | `public/images/products/bigmuscles-nutrition-micronized-creatine-250g.webp` (temp: `bigmuscles-nutrition-micronized-creatine-250g.svg`) |
| `bm-4` | Karnage Extreme Pre-Workout | BigMuscles Nutrition | `public/images/products/bigmuscles-nutrition-karnage-extreme-pre-workout.webp` (temp: `bigmuscles-nutrition-karnage-extreme-pre-workout.svg`) |
| `fu-1` | Reload Effervescent Electrolytes (20 Tabs) | Fast&Up | `public/images/products/fast-up-reload-effervescent-electrolytes-20-tabs.webp` (temp: `fast-up-reload-effervescent-electrolytes-20-tabs.svg`) |
| `fu-2` | Charge Natural Vitamin C + Zinc | Fast&Up | `public/images/products/fast-up-charge-natural-vitamin-c-zinc.webp` (temp: `fast-up-charge-natural-vitamin-c-zinc.svg`) |
| `fu-3` | 100% Whey Isolate Grass-Fed 1kg | Fast&Up | `public/images/products/fast-up-100-whey-isolate-grass-fed-1kg.webp` (temp: `fast-up-100-whey-isolate-grass-fed-1kg.svg`) |
| `fu-4` | BCAA Intra-Workout Recovery | Fast&Up | `public/images/products/fast-up-bcaa-intra-workout-recovery.webp` (temp: `fast-up-bcaa-intra-workout-recovery.svg`) |
| `hk-1` | Multivitamin with Probiotics & Ginseng | HK Vitals | `public/images/products/hk-vitals-multivitamin-with-probiotics-ginseng.webp` (temp: `hk-vitals-multivitamin-with-probiotics-ginseng.svg`) |
| `hk-2` | Omega-3 Fish Oil 1000mg | HK Vitals | `public/images/products/hk-vitals-omega-3-fish-oil-1000mg.webp` (temp: `hk-vitals-omega-3-fish-oil-1000mg.svg`) |
| `hk-3` | Vitamin D3 2000 IU Softgels | HK Vitals | `public/images/products/hk-vitals-vitamin-d3-2000-iu-softgels.webp` (temp: `hk-vitals-vitamin-d3-2000-iu-softgels.svg`) |
| `hk-4` | Magnesium Glycinate 550mg | HK Vitals | `public/images/products/hk-vitals-magnesium-glycinate-550mg.webp` (temp: `hk-vitals-magnesium-glycinate-550mg.svg`) |
| `hk-5` | Calcium + Zinc + Vitamin D3 Complex | HK Vitals | `public/images/products/hk-vitals-calcium-zinc-vitamin-d3-complex.webp` (temp: `hk-vitals-calcium-zinc-vitamin-d3-complex.svg`) |
| `mt-1` | Nitro-Tech 100% Whey Gold / Ripped 1.8kg | MuscleTech | `public/images/products/muscletech-nitro-tech-100-whey-gold-ripped-1-8kg.webp` (temp: `muscletech-nitro-tech-100-whey-gold-ripped-1-8kg.svg`) |
| `mt-2` | Platinum 100% Creatine | MuscleTech | `public/images/products/muscletech-platinum-100-creatine.webp` (temp: `muscletech-platinum-100-creatine.svg`) |
| `mt-3` | Cell-Tech Creactor Creatine HCL | MuscleTech | `public/images/products/muscletech-cell-tech-creactor-creatine-hcl.webp` (temp: `muscletech-cell-tech-creactor-creatine-hcl.svg`) |
| `nak-1` | Perform Whey Protein Concentrate 1kg | Nakpro | `public/images/products/nakpro-perform-whey-protein-concentrate-1kg.webp` (temp: `nakpro-perform-whey-protein-concentrate-1kg.svg`) |
| `nak-2` | Vegan Pea + Brown Rice Plant Protein 1kg | Nakpro | `public/images/products/nakpro-vegan-pea-brown-rice-plant-protein-1kg.webp` (temp: `nakpro-vegan-pea-brown-rice-plant-protein-1kg.svg`) |
| `nak-3` | Impact Mass Gainer 3kg | Nakpro | `public/images/products/nakpro-impact-mass-gainer-3kg.webp` (temp: `nakpro-impact-mass-gainer-3kg.svg`) |
| `nike-1` | Dri-FIT Legend Men’s Gym T-Shirt | Nike | `public/images/products/nike-dri-fit-legend-men-s-gym-t-shirt.webp` (temp: `nike-dri-fit-legend-men-s-gym-t-shirt.svg`) |
| `nike-2` | Pro Tight Fit Compression T-Shirt | Nike | `public/images/products/nike-pro-tight-fit-compression-t-shirt.webp` (temp: `nike-pro-tight-fit-compression-t-shirt.svg`) |
| `nike-3` | Sportswear Tech Tapered Joggers | Nike | `public/images/products/nike-sportswear-tech-tapered-joggers.webp` (temp: `nike-sportswear-tech-tapered-joggers.svg`) |
| `nike-4` | Therma-FIT Pullover Gym Hoodie | Nike | `public/images/products/nike-therma-fit-pullover-gym-hoodie.webp` (temp: `nike-therma-fit-pullover-gym-hoodie.svg`) |
| `nike-5` | Metcon 9 Cross-Training Shoes | Nike | `public/images/products/nike-metcon-9-cross-training-shoes.webp` (temp: `nike-metcon-9-cross-training-shoes.svg`) |
| `nike-6` | Revolution 7 Running Shoes | Nike | `public/images/products/nike-revolution-7-running-shoes.webp` (temp: `nike-revolution-7-running-shoes.svg`) |
| `adi-1` | Techfit Compression Gym T-Shirt | Adidas | `public/images/products/adidas-techfit-compression-gym-t-shirt.webp` (temp: `adidas-techfit-compression-gym-t-shirt.svg`) |
| `adi-2` | Essentials Tapered Track Pants | Adidas | `public/images/products/adidas-essentials-tapered-track-pants.webp` (temp: `adidas-essentials-tapered-track-pants.svg`) |
| `adi-3` | Duramo SL Running Shoes | Adidas | `public/images/products/adidas-duramo-sl-running-shoes.webp` (temp: `adidas-duramo-sl-running-shoes.svg`) |
| `adi-4` | Powerlift 5 Weightlifting Shoes | Adidas | `public/images/products/adidas-powerlift-5-weightlifting-shoes.webp` (temp: `adidas-powerlift-5-weightlifting-shoes.svg`) |
| `puma-1` | dryCELL Performance Training T-Shirt | Puma | `public/images/products/puma-drycell-performance-training-t-shirt.webp` (temp: `puma-drycell-performance-training-t-shirt.svg`) |
| `puma-2` | Velocity 7" Woven Gym Shorts | Puma | `public/images/products/puma-velocity-7-woven-gym-shorts.webp` (temp: `puma-velocity-7-woven-gym-shorts.svg`) |
| `puma-3` | Train PWR Track Pants | Puma | `public/images/products/puma-train-pwr-track-pants.webp` (temp: `puma-train-pwr-track-pants.svg`) |
| `puma-4` | Softride Enzo Evo Running Shoes | Puma | `public/images/products/puma-softride-enzo-evo-running-shoes.webp` (temp: `puma-softride-enzo-evo-running-shoes.svg`) |
| `hrx-1` | Seamless Rapid-Dry Gym Vest | HRX | `public/images/products/hrx-seamless-rapid-dry-gym-vest.webp` (temp: `hrx-seamless-rapid-dry-gym-vest.svg`) |
| `hrx-2` | Heavyweight Oversized Pump T-Shirt | HRX | `public/images/products/hrx-heavyweight-oversized-pump-t-shirt.webp` (temp: `hrx-heavyweight-oversized-pump-t-shirt.svg`) |
| `hrx-3` | Active Rapid-Dry Joggers | HRX | `public/images/products/hrx-active-rapid-dry-joggers.webp` (temp: `hrx-active-rapid-dry-joggers.svg`) |
| `hrx-4` | Windcheater Training Gym Jacket | HRX | `public/images/products/hrx-windcheater-training-gym-jacket.webp` (temp: `hrx-windcheater-training-gym-jacket.svg`) |
| `hrx-5` | Alpha Cross-Training Gym Shoes | HRX | `public/images/products/hrx-alpha-cross-training-gym-shoes.webp` (temp: `hrx-alpha-cross-training-gym-shoes.svg`) |
| `ua-1` | UA Tech 2.0 Training T-Shirt | Under Armour | `public/images/products/under-armour-ua-tech-2-0-training-t-shirt.webp` (temp: `under-armour-ua-tech-2-0-training-t-shirt.svg`) |
| `ua-2` | HeatGear Armour Compression Tee | Under Armour | `public/images/products/under-armour-heatgear-armour-compression-tee.webp` (temp: `under-armour-heatgear-armour-compression-tee.svg`) |
| `ua-3` | Rival Fleece Heavyweight Hoodie | Under Armour | `public/images/products/under-armour-rival-fleece-heavyweight-hoodie.webp` (temp: `under-armour-rival-fleece-heavyweight-hoodie.svg`) |
| `ua-4` | Charged Assert 10 Running Shoes | Under Armour | `public/images/products/under-armour-charged-assert-10-running-shoes.webp` (temp: `under-armour-charged-assert-10-running-shoes.svg`) |
| `rbk-1` | Nano X4 Cross-Training Shoes | Reebok | `public/images/products/reebok-nano-x4-cross-training-shoes.webp` (temp: `reebok-nano-x4-cross-training-shoes.svg`) |
| `rbk-2` | Legacy Lifter III Squat Shoes | Reebok | `public/images/products/reebok-legacy-lifter-iii-squat-shoes.webp` (temp: `reebok-legacy-lifter-iii-squat-shoes.svg`) |
| `rbk-3` | Speedwick Graphic Gym T-Shirt | Reebok | `public/images/products/reebok-speedwick-graphic-gym-t-shirt.webp` (temp: `reebok-speedwick-graphic-gym-t-shirt.svg`) |
| `rbk-4` | Identity Fleece Gym Joggers | Reebok | `public/images/products/reebok-identity-fleece-gym-joggers.webp` (temp: `reebok-identity-fleece-gym-joggers.svg`) |
| `dec-1` | Domyos 500 Breathable Gym T-Shirt | Decathlon | `public/images/products/decathlon-domyos-500-breathable-gym-t-shirt.webp` (temp: `decathlon-domyos-500-breathable-gym-t-shirt.svg`) |
| `dec-2` | Domyos FST 500 Gym Shorts | Decathlon | `public/images/products/decathlon-domyos-fst-500-gym-shorts.webp` (temp: `decathlon-domyos-fst-500-gym-shorts.svg`) |
| `dec-3` | Domyos 520 Cross-Training Shoes | Decathlon | `public/images/products/decathlon-domyos-520-cross-training-shoes.webp` (temp: `decathlon-domyos-520-cross-training-shoes.svg`) |
| `dec-4` | Corength Hex Dumbbell Pair 10kg x 2 | Decathlon | `public/images/products/decathlon-corength-hex-dumbbell-pair-10kg-x-2.webp` (temp: `decathlon-corength-hex-dumbbell-pair-10kg-x-2.svg`) |
| `dec-5` | Corength Cast Iron Kettlebell 16kg | Decathlon | `public/images/products/decathlon-corength-cast-iron-kettlebell-16kg.webp` (temp: `decathlon-corength-cast-iron-kettlebell-16kg.svg`) |
| `dec-6` | Corength 20kg Rubber Bumper Weight Plates | Decathlon | `public/images/products/decathlon-corength-20kg-rubber-bumper-weight-plates.webp` (temp: `decathlon-corength-20kg-rubber-bumper-weight-plates.svg`) |
| `asi-1` | GEL-Kayano 30 Stability Running Shoes | Asics | `public/images/products/asics-gel-kayano-30-stability-running-shoes.webp` (temp: `asics-gel-kayano-30-stability-running-shoes.svg`) |
| `asi-2` | GEL-Contend 8 Sports Shoes | Asics | `public/images/products/asics-gel-contend-8-sports-shoes.webp` (temp: `asics-gel-contend-8-sports-shoes.svg`) |
| `sk-1` | GO RUN Elevate Running Shoes | Skechers | `public/images/products/skechers-go-run-elevate-running-shoes.webp` (temp: `skechers-go-run-elevate-running-shoes.svg`) |
| `sk-2` | Max Cushioning Elite Sports Shoes | Skechers | `public/images/products/skechers-max-cushioning-elite-sports-shoes.webp` (temp: `skechers-max-cushioning-elite-sports-shoes.svg`) |
| `alc-1` | Dry-Tech Men’s Gym T-Shirt | Alcis | `public/images/products/alcis-dry-tech-men-s-gym-t-shirt.webp` (temp: `alcis-dry-tech-men-s-gym-t-shirt.svg`) |
| `alc-2` | Flex Stretch Gym Track Pants | Alcis | `public/images/products/alcis-flex-stretch-gym-track-pants.webp` (temp: `alcis-flex-stretch-gym-track-pants.svg`) |
| `alc-3` | Featherlight Zip Gym Jacket | Alcis | `public/images/products/alcis-featherlight-zip-gym-jacket.webp` (temp: `alcis-featherlight-zip-gym-jacket.svg`) |
| `ts-1` | Techno-Cool Stretch Gym T-Shirt | Technosport | `public/images/products/technosport-techno-cool-stretch-gym-t-shirt.webp` (temp: `technosport-techno-cool-stretch-gym-t-shirt.svg`) |
| `ts-2` | 2-Way Stretch Track Pants | Technosport | `public/images/products/technosport-2-way-stretch-track-pants.webp` (temp: `technosport-2-way-stretch-track-pants.svg`) |
| `ts-3` | All-Weather Training Gym Jacket | Technosport | `public/images/products/technosport-all-weather-training-gym-jacket.webp` (temp: `technosport-all-weather-training-gym-jacket.svg`) |
| `bf-1` | Tactical Leather Gym Gloves | Boldfit | `public/images/products/boldfit-tactical-leather-gym-gloves.webp` (temp: `boldfit-tactical-leather-gym-gloves.svg`) |
| `bf-2` | Heavy Duty 18" Wrist Wraps (Pair) | Boldfit | `public/images/products/boldfit-heavy-duty-18-wrist-wraps-pair.webp` (temp: `boldfit-heavy-duty-18-wrist-wraps-pair.svg`) |
| `bf-3` | Cotton Padded Lifting Straps (Pair) | Boldfit | `public/images/products/boldfit-cotton-padded-lifting-straps-pair.webp` (temp: `boldfit-cotton-padded-lifting-straps-pair.svg`) |
| `bf-4` | Heavy Resistance Bands Set (5 Levels) | Boldfit | `public/images/products/boldfit-heavy-resistance-bands-set-5-levels.webp` (temp: `boldfit-heavy-resistance-bands-set-5-levels.svg`) |
| `bf-5` | Aluminum Ball-Bearing Skipping Rope | Boldfit | `public/images/products/boldfit-aluminum-ball-bearing-skipping-rope.webp` (temp: `boldfit-aluminum-ball-bearing-skipping-rope.svg`) |
| `bf-6` | Typhoon Stainless Steel Shaker 750ml | Boldfit | `public/images/products/boldfit-typhoon-stainless-steel-shaker-750ml.webp` (temp: `boldfit-typhoon-stainless-steel-shaker-750ml.svg`) |
| `bf-7` | Apex 45L Gym Duffel Bag + Foam Roller | Boldfit | `public/images/products/boldfit-apex-45l-gym-duffel-bag-foam-roller.webp` (temp: `boldfit-apex-45l-gym-duffel-bag-foam-roller.svg`) |
| `str-1` | Rubber Hex Dumbbell Pair (15kg x 2) | Strauss | `public/images/products/strauss-rubber-hex-dumbbell-pair-15kg-x-2.webp` (temp: `strauss-rubber-hex-dumbbell-pair-15kg-x-2.svg`) |
| `str-2` | Competition Cast Iron Kettlebell 12kg | Strauss | `public/images/products/strauss-competition-cast-iron-kettlebell-12kg.webp` (temp: `strauss-competition-cast-iron-kettlebell-12kg.svg`) |
| `str-3` | 5ft Chrome Barbell Rod + 20kg Plates | Strauss | `public/images/products/strauss-5ft-chrome-barbell-rod-20kg-plates.webp` (temp: `strauss-5ft-chrome-barbell-rod-20kg-plates.svg`) |
| `str-4` | Cast Iron Weight Plates Set (10kg x 2) | Strauss | `public/images/products/strauss-cast-iron-weight-plates-set-10kg-x-2.webp` (temp: `strauss-cast-iron-weight-plates-set-10kg-x-2.svg`) |
| `str-5` | 8-Position FID Adjustable Weight Bench | Strauss | `public/images/products/strauss-8-position-fid-adjustable-weight-bench.webp` (temp: `strauss-8-position-fid-adjustable-weight-bench.svg`) |
| `str-6` | Anti-Slip 6mm TPE Yoga & Core Mat | Strauss | `public/images/products/strauss-anti-slip-6mm-tpe-yoga-core-mat.webp` (temp: `strauss-anti-slip-6mm-tpe-yoga-core-mat.svg`) |
| `kore-1` | 20kg PVC Dumbbell + Curl Bar Home Kit | Kore | `public/images/products/kore-20kg-pvc-dumbbell-curl-bar-home-kit.webp` (temp: `kore-20kg-pvc-dumbbell-curl-bar-home-kit.svg`) |
| `kore-2` | Multi-Position Folding Gym Bench | Kore | `public/images/products/kore-multi-position-folding-gym-bench.webp` (temp: `kore-multi-position-folding-gym-bench.svg`) |
| `kore-3` | 10kg PVC Weight Plates Pair (5kg x 2) | Kore | `public/images/products/kore-10kg-pvc-weight-plates-pair-5kg-x-2.webp` (temp: `kore-10kg-pvc-weight-plates-pair-5kg-x-2.svg`) |
| `kore-4` | 5ft Straight Chrome Barbell Rod | Kore | `public/images/products/kore-5ft-straight-chrome-barbell-rod.webp` (temp: `kore-5ft-straight-chrome-barbell-rod.svg`) |
| `cos-1` | Rubber Encased Hex Dumbbell Set (7.5kg x 2) | Cosco | `public/images/products/cosco-rubber-encased-hex-dumbbell-set-7-5kg-x-2.webp` (temp: `cosco-rubber-encased-hex-dumbbell-set-7-5kg-x-2.svg`) |
| `cos-2` | Rubberized Olympic Weight Plates (10kg x 2) | Cosco | `public/images/products/cosco-rubberized-olympic-weight-plates-10kg-x-2.webp` (temp: `cosco-rubberized-olympic-weight-plates-10kg-x-2.svg`) |
| `cos-3` | Pro Foam-Grip Skipping Rope | Cosco | `public/images/products/cosco-pro-foam-grip-skipping-rope.webp` (temp: `cosco-pro-foam-grip-skipping-rope.svg`) |
| `cos-4` | Power-Grip Padded Gym Gloves | Cosco | `public/images/products/cosco-power-grip-padded-gym-gloves.webp` (temp: `cosco-power-grip-padded-gym-gloves.svg`) |
| `pm-1` | TDA-230 4HP Peak Motorized Treadmill | PowerMax Fitness | `public/images/products/powermax-fitness-tda-230-4hp-peak-motorized-treadmill.webp` (temp: `powermax-fitness-tda-230-4hp-peak-motorized-treadmill.svg`) |
| `pm-2` | UrbanTrek TD-M1 Flat Folding Treadmill | PowerMax Fitness | `public/images/products/powermax-fitness-urbantrek-td-m1-flat-folding-treadmill.webp` (temp: `powermax-fitness-urbantrek-td-m1-flat-folding-treadmill.svg`) |
| `fk-1` | Smart Dial Adjustable Dumbbell (24kg) | Fitkit | `public/images/products/fitkit-smart-dial-adjustable-dumbbell-24kg.webp` (temp: `fitkit-smart-dial-adjustable-dumbbell-24kg.svg`) |
| `fk-2` | Cast Iron Kettlebell 12kg | Fitkit | `public/images/products/fitkit-cast-iron-kettlebell-12kg.webp` (temp: `fitkit-cast-iron-kettlebell-12kg.svg`) |
| `fk-3` | Folding Utility Weight Bench | Fitkit | `public/images/products/fitkit-folding-utility-weight-bench.webp` (temp: `fitkit-folding-utility-weight-bench.svg`) |
| `ll-1` | FitPro 2.5HP Motorized Treadmill | Lifelong | `public/images/products/lifelong-fitpro-2-5hp-motorized-treadmill.webp` (temp: `lifelong-fitpro-2-5hp-motorized-treadmill.svg`) |
| `ll-2` | Anti-Skid EVA 6mm Yoga Mat | Lifelong | `public/images/products/lifelong-anti-skid-eva-6mm-yoga-mat.webp` (temp: `lifelong-anti-skid-eva-6mm-yoga-mat.svg`) |
| `ll-3` | Fabric Glute & Leg Resistance Bands (3 Pack) | Lifelong | `public/images/products/lifelong-fabric-glute-leg-resistance-bands-3-pack.webp` (temp: `lifelong-fabric-glute-leg-resistance-bands-3-pack.svg`) |
| `niv-1` | Grip Pro Leather Gym Gloves | Nivia | `public/images/products/nivia-grip-pro-leather-gym-gloves.webp` (temp: `nivia-grip-pro-leather-gym-gloves.svg`) |
| `niv-2` | 4-Inch Padded Leather Gym Belt | Nivia | `public/images/products/nivia-4-inch-padded-leather-gym-belt.webp` (temp: `nivia-4-inch-padded-leather-gym-belt.svg`) |
| `niv-3` | 7mm Neoprene Compression Knee Sleeves (Pair) | Nivia | `public/images/products/nivia-7mm-neoprene-compression-knee-sleeves-pair.webp` (temp: `nivia-7mm-neoprene-compression-knee-sleeves-pair.svg`) |
| `pro-1` | 10mm Steel Lever Powerlifting Belt | Protoner | `public/images/products/protoner-10mm-steel-lever-powerlifting-belt.webp` (temp: `protoner-10mm-steel-lever-powerlifting-belt.svg`) |
| `pro-2` | Heavy-Duty Knee Sleeves + Lifting Straps Kit | Protoner | `public/images/products/protoner-heavy-duty-knee-sleeves-lifting-straps-kit.webp` (temp: `protoner-heavy-duty-knee-sleeves-lifting-straps-kit.svg`) |
| `pro-3` | 1 Litre Insulated Gym Water Bottle | Protoner | `public/images/products/protoner-1-litre-insulated-gym-water-bottle.webp` (temp: `protoner-1-litre-insulated-gym-water-bottle.svg`) |
