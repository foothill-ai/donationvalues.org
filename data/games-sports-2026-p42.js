// DonationValues.org · original comparison prompts and fixed searches · CC BY 4.0.
// Each group gives a catalog key, optional selector label, general advice and searches.
// Names and model numbers identify products only. No third-party listings or amounts.
const gamesAndSports = [
  [1917, 'Game and edition', 'Check the edition and language on the box. Count pieces against the rules. Skip expansions and replacement parts.', [
    ['Ticket to Ride USA board game', 'Match the original U.S. map. Check the cards, trains and scoring markers. Skip other maps and anniversary boxes.', 'Ticket to Ride USA'],
    ['Catan 5th edition board game', 'Check the edition on the box. Match the base game, including terrain tiles, cards and player pieces. Skip extensions.', 'Catan fifth edition', 'Catan 5th edition'],
    ['Scrabble standard board game', 'Match the year and language. Count the tiles and racks. Skip travel editions and rotating boards.', 'standard Scrabble'],
    ['Clue classic board game', 'Match the box year, characters and board. Check the cards, envelope, tokens and weapons.', 'classic Clue'],
    ['Monopoly classic board game', 'Match the country and edition. Check the deeds, money, tokens and buildings. Skip themed editions.', 'classic Monopoly'],
    ['Pandemic base board game', 'Check the edition, role cards, cubes and research stations. Skip expansions and Legacy versions.', 'Pandemic base game'],
    ['Carcassonne base board game', 'Match the edition and any extras included in that box. Count tiles and player pieces. Skip big boxes.', 'Carcassonne base game'],
    ['Azul original board game', 'Check the pattern on the box. Match the player boards, tiles, factory displays and bag. Skip sequels.', 'original Azul'],
  ]],
  [1956, 'LEGO set', 'Compare a boxed set by number. For loose blocks, compare similar brands and weights. A full set is a different purchase.', [
    ['LEGO set', 'Look up the set number. Check figures, missing parts, instructions and packaging. Skip loose lots and boxes sold empty.', 'Lego sets'],
    ...[
      [10696, 'Medium Creative Brick Box', 'storage box and wheels'],
      [10698, 'Large Creative Brick Box', 'storage box and baseplates'],
      [31125, 'Fantasy Forest Creatures', 'small animal parts'],
      [31129, 'Majestic Tiger', 'striped pieces and joints'],
      [31140, 'Magical Unicorn', 'horn and display stand'],
      [31147, 'Retro Camera', 'lens and film pieces'],
      [60312, 'Police Car', 'driver and wheels'],
      [60337, 'Express Passenger Train', 'working motor, tracks, figures and controller'],
    ].map(([number, name, parts]) => ['LEGO ' + number,
      'Check the ' + parts + '. Match missing pieces, instructions and packaging. Skip empty boxes and parts sold alone.',
      'LEGO set ' + number, 'LEGO ' + number + ' ' + name, 'LEGO ' + name + ' ' + number]),
  ]],
  [436, 'Club or driver model', 'Match one club by type, model, handedness, shaft and grip wear. Skip sets and individual parts.', [
    ['golf iron', 'Match the number on the sole and the shaft flex. Compare one iron with another, even when a set costs less per club.', 'golf clubs iron', 'single golf iron'],
    ['golf fairway wood', 'Match the wood number, loft, handedness and shaft. Skip drivers and heads without a shaft.', 'fairway wood'],
    ['golf driver', 'Match the exact model, loft, handedness and shaft flex. Check face wear. Skip head-only sales.', 'golf clubs driver', 'driver golf club'],
    ...['PING G400', 'PING G410 Plus', 'PING G425 Max', 'PING G430 Max', 'TaylorMade M4',
      'TaylorMade SIM Max', 'TaylorMade SIM2 Max', 'TaylorMade Stealth', 'Callaway Rogue ST Max',
      'Callaway Epic Max'].map((model) => [model + ' driver',
        'Check every letter on the head. Match loft, handedness, shaft flex and face wear. Skip other versions and heads sold alone.',
        model + ' golf driver', model.split(' ').slice(1).join(' ') + ' driver']),
  ]],
  ['DVX-00243', 'Bag style', 'Check dividers, straps, zippers and the base. Compare bags sold without clubs.', [
    ['golf cart bag', 'Check the cart strap channel, pockets and rain cover. Skip carts and travel cases.', 'golf bag cart'],
    ['golf stand bag', 'Check both legs, shoulder straps and dividers. Skip bags with clubs included.', 'golf bag stand'],
    ['golf staff bag', 'Match size, branding and pocket wear. Skip signed or collectible bags.', 'golf bag staff'],
  ]],
  ['DVX-00241', 'Set type', 'Count the clubs and check the brand, handedness and bag. Match adult or junior sets separately.', [
    ['starter golf club set', 'Compare the same mix of clubs. Check for missing clubs and whether the bag is included.', 'golf clubs complete starter set', 'golf starter set'],
  ]],
  [437, 'Putter style', 'Compare the head shape, face insert, length and handedness. Check grip wear and whether a cover is included.', [
    ['blade golf putter', 'Match blade shape, neck, length and handedness. Check the face and grip.', 'blade putter'],
    ['mallet golf putter', 'Match head design, insert, weight and length. Check wear on the face and grip.', 'mallet putter'],
  ]],
  [438, 'Wedge type', 'Match loft and bounce, then check grooves and sole wear. Look for a single club.', [
    ['golf pitching wedge', 'Match the loft and model from the iron set. Check groove wear. Skip complete sets.', 'pitching wedge', 'golf clubs wedge pitching'],
    ['golf sand wedge', 'Compare loft, bounce and sole shape. Check face and groove wear.', 'sand wedge', 'golf clubs wedge sand'],
  ]],
  [421, 'Racket size', 'Match frame length, head size and grip size. Check the strings and frame for damage.', [
    ['adult tennis racket', 'Check grip size, head size, weight and frame wear. Compare strung rackets separately.', 'adult tennis racquet', 'tennis racket adult'],
    ['junior tennis racket', 'Match frame length in inches and check the grip and strings. Skip adult frames.', 'youth tennis racquet', 'youth tennis racket', 'tennis racket youth'],
  ]],
  [424, '', 'Match the head shape, weight and balance. Check for frame cracks, worn grips and broken strings.', [
    ['squash racket', 'Compare weight, balance and head shape. Check for frame cracks and broken strings.', 'squash racquet'],
  ]],
  [427, 'Bat size', 'Check length, weight, material and league markings. Compare similar wear on the grip and barrel.', [
    ['adult baseball bat', 'Match length, weight and certification mark. Check for dents and cracks. Skip signed bats.', 'baseball bat adult'],
    ['youth baseball bat', 'Match the league mark, length and weight. Skip tee ball bats unless yours was one.', 'baseball bat youth', 'kids baseball bat'],
  ]],
  ['DVX-00233', 'Hoop type', 'Check backboard size, rim, pole and height adjustment. Compare local pickup prices and check removal costs.', [
    ['portable basketball hoop', 'Check the base for leaks. Match the backboard size, pole and wheels. Skip rim-only sales.', 'basketball hoop unit portable'],
    ['in-ground basketball hoop', 'Match the backboard, pole and mounting hardware. Check who paid for removal or installation.', 'basketball hoop unit in ground'],
  ]],
  [403, 'Ball size', 'Match size and brand. Check scuffs, seams and whether the ball holds air. Skip multi-packs.', [
    ...[3, 4, 5].map((size) => ['size ' + size + ' soccer ball', 'Match size and training or match grade. Check seams and air retention. Skip signed balls and packs.', 'soccer ball size ' + size]),
  ]],
  [402, 'Ball size', 'Match size and cover material. Check grip, laces and air retention. Skip signed balls.', [
    ['official size American football', 'Match the size stamped on the ball and compare leather with leather or synthetic with synthetic.', 'adult football', 'football adult'],
    ['youth American football', 'Check the size marking and material. Junior and youth sizes can differ. Skip signed balls.', 'youth football', 'football youth'],
  ]],
];
