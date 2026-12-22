// Tanlangan rasmni markazdan kvadratga kesib, 256x256 JPEG (~15–30 KB) ga keltiradi.
// Katta rasmlar internetga yuklanmaydi va server tomonidagi 100 KB chegarasiga doim sig'adi.
export async function fileToAvatar(file, size = 256) {
  if (!file || !file.type.startsWith("image/")) throw new Error("Iltimos, rasm faylini tanlang (JPG, PNG yoki WebP).");
  if (file.size > 15 * 1024 * 1024) throw new Error("Rasm 15 MB dan kichik bo'lsin.");

  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } // telefon rasmlari to'g'ri aylantiriladi
  catch { throw new Error("Bu rasmni ochib bo'lmadi. JPG, PNG yoki WebP tanlang."); }

  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // shaffof PNG qora bo'lib qolmasligi uchun
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  bmp.close?.();
  return canvas.toDataURL("image/jpeg", 0.88);
}
