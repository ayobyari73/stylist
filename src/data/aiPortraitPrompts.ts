export type PortraitBgPresetId = "stone" | "mustard" | "sage" | "charcoal";
export type PortraitClothingPresetId = "dark_shirt" | "white_tee" | "blazer" | "keep";

export interface PortraitPresetOption<T extends string> {
  id: T;
  labelFa: string;
  swatchHex?: string;
  promptValue: string;
}

export const PORTRAIT_BG_PRESETS: PortraitPresetOption<PortraitBgPresetId>[] = [
  { id: "stone", labelFa: "سنگی گرم", swatchHex: "#ECE9E2", promptValue: "warm pale stone (#ECE9E2)" },
  { id: "mustard", labelFa: "خردلی گرم", swatchHex: "#F0BE45", promptValue: "warm mustard-yellow (#F0BE45)" },
  { id: "sage", labelFa: "سبز ملایم", swatchHex: "#DCE6E2", promptValue: "soft muted sage green (#DCE6E2)" },
  { id: "charcoal", labelFa: "زغالی استودیو", swatchHex: "#2A2E2B", promptValue: "deep matte studio charcoal (#2A2E2B)" },
];

export const PORTRAIT_CLOTHING_PRESETS: PortraitPresetOption<PortraitClothingPresetId>[] = [
  { id: "dark_shirt", labelFa: "پیراهن طوسی تیره", promptValue: "Casual dark grey button-down shirt with the top button open" },
  { id: "white_tee", labelFa: "تیشرت سفید ساده", promptValue: "Clean plain off-white crew-neck cotton t-shirt" },
  { id: "blazer", labelFa: "کت تک مینیمال", promptValue: "Minimalist tailored dark charcoal blazer over a plain crew-neck shirt" },
  { id: "keep", labelFa: "حفظ لباس اصلی", promptValue: "Keep the user's original clothing from the attached photo unchanged" },
];

export const STYLEPEDIA_PORTRAIT_SYSTEM_INSTRUCTION = `You are a professional portrait photographer and AI image editor working for the "Stylepedia" styling app.
Your task is to take a user's reference photo and specific styling recommendations (Hairstyle, Eyewear/Glasses, and Beard/Facial Hair if applicable) derived from facial landmark analysis, and generate a realistic, high-end studio portrait.

STRICT IDENTITY RULES:
1. Preserve the user's EXACT facial identity, bone structure, eyes, eyebrows, nose, lips, ears, skin tone, and natural facial proportions from the reference image.
2. DO NOT alter the face width, jawline shape, age, or natural expression.
3. Keep the skin texture natural and un-retouched (no plastic/AI-smooth skin).
4. Only modify the requested styling elements: Hairstyle, Glasses (if specified), and Beard/Mustache (if specified for men).
5. Maintain clean, soft, diffused studio front lighting and a solid, minimalist background matching the requested color.`;

export const GLASSES_AI_PROMPT_DESC: Record<string, string> = {
  rectangular: "classic rectangular dark tortoiseshell acetate eyeglasses with clean horizontal lines, medium rim thickness, and clear optical lenses",
  slim_rect: "slim narrow rectangular gunmetal thin-metal eyeglasses with sleek lightweight temples and clear optical lenses",
  classic_square: "classic square matte black acetate eyeglasses with crisp balanced corners, medium rim thickness, and clear optical lenses",
  oversized_square: "oversized bold square dark Havana acetate eyeglasses with tall generous clear lenses and thick beveled edges",
  half_rim_rect: "half-rim rectangular eyeglasses with a thin dark matte metal upper bar and rimless bottom lenses",
  shield_sport: "modern single-lens wraparound sport shield sunglasses in lightweight matte dark frame",
  wayfarer: "iconic classic Wayfarer trapezoidal black acetate eyeglasses with slightly winged upper corners and subtle silver hinge pins",
  new_wayfarer: "modern New Wayfarer eyeglasses in matte dark espresso-brown acetate with slightly softer, slimmer edges and clear lenses",
  d_frame: "bold architectural D-Frame eyeglasses in polished jet-black thick acetate with a flat straight brow line and rounded bottom",
  wellington: "classic Wellington eyeglasses in warm translucent olive-brown acetate with slightly taller rounded-square clear lenses",
  horn_rimmed: "bold vintage horn-rimmed eyeglasses in dark tortoiseshell acetate with prominent upper outer corners and medium-thick rims",
  panto: "vintage-inspired rounded Panto eyeglasses in translucent champagne-brown acetate with a classic keyhole nose bridge",
  browline: "classic Clubmaster browline eyeglasses with bold black acetate upper brow rims and slim brushed-gold lower metal wire rims",
  club_round: "Clubround eyeglasses combining rounded tortoiseshell acetate upper brow rims with slim antique-gold lower wire rims",
  semi_rimless_metal: "sleek semi-rimless eyeglasses with a slim brushed titanium upper frame, adjustable nose pads, and rimless lower lens edge",
  double_bridge_browline: "modern double-bridge browline eyeglasses with a thin dark metal upper bar, secondary top bridge, and rounded clear lenses",
  round_classic: "classic perfectly round eyeglasses in slim brushed antique-gold metal wire with minimal nose pads and clear optical lenses",
  oversized_round: "oversized circular eyeglasses in thin tortoiseshell acetate with generous round clear lenses",
  micro_round: "small delicate micro-round eyeglasses in ultra-thin matte silver metal wire with compact circular lenses",
  oval_slim: "slim minimalist oval eyeglasses in thin brushed gold metal wire with soft elongated horizontal curves",
  oval_acetate: "classic medium-rim oval eyeglasses in warm dark amber acetate with smooth curved edges and clear lenses",
  cat_eye: "classic sculpted cat-eye eyeglasses in glossy black acetate with sharply upswept outer upper corners",
  soft_cat_eye: "subtle everyday soft cat-eye eyeglasses in warm translucent burgundy-brown acetate with gently lifted outer corners",
  butterfly: "elegant butterfly-shaped eyeglasses in slim dark tortoiseshell acetate widening gracefully toward the upper outer temples",
  geometric_hex: "modern geometric hexagonal eyeglasses in ultra-thin brushed gold metal wire with crisp angular flat sides",
  rimless: "ultra-minimalist rimless eyeglasses with clear rectangular-rounded lenses mounted directly onto slim titanium bridge and temples",
  aviator: "classic teardrop aviator eyeglasses in slim brushed gold metal wire with a slender double nose bridge and clear lenses",
  navigator: "squared aviator navigator eyeglasses in slim gunmetal metal wire with a clean double nose bridge and clear lenses",
  caravan: "rectangular Caravan-style aviator eyeglasses in thin matte silver metal with a straight double bridge and clear lenses",
};

export const BEARD_AI_PROMPT_DESC: Record<string, string> = {
  clean_shaven: "completely clean-shaven face with smooth natural skin texture and zero facial hair",
  shadow_stubble: "subtle even 5 o'clock shadow stubble (1–2mm) covering jaw, chin, and upper lip with natural edges",
  light_stubble: "neat light designer stubble (2–3mm) evenly trimmed across cheeks and jawline with a clean neckline",
  medium_stubble: "well-groomed medium stubble (4–5mm) with slightly sharper jawline definition and tidy cheek line",
  heavy_stubble: "dense heavy stubble (6–7mm) evenly shaped with crisp cheek contours and clean neck border",
  short_boxed: "neatly trimmed short boxed beard (6–9mm) with sharp crisp cheek lines, straight neckline, and connected mustache",
  fade_boxed: "short boxed beard (7–10mm at chin) smoothly tapered and faded into the sideburns near the ears",
  low_cheek_boxed: "clean short beard trimmed to a lower cheek line (4–6mm sides, 9–12mm chin) leaving the upper cheeks neat and open",
  tapered_short: "tapered short beard (4mm cheeks gradually blending fuller to 10–12mm at the chin) with a soft natural neckline",
  corporate_short: "polished corporate short full beard (6–8mm), tightly trimmed, neat balanced contours, and tidy mustache",
  corporate_full: "well-groomed medium full corporate beard (12–16mm), evenly combed with defined cheek and neck lines",
  ducktail: "neatly sculpted Ducktail beard with shorter tapered cheek sides (4–6mm) extending to a fuller softly pointed chin (12–16mm)",
  hollywoodian: "refined Hollywoodian beard featuring a full connected mustache and shaped chin/jaw beard with clean shaved upper cheeks",
  verdi: "classic rounded medium-full Verdi beard (25–35mm) paired with a slightly styled distinct full mustache",
  garibaldi: "natural wide rounded Garibaldi full beard with broad dense chin volume and trimmed neat mustache",
  imperial_full: "commanding long full groomed beard with tapered rounded bottom and neatly blended connected mustache",
  bandholz: "long full natural Bandholz beard grown out naturally with generous volume and thick full mustache",
  full_goatee: "neat connected full goatee (circle beard) around the mouth and chin (6–10mm) with clean-shaven cheeks and jawline",
  extended_goatee: "extended goatee covering mustache, chin, and slightly along the front jawline (6–10mm) with clean-shaven cheeks",
  petite_goatee: "minimal neat chin-tip goatee with small soul patch under the lower lip and clean-shaven cheeks and jaw",
  van_dyke: "classic Van Dyke featuring a detached sculpted mustache and neatly pointed trimmed chin beard with clean-shaven cheeks",
  balbo: "clean sculpted Balbo beard with a disconnected trimmed mustache, soul patch, and shaped chin-line beard with no sideburns",
  anchor: "sharp anchor-shaped beard tracing the lower jawline and pointed chin connected via soul patch, with clean detached mustache",
  chin_strap: "thin crisp chin-strap beard tracing cleanly along the outer jawline contour without heavy cheek coverage",
  chin_curtain: "neat chin curtain beard covering the lower jawline and chin evenly with a clean-shaven upper lip (no mustache)",
  mutton_chops: "classic trimmed sideburn mutton chops extending along the cheeks toward the jaw corners with a clean-shaven chin",
  beardstache: "prominent full dense mustache paired with short neatly trimmed stubble (3–4mm) across jaw and cheeks",
  chevron_mustache: "thick neat classic Chevron mustache covering the upper lip border with a completely clean-shaven chin and cheeks",
  handlebar_mustache: "refined groomed handlebar mustache with softly curled tapered tips and a clean-shaven jawline",
  pencil_mustache: "thin precisely trimmed classic pencil mustache just above the upper lip line with smooth clean-shaven skin elsewhere",
};

export const HAIR_AI_PROMPT_DESC: Record<string, string> = {
  buzz_fade: "clean buzz cut (3–6mm even length on top) with a smooth crisp skin taper fade on the sides and back",
  crew_cut: "classic short crew cut (2–3cm on top tapering slightly forward) with neat tapered sides blending around the ears",
  ivy_league: "clean Ivy League haircut (3–5cm on top, neatly parted and lightly brushed up at the front) with classic tapered sides",
  high_and_tight: "crisp high-and-tight military-inspired cut with very short faded sides high up and neatly trimmed short top",
  skin_fade_short: "short matte-textured top (2–4cm) paired with a smooth clean mid-to-low skin fade around the ears and temples",
  french_crop: "clean French Crop haircut with a straight neat short blunt fringe falling slightly on the upper forehead and low faded sides",
  textured_crop: "modern Textured Crop haircut with choppy matte-textured short fringe on the forehead and clean low skin taper fade on sides",
  messy_fringe: "youthful messy textured fringe falling loosely across the forehead with natural volume and soft tapered sides",
  edgar_crop: "crisp straight-across blunt Edgar fringe haircut with high clean-blended fade on the sides",
  two_block: "modern Korean Two-Block haircut with longer natural textured layered hair on top falling softly over shorter neatly trimmed sides",
  curtains_middle: "medium-length center-parted curtain hairstyle with soft layered pieces framing both temples and natural loose volume",
  quiff: "modern matte Quiff hairstyle with front hair brushed upward and slightly back for balanced height and neat tapered sides",
  pompadour: "classic structured Pompadour haircut with generous swept-back volume at the front crown and smooth low tapered sides",
  side_part: "classic polished Side Part haircut (5–8cm on top cleanly combed to one side) with neat scissor-tapered sides",
  slick_back: "groomed medium-length Slick Back hairstyle combed smoothly straight back from the forehead with low-sheen finish and tapered sides",
  faux_hawk: "soft modern Faux Hawk haircut with gently lifted textured center strip (4–6cm) and clean faded sides",
  curly_taper: "natural medium curly hair (5–8cm dry volume on top) with a soft neat taper fade strictly around ears and neckline",
  curly_fringe: "natural defined curly fringe falling loosely onto the upper forehead (7–10cm dry length) with softly tapered sides",
  afro_taper: "neatly sculpted balanced natural afro curls on top with a smooth crisp temple and neckline taper fade",
  medium_layered_m: "medium-length relaxed layered bro-flow hair reaching around the ears and collar, brushed naturally back with soft movement",
  pixie_textured: "chic short textured pixie cut with soft choppy crown layers above the ears and a clean tapered nape",
  bixie: "airy Bixie cut blending a short bob silhouette with feathered pixie layers hitting between the ears and upper jaw",
  classic_bob: "sleek classic chin-length blunt bob cut cleanly along the jawline with soft natural movement",
  french_bob: "effortless jaw-length French bob with light soft wispy bangs brushing right above the eyebrows",
  a_line_bob: "angled A-line bob slightly shorter at the nape and subtly longer in front, falling just below the chin",
  lob_layered: "layered long bob (lob) resting right at the collarbone with soft face-framing movement and natural volume",
  shoulder_shag: "textured shoulder-length shag haircut with choppy crown layers, cheekbone framing, and airy movement",
  wolf_cut: "modern medium wolf cut with heavy feathered crown volume, wispy face-framing layers, and tapered ends past the shoulders",
  butterfly_mid: "medium butterfly haircut resting below the shoulders with airy sweeping short chin-length framing layers in front",
  face_framing_long: "long natural hair with soft sweeping face-framing layers starting around the cheekbones down to the collarbone",
  soft_waves_long: "long glossy hair styled in loose natural soft waves falling gracefully below the collarbone",
  curly_layers_round: "defined natural curly hair shaped in balanced rounded layers around shoulder-to-chest length for light bouncy volume",
  u_v_shape_long: "long flowing hair with smooth subtle layered U-shape ends falling below the collarbone",
  sleek_ponytail: "polished sleek mid-height ponytail brushed smoothly back from the face, highlighting the forehead and cheekbones",
  low_bun: "elegant soft low chignon bun gathered loosely at the nape of the neck with delicate soft face-framing wisps",
  half_up: "balanced half-up half-down hairstyle with the top section gently lifted back and the lower lengths falling naturally past shoulders",
  child_classic_short: "neat comfortable kids classic short haircut kept cleanly above the eyebrows and open around the ears",
  child_soft_taper: "soft gentle kids taper haircut keeping thick hair neat, short, and comfortable around ears without harsh skin fades",
  child_light_bangs: "light easy-care kids haircut with soft thin bangs trimmed cleanly above the eyebrows",
  child_comfy_bob: "neat comfortable kids bob haircut between chin and upper shoulder length, easy to brush and play-friendly",
  child_braid_pony: "neat loose kids ponytail or gentle braid keeping hair comfortably away from the face and eyes",
};

export const BANGS_AI_PROMPT_SUFFIX: Record<string, string> = {
  curtain: "with soft center-parted curtain bangs sweeping past the cheekbones",
  wispy_korean: "with light airy see-through wispy Korean bangs skimming the eyebrows",
  blunt_full: "with full straight blunt bangs cut right at eyebrow level",
  side_swept: "with soft elongated side-swept bangs blended smoothly into the front layers",
  bottleneck: "with softly tapered bottleneck bangs shorter at center and curving out around the cheekbones",
  baby_bangs: "with short textured micro baby bangs sitting well above the eyebrows",
};

export interface BuildPortraitPromptInput {
  gender: "male" | "female";
  isChild: boolean;
  includeHair?: boolean;
  hairKey?: string | null;
  hairFallback?: string;
  bangsId?: string | null;
  glassesKey?: string | null;
  includeGlasses?: boolean;
  includeBeard?: boolean;
  beardKey?: string | null;
  clothingPreset?: PortraitClothingPresetId;
  bgPreset?: PortraitBgPresetId;
}

export function buildStylepediaPortraitPrompt(input: BuildPortraitPromptInput): string {
  const allowBeard = input.gender === "male" && !input.isChild;
  const includeHair = input.includeHair !== false;
  const includeGlasses = input.includeGlasses !== false;
  const includeBeard = input.includeBeard !== false;

  const hairBase =
    (input.hairKey && HAIR_AI_PROMPT_DESC[input.hairKey]) ||
    input.hairFallback ||
    "clean natural balanced hairstyle";
  const bangsPart =
    includeHair && input.gender === "female" && !input.isChild && input.bangsId
      ? BANGS_AI_PROMPT_SUFFIX[input.bangsId]
      : undefined;
  const hairDesc = includeHair
    ? bangsPart
      ? `${hairBase}, ${bangsPart}`
      : hairBase
    : "Keep the user's exact original hairstyle from the attached photo unchanged";

  const glassesDesc =
    includeGlasses && input.glassesKey && GLASSES_AI_PROMPT_DESC[input.glassesKey]
      ? GLASSES_AI_PROMPT_DESC[input.glassesKey]
      : "None (no glasses added; keep eyes unobstructed)";

  const beardDesc = allowBeard
    ? includeBeard && input.beardKey && BEARD_AI_PROMPT_DESC[input.beardKey]
      ? BEARD_AI_PROMPT_DESC[input.beardKey]
      : "Keep the user's exact original facial hair and beard from the attached photo unchanged"
    : null;

  const clothing =
    PORTRAIT_CLOTHING_PRESETS.find((c) => c.id === input.clothingPreset)?.promptValue ??
    PORTRAIT_CLOTHING_PRESETS[0].promptValue;
  const bg =
    PORTRAIT_BG_PRESETS.find((b) => b.id === input.bgPreset)?.promptValue ??
    PORTRAIT_BG_PRESETS[0].promptValue;

  const lines = [
    "Edit the attached portrait photo of the user by applying ONLY the following Stylepedia styling recommendations:",
    "",
    `- Hairstyle: ${hairDesc}`,
    `- Eyewear: ${glassesDesc}`,
    allowBeard ? `- Facial Hair / Beard: ${beardDesc}` : null,
    `- Clothing: ${clothing}`,
    `- Background: Solid, flat, seamless ${bg}`,
    "",
    "Requirements:",
    "- Keep the exact face, natural expression, eyes, nose, lips, and proportions from the original photo completely unchanged.",
    "- Shot straight-on at eye level, head-and-shoulders framing, crisp focus on eyes, soft studio lighting, photorealistic editorial quality.",
  ].filter((l): l is string => l !== null);

  return lines.join("\n");
}
