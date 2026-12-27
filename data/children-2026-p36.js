// DonationValues.org · original sold-search suggestions · CC BY 4.0.
// Keep each comparison at the level of detail the donor chose.
const childStyles = [
  ['kids', 1821, 'cotton T-shirt', 'Check the cotton content, size and neckline. Compare one shirt with similar fading.', ['cotton tee', 'cotton tees', 'cotton tee shirt']],
  ['kids', 1822, 'polo shirt', 'Match sleeve length, fabric and size. Check the collar for curling or stains.', ['polo shirts', 'polo', 'polos']],
  ['kids', 1826, 'pullover hoodie', 'Match the size and lining. Check for pilling and wear around the pocket and cuffs.', ['pullover hoodies', 'hooded pullover sweatshirt']],
  ['kids', 1826, 'zip up hoodie', 'Match the length of the zip and the lining. Check the zipper and cuffs.', ['zip up hoodies', 'zip front hoodie']],
  ['kids', 1828, 'straight leg jeans', 'Check the size, adjustable waist and wear at the knees. Compare one straight-cut pair.', ['straight jeans']],
  ['kids', 1828, 'skinny jeans', 'Match size and stretch. Check for worn knees and a stretched waistband.', []],
  ['kids', 1830, 'cotton leggings', 'Compare the fabric blend and size. Look for thinning at the knees.', []],
  ['kids', 1833, 'cotton dress', 'Match the size, fabric and occasion. Check the hem and underarms for stains.', ['cotton dresses']],
  ['kids', 1834, 'two piece pajamas', 'Match the size and fabric. Check that the price includes both pieces.', ['2 piece pajamas', 'two piece pajama set', '2 piece pajama set', 'two piece pjs']],
  ['kids', 1685, 'lace up sneakers', 'Match brand, model and size. Compare a pair with similar tread and heel wear.', ['lace up athletic shoes']],
  ['kids', 1686, 'rubber rain boots', 'Compare one pair in the same size. Check the lining, tread and cracks at the toes.', ['rubber boots']],
  ['baby', 1801, 'bodysuit', 'Match the size in months and sleeve length. Check snaps and stains. Compare one piece.', ['bodysuits', 'body suit', 'body suits']],
  ['baby', 1804, 'footed sleeper', 'Compare one sleeper in the same month size. Check the feet and fasteners.', ['footed sleepers']],
];
const childGear = [
  [1843, 'single stroller', 'Check that it seats one child and folds the same way. Match model year and included accessories.', ['single strollers', 'single baby stroller', 'single seat stroller', 'stroller for one child', 'stroller for one baby']],
  [1845, 'umbrella stroller', 'Match model, seat recline and canopy. Check the wheels and how it folds.', ['umbrella strollers', 'umbrella fold stroller']],
  [1080, 'high chair with tray', 'Look for the tray in the photos. Check the model, folding style and included straps.', ['highchair with tray', 'high chairs with trays', 'baby high chair with tray', 'baby highchair with tray']],
  [1855, 'audio baby monitor', 'Check that it’s audio only. Count the parent receivers and power adapters included.', ['audio only baby monitor', 'baby audio monitor', 'audio baby monitors']],
  [1855, 'video baby monitor', 'Match the model, camera count and screen. Check which power adapters come with it.', ['baby video monitor', 'video baby monitors']],
  [1944, 'plastic dollhouse', 'Compare the size and number of floors. Check which furniture and dolls come with it.', ['plastic doll house', 'plastic dollhouses']],
  [1944, 'wooden dollhouse', 'Match the scale, number of floors and finish. Check whether the furniture is included.', ['wooden doll house', 'wood dollhouse', 'wood doll house']],
  [1961, 'toddler tricycle', 'Check the wheel size, pedals and whether it comes with a push handle.', ['toddler trike', 'toddler tricycles', 'toddler trikes']],
  [1962, 'foot powered ride on toy', 'Compare the seat height and wheel wear. Leave out motorized toys and pedal cars.', ['foot to floor ride on toy', 'foot powered ride on']],
  [1962, 'battery powered ride on toy', 'Match the model and voltage. Check whether a working battery and charger are included.', ['battery operated ride on toy']],
  [1962, 'toddler ride on toy', 'Match how it moves. A foot-powered toy, a pedal toy and a battery-powered ride can fetch different prices.', ['toddler ride on toys']],
];
