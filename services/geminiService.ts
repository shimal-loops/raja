import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { JewelryCategory } from "../types";

// Use gemini-2.5-flash-image - the original model that supports image I/O
const MODEL_NAME = "gemini-2.5-flash-image";

const detectMimeType = (base64: string): string => {
  if (base64.startsWith("/9j/")) return "image/jpeg";
  if (base64.startsWith("iVBOR")) return "image/png";
  if (base64.startsWith("UklGR")) return "image/webp";
  return "image/jpeg";
};

const cleanBase64 = (data: string): string => {
  return data.includes(",") ? data.split(",")[1] : data;
};

// Scale reference objects for accurate sizing
const SCALE_REFERENCE_OBJECTS = {
  earring: "A standard earring back/post is about 8-10mm tall",
  pendant: "A US dime coin is 18mm in diameter",
  ring: "A standard wedding band is 4-6mm wide",
  bracelet: "A watch face is typically 38-44mm diameter"
};

const LOGO_PATH = "/rajaJewellers/api/get_logo.php";

const fetchAsDataUrl = async (path: string): Promise<string | null> => {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const FRAME_PATH = "/rajaJewellers/frame.png";

const addWatermark = async (imageDataUrl: string): Promise<string> => {
  const logoDataUrl = await fetchAsDataUrl(LOGO_PATH);

  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) { resolve(imageDataUrl); return; }

    const img = new Image();
    img.onload = async () => {
      canvas.width = img.width;
      canvas.height = img.height;

      // 1. White base background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, img.width, img.height);

      // 2. Draw result image (3px top/bottom breathing room)
      const marginY = 3;
      const marginX = 0;
      const innerW = img.width - (marginX * 2);
      const innerH = img.height - (marginY * 2);
      ctx.drawImage(img, marginX, marginY, innerW, innerH);

      // 3. Gold gradient frame border
      const goldGrad = ctx.createLinearGradient(0, 0, img.width, img.height);
      goldGrad.addColorStop(0, '#D4AF37');
      goldGrad.addColorStop(0.2, '#F9F295');
      goldGrad.addColorStop(0.5, '#E6BE8A');
      goldGrad.addColorStop(0.8, '#F9F295');
      goldGrad.addColorStop(1, '#B8860B');

      const borderWidth = Math.round(img.width * 0.008);
      ctx.lineWidth = borderWidth;
      ctx.strokeStyle = goldGrad;
      ctx.strokeRect(marginX + borderWidth / 2, marginY + borderWidth / 2, innerW - borderWidth, innerH - borderWidth);

      // 4. Draw Logo in bottom-right corner
      if (logoDataUrl) {
        try {
          const logo = await loadImage(logoDataUrl);
          const logoW = Math.round(innerW * 0.22); // 22% of image width
          const logoH = Math.round(logo.height * (logoW / logo.width));
          const padding = Math.round(innerW * 0.025);
          const lx = img.width - logoW - padding;
          const ly = img.height - logoH - padding;

          // White pill background behind logo
          const bgPad = 6;
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = "#ffffff";
          const r = 8;
          const bx = lx - bgPad, by = ly - bgPad, bw = logoW + bgPad * 2, bh = logoH + bgPad * 2;
          ctx.beginPath();
          ctx.moveTo(bx + r, by);
          ctx.lineTo(bx + bw - r, by);
          ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
          ctx.lineTo(bx + bw, by + bh - r);
          ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
          ctx.lineTo(bx + r, by + bh);
          ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
          ctx.lineTo(bx, by + r);
          ctx.quadraticCurveTo(bx, by, bx + r, by);
          ctx.closePath();
          ctx.fill();

          ctx.globalAlpha = 1.0;
          ctx.drawImage(logo, lx, ly, logoW, logoH);
        } catch { /* skip logo */ }
      }

      ctx.globalAlpha = 1.0;
      try {
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(imageDataUrl);
      }
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
};

const cropTo34 = async (imageDataUrl: string): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const width = img.width;
      const height = img.height;
      const targetRatio = 3 / 4;
      const currentRatio = width / height;

      let sourceX = 0;
      let sourceY = 0;
      let sourceWidth = width;
      let sourceHeight = height;

      if (currentRatio > targetRatio) {
        // Too wide: crop horizontal sides
        sourceWidth = height * targetRatio;
        sourceX = (width - sourceWidth) / 2;
      } else {
        // Too tall: crop vertical sides (top/bottom)
        sourceHeight = width / targetRatio;
        sourceY = (height - sourceHeight) / 2;
      }

      canvas.width = sourceWidth;
      canvas.height = sourceHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, sourceWidth, sourceHeight);
      }
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
};

export const processJewelryFitting = async (
  personImageBase64: string,
  jewelryImageBase64: string,
  category?: JewelryCategory
): Promise<string> => {
  // Use VITE_GEMINI_API_KEY for Vite environment
  const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || (import.meta as any).env?.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const cleanPerson = cleanBase64(personImageBase64);
  const cleanJewelry = cleanBase64(jewelryImageBase64);

  const personMime = detectMimeType(cleanPerson);
  const jewelryMime = detectMimeType(cleanJewelry);

  // Get scale reference for the category
  const normalizedCategory = category?.toLowerCase();
  const scaleRef = normalizedCategory === "earrings" ? SCALE_REFERENCE_OBJECTS.earring
    : normalizedCategory === "pendant" ? SCALE_REFERENCE_OBJECTS.pendant
    : normalizedCategory === "rings" ? SCALE_REFERENCE_OBJECTS.ring
    : normalizedCategory === "bracelet" || normalizedCategory === "bangle" ? SCALE_REFERENCE_OBJECTS.bracelet
    : "Use common objects as size reference";

  // --- STRICT CATEGORY RULES ---
  let categoryRules = `
• Place jewelry on correct anatomical location.
• Scale proportionally to real-world human anatomy.
• Respect head tilt and camera perspective.
`;

  if (normalizedCategory === "earrings") {
    categoryRules = `
EARRING-SPECIFIC CONSTRAINTS:
• Anchor exactly at the ear piercing point (center of the lobe).
• CRITICAL REQUIREMENT: The provided jewelry image contains the back post, screw, or clasp (the part that goes through the ear). YOU MUST DIGITALLY ERASE THIS BACK PART entirely. Do NOT blend it into the ear or leave it visible. Only the front-facing ornamental design must be visible on the final render, as the post is hidden inside the piercing.
• STUD EARRINGS: Must NOT exceed 0.7x of the total ear lobe width. They must stay entirely within the fleshy part of the ear lobe.
• EXPECTED SIZE: Typical stud earrings are 6-12mm in diameter. If the asset is 10mm wide, it should appear as a small, delicate dot on the earlobe.
• DROP/DANGLE EARRINGS: Total length should not exceed 1.5x the ear lobe height. Width should not exceed the ear lobe width.
• OVERLAP FORBIDDEN: The earring must not overlap the edges of the ear or extend into the neck area.
• If both ears visible, maintain consistent scale on both sides.
• No floating gaps; must sit flush to skin.
`;
  } else if (normalizedCategory === "necklace" || normalizedCategory === "pendant") {
    categoryRules = `
NECKLACE/PENDANT CONSTRAINTS:
• If clothing is present, the necklace MUST be placed OUTSIDE/OVER the fabric.
• Center the pendant on the sternum line.
• The chain must follow the physical contours of the neck and collarbones.
• PENDANT SIZE GUIDANCE: 
  - Small pendant: 10-15mm (delicate, subtle)
  - Medium pendant: 15-25mm (noticeable, elegant)
  - Large pendant: 25-40mm (statement piece)
• The pendant should look proportional to the neck area - not overwhelming.
• Add soft contact shadows where the metal touches cloth/skin.
`;
  } else if (normalizedCategory === "rings") {
    categoryRules = `
RING-SPECIFIC CONSTRAINTS:
• Place exactly on the base of the RING FINGER (the fourth finger, next to the pinky). The ring must ALWAYS be placed on the ring finger.
• EXPECTED BAND WIDTH: Real rings are typically 2-6mm wide for fine jewelry, 6-10mm for statement rings.
• Proportion: Scale the ring band to match the finger's width (approx 2-4mm real-world equivalent for delicate rings, up to 8mm for bands).
• The ring must wrap around the finger, following the curved perspective.
• No "floating" rings; must sit snug to the skin.
• GEMSTONE SIZE: If there's a center stone, typical sizes are 3-8mm for engagement-style, 2-4mm for accent stones.
`;
  } else if (normalizedCategory === "bracelet" || normalizedCategory === "bangle") {
    categoryRules = `
BRACELET/BANGLE CONSTRAINTS:
• Place around the wrist bone area.
• EXPECTED WIDTH: Bangles are typically 3-10mm wide. Bracelets vary 5-15mm.
• Proportion: Scale to fit the wrist circumference with a realistic 5-10mm gap (slack).
• Bangles should maintain their rigid circular/oval shape while following wrist perspective.
• Bracelets should drape naturally according to gravity.
`;
  }



    const prompt = `
### ROLE:
You are an expert high-end jewelry retoucher and composite artist. Your task is to place the product asset onto the person with 100% DESIGN FIDELITY and REALISTIC ANATOMICAL PROPORTIONS.

### INPUTS:
1. SOURCE_PERSON: The human model who will wear the jewelry.
2. MASTER_ASSET (Image 2): The EXACT jewelry design. This is a fixed, legally protected asset.

### ACCURACY REQUIREMENTS (HIGHEST PRIORITY):
• EXACT SCALING: The jewelry MUST be scaled to match its real-world dimensions exactly.
• NO MAGNIFICATION: The jewelry should NOT appear larger than it would in real life. This is the #1 error to avoid.
• VISUAL VERIFICATION: If the jewelry looks "too big" or "prominent" in any way, REDUCE the scale.
• When in doubt, make it SMALLER rather than larger.

### REALISTIC SCALE & ANATOMY (CRITICAL):
• ANATOMICAL RULER: Use the person's features (ear size, neck width, finger thickness) as a scale reference.
• PROPORTIONAL INTEGRITY: The jewelry must look like it was physically present during the photo. Do not make it oversized or "cartoonishly" large.
• CONSERVATIVE SCALING: If there is any ambiguity, prioritize making the asset slightly smaller rather than slightly larger to maintain anatomical realism.
• PERSPECTIVE MATCHING: Warp and rotate the asset to match the 3D plane of the body part (e.g., the curve of the finger or the slope of the neck).

### MANDATORY DESIGN PRESERVATION (CRITICAL):
• PIXEL-PERFECT FIDELITY: The jewelry in the final output must be IDENTICAL to Image 2.
• NO ALTERATIONS: Do not change the metal texture, gemstone facets, stone count, or intricate metalwork (filigree/engravings).
• DO NOT SIMPLIFY: Even the smallest details of the jewelry must be preserved exactly as they appear in the master asset.
• FIXED GEOMETRY: Maintain the exact proportions, curves, and thickness of the jewelry piece.
• FORBIDDEN: Do not hallucinate extra stones, do not remove stones, and do not change the metal color.

### ULTRA-SHARP CLARITY & DIGITAL RENDERING (CORE REQUIREMENT):
• DIGITAL-GRADE SHARPNESS: The jewelry must have clean, high-contrast edges with zero compression artifacts or "smudging".
• MACRO PHOTOGRAPHY QUALITY: The final output should look like a professional macro jewelry photograph with crystalline clarity.
• ASSET ISOLATION: Strictly use the jewelry from Image 2 and IGNORE its original background. Do not blend the background of Image 2 into the output.
• SPECULAR HIGHLIGHTS: Add crisp, realistic specular highlights to the metal and gemstones to create "pop" and depth.
• NO BLUR: Eliminate all motion blur or soft focus on the jewelry asset.

### PLACEMENT & INTEGRATION:
${categoryRules}
• Lighting & Reflection: Match the direction, intensity, and color temperature of the light from the person's environment. Ensure high-frequency light reflections on the metal surfaces.
• Shadows: Add precise, tight ambient occlusion shadows where the jewelry meets skin to define the contact points cleanly.
• Perspective: Warp the jewelry ONLY to match the anatomical perspective of the wearer; do NOT distort the design's inherent geometry.

### FINAL OUTPUT SPECIFICATIONS:
• DO NOT CROP, RE-FRAME, OR RESIZE. The output image MUST maintain the exact same composition, dimensions, and framing as the original SOURCE_PERSON image.
• BACKGROUND: Keep the original background of source Image 1 exactly as it is.
• CONTENT: Return ONLY the processed image. No text, no frames, no status bars.
`;

  try {
    // Retry logic for better reliability (up to 2 retries)
    let lastError: Error | null = null;
    let result: string | null = null;
    
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response: GenerateContentResponse =
          await (ai.models as any).generateContent({
            model: MODEL_NAME,
            contents: [
              {
                role: "user",
                parts: [
                  { text: "REFERENCE_PERSON:" },
                  {
                    inlineData: {
                      data: cleanPerson,
                      mimeType: personMime,
                    },
                  },
                  { text: "MASTER_ASSET (NON-NEGOTIABLE DESIGN):" },
                  {
                    inlineData: {
                      data: cleanJewelry,
                      mimeType: jewelryMime,
                    },
                  },
                  {
                    text: `
STRICT ADHERENCE WARNING: 
The jewelry design is a FIXED ASSET. 
You must NOT simplify, modify, or hallucinate variations. 
Place it as-is onto the person with perfect integration.

${prompt}
`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.05, // Lower temperature for more consistent results
              topP: 0.95,
              topK: 16,
            },
          });

        const candidate = response.candidates?.[0];
        const imagePart = candidate?.content?.parts?.find(
          (part) => part.inlineData
        );

        if (imagePart?.inlineData?.data) {
          const outputMime = imagePart.inlineData.mimeType || "image/png";
          result = `data:${outputMime};base64,${imagePart.inlineData.data}`;
          break; // Success, exit retry loop
        }

        throw new Error("Model failed to return an image part.");
      } catch (attemptError) {
        lastError = attemptError as Error;
        console.warn(`Attempt ${attempt + 1} failed:`, attemptError);
        if (attempt < 2) {
          // Wait before retry (1 second, 2 seconds)
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
        }
      }
    }

    if (result) {
      const cropped = await cropTo34(result);
      return await addWatermark(cropped);
    }
    
    throw lastError || new Error("All retry attempts failed");
  } catch (error) {
    console.error("Jewelry fitting error:", error);
    throw new Error("Failed to generate edited jewelry image.");
  }
};
