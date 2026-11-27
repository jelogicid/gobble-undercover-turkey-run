const SPRITE_MANIFEST = {
  turkey: './assets/turkey.png',
  parcelBox: './assets/parcel_box.png',
  farmer: './assets/farmer.png',
  oven: './assets/oven.png',
  cagedTurkey: './assets/caged_turkey.png',
  bgBarn: './assets/bg_barn.jpg',
  bgPantry: './assets/bg_pantry.jpg',
  bgKitchen: './assets/bg_kitchen.jpg',
  bgBanquet: './assets/bg_banquet.jpg',
  bgYard: './assets/bg_yard.jpg',
};

/**
 * Loads local offline sprites and stage backgrounds under game/assets/.
 * Never performs external requests; missing sprites fall back gracefully in render.js.
 */
export function loadGameSprites() {
  const sprites = Object.create(null);

  const ready = Promise.all(
    Object.entries(SPRITE_MANIFEST).map(
      ([key, relPath]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            sprites[key] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = relPath;
        }),
    ),
  );

  return { sprites, ready };
}
