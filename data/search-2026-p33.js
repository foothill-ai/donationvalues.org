// Original, fixed search examples · DonationValues.org · CC BY 4.0.
// All terms are public. These examples contain no listings, quotes or prices.
const modelExamples = [
  [284, 'TI-84 Plus', 'Match the monochrome screen and slide cover. Exclude the CE and Silver editions.', ['TI84 Plus']],
  [284, 'TI-84 Plus CE', 'Check the charging port, cable and cover. Compare the Python edition separately.', ['TI84 Plus CE']],
  [284, 'TI-83 Plus', 'Match the standard model and slide cover. Check for missing pixels and worn keys.', ['TI83 Plus']],
  [283, 'TI BA II Plus', 'Check the display and keys. Separate the Professional edition from the standard one.', ['BA II Plus', 'BA 2 Plus']],
  [61, 'Nintendo Switch V2 with dock', 'Look for HAC-001(-01) and compare the controllers, dock and power adapter. Exclude games.', ['Switch V2', 'Nintendo Switch V2']],
  [62, 'Nintendo Switch Lite', 'Check stick drift, battery life and the charger. A bundle of games can change the price.', ['Switch Lite']],
  [66, 'Nintendo Switch Pro Controller HAC-013', 'Match the original controller and check the sticks and charging port.', ['Switch Pro Controller', 'Nintendo Switch Pro Controller']],
  [66, 'Xbox wireless controller 1914', 'Check the model in the battery compartment. Compare stick wear and a matching battery cover.', ['Xbox controller 1914']],
  [29, 'Canon EOS Rebel T6 body only', 'Match the shutter count if known, battery and charger. Skip T6i cameras and kits with lenses.', ['Canon Rebel T6', 'Canon EOS Rebel T6']],
  [29, 'Nikon D3500 body only', 'Look for a similar shutter count, battery and charger. Exclude lens kits.', ['Nikon D3500', 'D3500']],
  [5, 'iPad 9th generation 64GB Wi-Fi', 'Match storage and Wi-Fi only. Check for screen damage, battery wear and activation lock.', ['iPad 9th gen 64GB WiFi', 'iPad 9th generation 64GB WiFi']],
  [6, 'Kindle Paperwhite 11th generation 8GB', 'Check storage and screen wear. Match the same ad settings and exclude Signature editions.', ['Kindle Paperwhite 11th gen 8GB']],
];
const beddingExamples = [
  [1202, 'fitted sheet', 'Check pocket depth and elastic. Compare one fitted sheet with another.', ['sheet fitted']],
  [1203, 'flat sheet', 'Compare one top sheet of the same fabric. Check the hem for wear.', ['sheet flat', 'top sheet']],
  [1204, 'sheet set', 'Count the sheets and pillowcases. Compare sets with the same pieces.'],
  [1207, 'duvet cover', 'Compare the cover alone and check the closures. The insert has a separate value.'],
  [1208, 'comforter', 'Match the fill and check for clumps. A duvet cover alone is a different item.'],
  [1209, 'quilt', 'Match the fabric and stitching. Compare handmade or collectible quilts separately.'],
  [1210, 'coverlet', 'Check the fabric, weave and wear along the edges. Compare single coverlets.'],
  [1211, 'bedspread', 'Check the drop length and fabric. Compare one bedspread without extra shams.', ['bed spread']],
  [1212, 'blanket', 'Match the material and thickness. Look for thinning and frayed edges.'],
  [1215, 'mattress pad', 'Match the thickness and pocket depth. Check for stains and stretched elastic.'],
  [1217, 'bed skirt', 'Match the drop length, style and fabric. Check for tears at the corners.', ['dust ruffle', 'skirt dust ruffle']],
  [997, 'electric blanket', 'Match the number of controllers and heat zones. Compare only working blankets.', ['heated blanket', 'blanket electric']],
];
const bedSizes = [
  ['Twin'], ['Twin XL', 'twin extra long'], ['Full', 'double'], ['Queen'], ['King'],
  ['California king', 'cal king'], ['Full/Queen'],
];
