// Static fallback catalogue, services and clinic settings for serverless/static demos (e.g. Vercel).
// Used only when no backend /api server is reachable.

export const DEMO_PRODUCTS = [
  {
    "id": 11,
    "name": "Phonak TV Connector",
    "slug": "phonak-tv-connector",
    "description": "Enhance the TV listening experience with a compact streamer that plugs into your television and sends sound directly to compatible hearing aids at your own independent volume.\nJune 2026 MRP — ₹17,500 per unit. Connects over optical, 3.5 mm or HDMI audio; other Phonak wireless accessories include PartnerMic (₹22,000) and Remote Control (₹12,000).",
    "price": 17500,
    "mrp": null,
    "stock": 10,
    "category": "Accessories",
    "brand": "Phonak",
    "style": "TV audio streamer",
    "battery": "Mains powered",
    "tech_levels": "Not applicable",
    "hearing_loss": "Works alongside compatible Phonak wireless hearing aids",
    "features": "Optical, 3.5 mm and HDMI audio inputs; direct wireless pairing to hearing aids; independent TV volume",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/phonak-tv-connector/01-front.webp",
      "/media/products/phonak-tv-connector/02-angle.webp"
    ],
    "image": "/media/products/phonak-tv-connector/01-front.webp"
  },
  {
    "id": 10,
    "name": "Phonak Roger Select 3",
    "slug": "phonak-roger-select",
    "description": "An adaptive disc-shaped Roger microphone suitable for all listening situations — place it in the centre of a table and it automatically focuses on whoever is speaking during family meals, car journeys or small meetings.\nJune 2026 MRP — ₹1,05,000 per unit (unlimited receivers included). Works with RogerDirect-enabled hearing aids or via Roger NeckLoop 03 (₹36,000) / Roger X 03 (₹19,000).",
    "price": 105000,
    "mrp": null,
    "stock": 8,
    "category": "Accessories",
    "brand": "Phonak",
    "style": "Roger adaptive table microphone (unlimited receivers)",
    "battery": "Rechargeable, charges in its docking station",
    "tech_levels": "Not applicable (Unlimited receivers)",
    "hearing_loss": "Works alongside Roger-compatible hearing aids",
    "features": "Unlimited Roger receivers; multi-beam adaptive table microphone; docking station and lanyard included",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/phonak-roger-select/01-front.webp",
      "/media/products/phonak-roger-select/02-angle.webp",
      "/media/products/phonak-roger-select/03-dock.webp"
    ],
    "image": "/media/products/phonak-roger-select/01-front.webp"
  },
  {
    "id": 9,
    "name": "Phonak Roger On 3",
    "slug": "phonak-roger-on",
    "description": "A versatile Roger wireless microphone dedicated for conversations where background noise is present — ideal for meetings, classrooms or noisy restaurants, worn clipped to a speaker or placed on the table.\nJune 2026 MRP — ₹1,25,000 per unit (unlimited receivers included). Pairs directly with RogerDirect-enabled aids, or via Roger NeckLoop 03 (₹36,000) for T-coil devices or Roger X 03 universal receiver (₹19,000).",
    "price": 125000,
    "mrp": null,
    "stock": 8,
    "category": "Accessories",
    "brand": "Phonak",
    "style": "Roger wireless microphone (unlimited receivers)",
    "battery": "Rechargeable, charges in its docking station",
    "tech_levels": "Not applicable (Unlimited receivers)",
    "hearing_loss": "Works alongside Roger-compatible hearing aids",
    "features": "Unlimited Roger receivers; directional pointing and table microphone modes; clip, lanyard and charging dock included",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/phonak-roger-on/01-front.webp",
      "/media/products/phonak-roger-on/02-top.webp",
      "/media/products/phonak-roger-on/03-dock.webp"
    ],
    "image": "/media/products/phonak-roger-on/01-front.webp"
  },
  {
    "id": 8,
    "name": "Phonak Virto P",
    "slug": "phonak-virto-p",
    "description": "Custom in-the-ear hearing aids built from an impression of your ear canal across Virto P-312 (ITC) and discreet non-wireless P-312 NW O and P-10 NW O (CIC) shells, powered by AutoSense OS 4.0.\nJune 2026 MRP — Virto P (per unit across P-312 ITC, P-312 NW O & P-10 NW O): P30 ₹55,000 · P50 ₹1,05,000 · P70 ₹1,80,000 · P90 ₹2,80,000. Also available in clinic: rechargeable Virto I-R from ₹84,000/unit incl. charger and Virto I-10 NW O from ₹60,000/unit.",
    "price": 55000,
    "mrp": null,
    "stock": 8,
    "category": "Hearing Aids",
    "brand": "Phonak",
    "style": "Custom in-the-ear: ITC (P-312) and CIC (P-312 NW O, P-10 NW O)",
    "battery": "Size 312 or 10 zinc-air (by shell; PowerOne 6-pack ₹240)",
    "tech_levels": "Virto P90 (20 ch, 3 yrs), P70 (20 ch, 3 yrs), P50 (16 ch, 2 yrs), P30 (12 ch, 2 yrs)",
    "hearing_loss": "Mild to profound (M-40, P-50, SP-60; UP-70 available in ITC)",
    "features": "AutoSense OS 4.0; custom shell from ear impression; Bluetooth streaming on Virto P-312 ITC; WindBlock, SoundRecover2, WhistleBlock, NoiseBlock, RogerDirect & Tinnitus Balance; 2–3 yrs warranty",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/phonak-virto-p/01-front.webp",
      "/media/products/phonak-virto-p/02-cic.webp",
      "/media/products/phonak-virto-p/03-mc.webp"
    ],
    "image": "/media/products/phonak-virto-p/01-front.webp"
  },
  {
    "id": 7,
    "name": "Phonak Naída L-UP",
    "slug": "phonak-naida-l-up",
    "description": "The ultra-power Naída Lumity behind-the-ear aid for severe to profound hearing loss where maximum gain and acoustic coupling matter most, running on a size 675 zinc-air battery with telecoil and multi-function button.\nJune 2026 MRP — Naída L-UP (per unit): L30-UP ₹63,000 · L50-UP ₹1,13,000 · L70-UP ₹1,95,000 · L90-UP ₹3,00,000 (super-power Naída L-SP shares identical unit pricing). Fitted in clinic with custom earmoulds or HE11 680 coupling.",
    "price": 63000,
    "mrp": null,
    "stock": 8,
    "category": "Hearing Aids",
    "brand": "Phonak",
    "style": "Behind-the-ear (BTE), ultra power",
    "battery": "Size 675 zinc-air (disposable; PowerOne 675 MF 6-pack ₹240)",
    "tech_levels": "Naída L90-UP (20 ch, 3 yrs), L70-UP (20 ch, 3 yrs), L50-UP (16 ch, 2 yrs), L30-UP (12 ch, 2 yrs)",
    "hearing_loss": "Severe to profound (UP-84 receiver; SlimTube 4.0 / HE11 680)",
    "features": "AutoSense OS 5.0; SmartSpeech Technology; UP-84 ultra-power output; universal Bluetooth streaming; telecoil & multi-function button; Roger compatible; 2–3 yrs warranty",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/phonak-naida-l-up/01-front.webp",
      "/media/products/phonak-naida-l-up/02-beige.webp",
      "/media/products/phonak-naida-l-up/03-graphite.webp"
    ],
    "image": "/media/products/phonak-naida-l-up/01-front.webp"
  },
  {
    "id": 6,
    "name": "Phonak Naída L-PR",
    "slug": "phonak-naida-l-pr",
    "description": "A rechargeable power behind-the-ear aid from Phonak's Lumity range powered by AutoSense OS 5.0 and SmartSpeech Technology, built for high gain with universal Bluetooth connectivity and myPhonak app support.\nJune 2026 MRP — Naída L-PR (unit incl. Charger Combi BTE 2 / 2-aid kit): L30-PR ₹77,000 / ₹1,38,000 · L50-PR ₹1,28,000 / ₹2,40,000 · L70-PR ₹2,18,000 / ₹4,20,000 · L90-PR ₹3,23,000 / ₹6,30,000. Standalone Charger Combi BTE 2: ₹8,000 (1 yr warranty); compatible CROS L-R: ₹55,000.",
    "price": 77000,
    "mrp": null,
    "stock": 8,
    "category": "Hearing Aids",
    "brand": "Phonak",
    "style": "Behind-the-ear (BTE), rechargeable power",
    "battery": "Rechargeable lithium-ion (Charger Combi BTE 2 included)",
    "tech_levels": "Naída L90-PR (20 ch, 3 yrs), L70-PR (20 ch, 3 yrs), L50-PR (16 ch, 2 yrs), L30-PR (12 ch, 2 yrs)",
    "hearing_loss": "Mild to profound (P-69, SP-81, UP-84 receivers; SlimTube 4.0 / HE11 680)",
    "features": "AutoSense OS 5.0; SmartSpeech Technology; universal Bluetooth streaming; Roger & myPhonak app compatible; WindBlock, SoundRecover2, WhistleBlock & Tinnitus Balance; 2–3 yrs device warranty",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/phonak-naida-l-pr/01-front.webp",
      "/media/products/phonak-naida-l-pr/02-graphite.webp",
      "/media/products/phonak-naida-l-pr/03-black.webp"
    ],
    "image": "/media/products/phonak-naida-l-pr/01-front.webp"
  },
  {
    "id": 5,
    "name": "Phonak Audéo Infinio",
    "slug": "phonak-audeo-infinio",
    "description": "Phonak's rechargeable receiver-in-canal (RIC) Infinio range powered by AutoSense OS 7.0 and SmartSpeech Technology, supplied with its charging case and accessories for direct Bluetooth calls, TV and music streaming.\nJune 2026 MRP — Audéo R Infinio (unit incl. Charger / kit): I 30-R ₹89,000 / ₹1,54,000 · I 50-R ₹1,40,000 / ₹2,56,000 · I 70-R ₹2,34,000 / ₹4,44,000 · I 90-R ₹3,47,000 / ₹6,70,000 (ChargerGo add-on available). Audéo Sphere Infinio (incl. ChargerGo): 70-Sphere ₹3,13,000 / ₹5,90,000 · 90-Sphere ₹4,55,500 / ₹8,75,000.",
    "price": 89000,
    "mrp": null,
    "stock": 8,
    "category": "Hearing Aids",
    "brand": "Phonak",
    "style": "Receiver-in-canal (RIC), rechargeable",
    "battery": "Rechargeable lithium-ion (Charger RIC or ChargerGo Infinio)",
    "tech_levels": "I 90-R / 90-Sphere (20 ch, 3–4 yrs), I 70-R / 70-Sphere (20 ch, 3–4 yrs), I 50-R (16 ch, 2 yrs), I 30-R (12 ch, 2 yrs)",
    "hearing_loss": "Mild to profound (S-47, M-51, P-59, UP-71 receivers)",
    "features": "AutoSense OS 7.0; SmartSpeech Technology; WindBlock, SoundRecover2, WhistleBlock & Tinnitus Balance; Roger Technology; SpeechSensor, StereoZoom 2.0 & Tap Control on 70/90; Spheric Speech Clarity 2.0 on Sphere; 2–4 yrs warranty",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/phonak-audeo-infinio/01-front.webp",
      "/media/products/phonak-audeo-infinio/02-lifestyle.webp",
      "/media/products/phonak-audeo-infinio/03-box-contents.webp"
    ],
    "image": "/media/products/phonak-audeo-infinio/01-front.webp"
  },
  {
    "id": 4,
    "name": "Unitron Stride V-PR",
    "slug": "unitron-stride-v-pr",
    "description": "Unitron's rechargeable power behind-the-ear hearing aid on the Vivante platform with direct connectivity, built for users who need more gain and acoustic coupling than a receiver-in-canal device.\nJune 2026 MRP — Stride V-PR (unit incl. Charger / 2-aid kit): V1-PR ₹60,000 / ₹1,04,000 · V3-PR ₹71,000 / ₹1,26,000 · V5-PR ₹1,14,000 / ₹2,12,000 · V7-PR ₹2,03,000 / ₹3,90,000 · V9-PR ₹3,00,000 / ₹5,84,000. Charger Combi BTE 2: ₹8,000; battery-operated Stride V-UP from ₹46,000/unit.",
    "price": 60000,
    "mrp": null,
    "stock": 8,
    "category": "Hearing Aids",
    "brand": "Unitron",
    "style": "Behind-the-ear (BTE), rechargeable power",
    "battery": "Rechargeable lithium-ion (Unitron Charger Combi BTE 2 included; standalone ₹8,000)",
    "tech_levels": "Stride V9-PR (20 ch), V7-PR (20 ch), V5-PR (16 ch), V3-PR (12 ch), V1-PR (12 ch)",
    "hearing_loss": "Mild to severe-profound (P-68 receiver / Slim Tube; UP-84 on Stride V-UP)",
    "features": "AutoFocus 360; HyperFocus; direct universal Bluetooth; Tap Control; IP68; FLEX:TRIAL & Flex:upgrade; 6 colours",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/unitron-stride-v-pr/01-front.webp",
      "/media/products/unitron-stride-v-pr/02-graphite.webp",
      "/media/products/unitron-stride-v-pr/03-sand.webp"
    ],
    "image": "/media/products/unitron-stride-v-pr/01-front.webp"
  },
  {
    "id": 3,
    "name": "Unitron Moxi S-R",
    "slug": "unitron-moxi-s-r",
    "description": "Built on the Unitron Smile platform with Integra OS and a newly designed water-resistant rechargeable housing, combining AntiShock, Pinna Effect 2, Tinnitus Masker and 14-day FLEX:TRIAL.\nJune 2026 MRP — Moxi S-R (unit incl. ChargerGo / 2-aid kit): S1-R ₹81,000 / ₹1,26,000 · S3-R ₹91,000 / ₹1,46,000 · S5-R ₹1,34,000 / ₹2,32,000 · S7-R ₹2,23,000 / ₹4,10,000 · S9-R ₹3,23,000 / ₹6,10,000. Standalone ChargerGo RIC S: ₹18,000.",
    "price": 81000,
    "mrp": null,
    "stock": 8,
    "category": "Hearing Aids",
    "brand": "Unitron",
    "style": "Receiver-in-canal (RIC), rechargeable",
    "battery": "Rechargeable lithium-ion (ChargerGo RIC S included; standalone ₹18,000)",
    "tech_levels": "Moxi S9-R (20 ch), S7-R (20 ch), S5-R (16 ch), S3-R (12 ch), S1-R (12 ch)",
    "hearing_loss": "Mild to profound (S-47, M-51, P-59, UP-71 receivers)",
    "features": "Integra OS; AntiShock & Wind Control; AutoFocus 360 & HyperFocus (S9); Tap Control (S3–S9); Pinna Effect 2; Tinnitus Masker; RogerDirect & Remote Plus app; FLEX:TRIAL",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/unitron-moxi-s-r/01-front.webp",
      "/media/products/unitron-moxi-s-r/02-chargergo.webp",
      "/media/products/unitron-moxi-s-r/03-charger.webp"
    ],
    "image": "/media/products/unitron-moxi-s-r/01-front.webp"
  },
  {
    "id": 2,
    "name": "Unitron Moxi V-312",
    "slug": "unitron-moxi-v-312",
    "description": "The disposable-battery version of Moxi V-R for anyone who prefers changing a size 312 cell (PowerOne 312 MF 6-pack ₹240) over a charging case, built on the Vivante platform with direct Bluetooth streaming, HyperFocus and Remote Plus app support.\nNot listed in the June 2026 MRP sheet — current clinic pricing is confirmed at your fitting (for current June 2026 battery-operated pricing, ask about Unitron Ativo RIC/BTE from ₹37,000 per unit).",
    "price": 0,
    "mrp": null,
    "stock": 0,
    "category": "Hearing Aids",
    "brand": "Unitron",
    "style": "Receiver-in-canal (RIC), size 312 battery",
    "battery": "Size 312 zinc-air (disposable; PowerOne 312 MF 6-pack ₹240)",
    "tech_levels": "V9, V7, V5, V3",
    "hearing_loss": "Mild to profound (S, M, P and UP receivers)",
    "features": "Universal Bluetooth streaming; HyperFocus; Remote Plus app support; FLEX:TRIAL & Flex:upgrade",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/unitron-moxi-v-312/01-front.webp",
      "/media/products/unitron-moxi-v-312/02-espresso.webp",
      "/media/products/unitron-moxi-v-312/03-sand.webp"
    ],
    "image": "/media/products/unitron-moxi-v-312/01-front.webp"
  },
  {
    "id": 1,
    "name": "Unitron Moxi V-R",
    "slug": "unitron-moxi-v-r",
    "description": "Unitron's smallest rechargeable receiver-in-canal hearing aid on the Vivante platform with direct connectivity, AutoFocus 360, HyperFocus, Tap Control and Flex:upgrade.\nJune 2026 MRP — Moxi V-R (unit incl. Charger / 2-aid kit): V1-R ₹62,000 / ₹1,04,000 · V3-R ₹73,000 / ₹1,26,000 · V5-R ₹1,16,000 / ₹2,12,000 · V7-R ₹2,05,000 / ₹3,90,000 · V9-R ₹3,02,000 / ₹5,84,000. Standalone Moxi V Charger: ₹10,000.",
    "price": 62000,
    "mrp": null,
    "stock": 8,
    "category": "Hearing Aids",
    "brand": "Unitron",
    "style": "Receiver-in-canal (RIC), rechargeable",
    "battery": "Rechargeable lithium-ion (Moxi V Charger included; standalone ₹10,000)",
    "tech_levels": "Moxi V9-R (20 ch), V7-R (20 ch), V5-R (16 ch), V3-R (12 ch), V1-R (12 ch)",
    "hearing_loss": "Mild to profound (S-47, M-51, P-59, UP-71 receivers)",
    "features": "AutoFocus 360; HyperFocus; 360 Conversation in Car; Tap Control; direct Bluetooth with universal connectivity; IP68; FLEX:TRIAL & Flex:upgrade; 6 colours",
    "is_active": 1,
    "created_at": "2026-12-07T07:39:17.000Z",
    "images": [
      "/media/products/unitron-moxi-v-r/01-front.webp",
      "/media/products/unitron-moxi-v-r/02-pewter.webp",
      "/media/products/unitron-moxi-v-r/03-charger.webp",
      "/media/products/unitron-moxi-v-r/04-family.webp"
    ],
    "image": "/media/products/unitron-moxi-v-r/01-front.webp"
  }
];

export const DEMO_SERVICES = [
  {
    "id": 1,
    "title": "Hearing Assessment & Audiometry",
    "description": "A full diagnostic session including otoscopy, pure-tone audiometry, speech audiometry and tympanometry. You leave with a clear audiogram and a written explanation of what it means.",
    "image": null
  },
  {
    "id": 2,
    "title": "Speech & Language Therapy",
    "description": "One-to-one therapy for children and adults with delayed speech, articulation difficulties, stammering or language delay, with home practice plans after every session.",
    "image": null
  },
  {
    "id": 3,
    "title": "Hearing Aid Fitting & Repair",
    "description": "Trial and fitting of Unitron and Phonak hearing aids programmed to your audiogram, plus cleaning, servicing and repair of devices you already own.",
    "image": null
  },
  {
    "id": 4,
    "title": "Tinnitus & Ear Care Consultation",
    "description": "Assessment and management for ringing in the ears, ear wax removal, and guidance on protecting your hearing at work, at home and while listening to music.",
    "image": null
  }
];

export const DEMO_SETTINGS = {
  "address": "202, Tower Lotus 1, Aimnabad, Greater Noida West, Bisrakh, Gautam Buddha Nagar, Uttar Pradesh 201306",
  "email": "roshanimishra942@gmail.com",
  "facebook": "",
  "gstin": "09AASFH2536A1ZG",
  "hours": "",
  "instagram": "",
  "legal_name": "HEAR CONNECT LLP",
  "map_link": "https://www.google.com/maps?q=28.401373207827213,77.56694503051285",
  "payment_qr_image": "",
  "phone": "+91 87070 21975",
  "udyam_no": "UDYAM-UP-28-0161041",
  "upi_id": "",
  "whatsapp": ""
};
