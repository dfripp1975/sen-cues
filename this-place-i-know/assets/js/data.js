/*
 * This Place I Know: sample content database (DEMO DATA)
 * ---------------------------------------------------------------
 * Everything here is sample content for the frontend demo.
 * Rules this file follows on purpose (keep them when you edit):
 *   - No invented walking distances: distanceKm stays null until a route is surveyed.
 *   - No invented opening hours, historical claims, reviews or awards.
 *   - Stop "story" text is placeholder narration that sets a mood only. Every real
 *     script must be researched and fact-checked before publishing.
 *   - status: "published" | "coming-soon". Coming-soon items cannot be bought.
 * When a backend exists, this file is replaced by API calls returning the same shape.
 */
(function () {
  const DESTINATIONS = [
    { id: 'london', name: 'London', region: 'England', status: 'published', scene: 'london',
      intro: 'Our launch city. Three self-guided experiences filmed street by street, ready to play in your browser.',
      teaser: 'Where it all begins' },
    { id: 'greenwich', name: 'Greenwich', region: 'London', status: 'published', scene: 'greenwich',
      intro: 'A riverside corner of London with its own pace. Walk it with video and audio at your side.',
      teaser: 'Riverside heritage' },
    { id: 'canterbury', name: 'Canterbury', region: 'Kent', status: 'coming-soon', scene: 'canterbury',
      intro: 'A cathedral city we are scouting now. Canterbury Through Time is in development.',
      teaser: 'In development' },
    { id: 'oxford', name: 'Oxford', region: 'Oxfordshire', status: 'coming-soon', scene: 'oxford',
      intro: 'Lanes, quads and quiet corners. Oxford’s Hidden Stories is in development.',
      teaser: 'In development' },
    { id: 'bath', name: 'Bath', region: 'Somerset', status: 'coming-soon', scene: 'bath',
      intro: 'Honey-coloured stone and grand crescents. Routes are being planned.', teaser: 'Planned' },
    { id: 'york', name: 'York', region: 'North Yorkshire', status: 'coming-soon', scene: 'york',
      intro: 'Walls, gates and winding streets. Routes are being planned.', teaser: 'Planned' },
    { id: 'edinburgh', name: 'Edinburgh', region: 'Scotland', status: 'coming-soon', scene: 'edinburgh',
      intro: 'Old Town closes and New Town terraces. Routes are being planned.', teaser: 'Planned' },
    { id: 'liverpool', name: 'Liverpool', region: 'Merseyside', status: 'coming-soon', scene: 'liverpool',
      intro: 'A waterfront city with stories in every street. Routes are being planned.', teaser: 'Planned' },
    { id: 'cambridge', name: 'Cambridge', region: 'Cambridgeshire', status: 'coming-soon', scene: 'cambridge',
      intro: 'Riverside colleges and market lanes. Routes are being planned.', teaser: 'Planned' },
    { id: 'brighton', name: 'Brighton', region: 'East Sussex', status: 'coming-soon', scene: 'brighton',
      intro: 'Seafront, lanes and bright facades. Routes are being planned.', teaser: 'Planned' }
  ];

  const THEMES = ['Culture & Creativity', 'Heritage', 'Royal History', 'Hidden Stories'];

  // Placeholder narration helper text shown in every draft stop.
  const DRAFT = 'Draft narration for the demo. The final script will be researched and fact-checked before release.';

  const TOURS = [
    {
      id: 'secrets-of-soho',
      title: 'The Secrets of Soho',
      destination: 'london',
      area: 'Soho, London',
      theme: 'Culture & Creativity',
      status: 'published',
      featured: true,
      price: 12.99,
      durationMin: 90,
      distanceKm: null, // not yet verified
      stopsCount: 8,
      scene: 'soho',
      strap: 'Narrow streets, creative corners and the stories tucked between them.',
      overview: 'Soho packs a lot into a small grid of streets. This self-guided walk takes you through it at your own pace, with a short film and a narrated audio story at every stop. Pause for coffee, skip ahead, or go back. The tour waits for you.',
      discover: [
        'How the character of Soho changes from one street to the next',
        'Corners most people walk straight past',
        'Short films shot on location, so you know what to look for',
        'Optional discovery challenges at each stop'
      ],
      start: { name: 'Soho Square', note: 'Exact meeting point and map pin will be confirmed in the final route.', mapQuery: 'Soho Square, London' },
      accessibility: 'Route survey pending. We will publish step-free status, surfaces, crossings and rest points for every stop once the route is walked and checked. Until then, please treat accessibility details as unconfirmed.',
      stops: [
        { n: 1, name: 'Soho Square', look: 'Find a bench and get your bearings.', story: 'Welcome to Soho. Before we set off, take a moment here. Look around at the buildings that frame the square and listen to the city settle around you. ' + DRAFT, directions: 'Directions to the next stop will be written from the surveyed route.', challenge: 'Spot something in the square that looks older than everything around it.' },
        { n: 2, name: 'Greek Street', look: 'Walk slowly and look up above the shop fronts.', story: 'Street level changes all the time, but the floors above often keep their secrets. Let your eyes travel upwards as you walk. ' + DRAFT, directions: 'Directions to the next stop will be written from the surveyed route.', challenge: 'Count how many different window shapes you can see on one building.' },
        { n: 3, name: 'Frith Street', look: 'Pause somewhere you will not block the pavement.', story: 'Every street in Soho has its own rhythm. Notice the doorways, the signs and the way people move here. ' + DRAFT, directions: 'Directions to the next stop will be written from the surveyed route.', challenge: 'Find a doorway painted in a colour you would never choose for your own home.' },
        { n: 4, name: 'Old Compton Street', look: 'Stand to one side and take in the street.', story: 'This is one of the busiest streets on the route. Take it in, then find a quiet spot before you play the next film. ' + DRAFT, directions: 'Directions to the next stop will be written from the surveyed route.', challenge: 'Listen for three different languages before you move on.' },
        { n: 5, name: 'Dean Street', look: 'Look for details at eye level and above.', story: 'Small details tell big stories. A plaque, a carved stone, a bricked-up window. Keep your eyes open. ' + DRAFT, directions: 'Directions to the next stop will be written from the surveyed route.', challenge: 'Find a plaque and read it aloud to your group.' },
        { n: 6, name: 'Berwick Street', look: 'Find a calm spot near the corner.', story: 'Some streets are made by the people who trade on them. Watch how this one works. ' + DRAFT, directions: 'Directions to the next stop will be written from the surveyed route.', challenge: 'Spot the most colourful stall or shop front on the street.' },
        { n: 7, name: 'Carnaby Street', look: 'Step back from the crowd to watch the street.', story: 'Bright, busy and photographed every day. Try to see it as if it were the first time. ' + DRAFT, directions: 'Directions to the next stop will be written from the surveyed route.', challenge: 'Take one photo that no one else here is taking.' },
        { n: 8, name: 'Golden Square', look: 'Find a seat. You have arrived.', story: 'This is the end of our walk. Rest a moment here and think about the streets you have just crossed. Thank you for exploring with us. ' + DRAFT, directions: 'You have reached the final stop. Your tour stays in your library to replay any time.', challenge: 'Choose your favourite stop from today and tell someone why.' }
      ]
    },
    {
      id: 'hidden-greenwich',
      title: 'Hidden Greenwich',
      destination: 'greenwich',
      area: 'Greenwich, London',
      theme: 'Heritage',
      status: 'published',
      featured: true,
      price: 12.99,
      durationMin: null, // to be confirmed
      distanceKm: null,
      stopsCount: null,
      scene: 'greenwich',
      strap: 'River views, open green space and heritage at a gentle pace.',
      overview: 'A riverside walk through Greenwich with a film and a narrated story at each stop. The final route is being surveyed, so duration, distance and stop count will be confirmed before release.',
      discover: ['The river from viewpoints chosen for the walk', 'Heritage streets and open green space', 'Video and audio you can switch between at any stop', 'Optional discovery challenges'],
      start: { name: 'Greenwich town centre', note: 'Starting point to be confirmed in the final route.', mapQuery: 'Greenwich, London' },
      accessibility: 'Route survey pending. Some parts of Greenwich are hilly. Exact gradients, surfaces and step-free options will be published once the route is checked.',
      stops: [
        { n: 1, name: 'Riverside start (draft)', look: 'Face the river and take in the view.', story: 'Welcome to Greenwich. Let the river set the pace for this walk. ' + DRAFT, directions: 'Directions to follow from the surveyed route.', challenge: 'Watch the water and count the boats that pass in one minute.' },
        { n: 2, name: 'Market streets (draft)', look: 'Look along the street and up at the rooflines.', story: 'Away from the river, the streets close in. Notice how the mood changes. ' + DRAFT, directions: 'Directions to follow from the surveyed route.', challenge: 'Find the oldest-looking shop sign you can.' },
        { n: 3, name: 'The park (draft)', look: 'Find a bench with a view.', story: 'Open space, big skies and a moment to breathe. ' + DRAFT, directions: 'Directions to follow from the surveyed route.', challenge: 'Spot three different kinds of tree.' }
      ]
    },
    {
      id: 'westminster-uncovered',
      title: 'Westminster Uncovered',
      destination: 'london',
      area: 'Westminster, London',
      theme: 'Royal History',
      status: 'published',
      featured: true,
      price: 12.99,
      durationMin: null,
      distanceKm: null,
      stopsCount: null,
      scene: 'westminster',
      strap: 'Royal history and grand streets, told at your own pace.',
      overview: 'A self-guided walk through Westminster, built around royal history. Each stop has a short film and a narrated story. The route is being finalised, so timings and stop details are still to be confirmed.',
      discover: ['Royal history told stop by stop', 'Grand streets and quieter side routes', 'Films that show you exactly where to look', 'Optional discovery challenges'],
      start: { name: 'Westminster', note: 'Starting point to be confirmed in the final route.', mapQuery: 'Westminster, London' },
      accessibility: 'Route survey pending. Westminster can be very busy. Crossings, step-free routes and rest points will be published once the route is checked.',
      stops: [
        { n: 1, name: 'Opening viewpoint (draft)', look: 'Find a safe spot away from the crowds.', story: 'Welcome to Westminster. Take a breath before we begin. ' + DRAFT, directions: 'Directions to follow from the surveyed route.', challenge: 'Find a crown somewhere in the stonework or ironwork around you.' },
        { n: 2, name: 'Ceremonial street (draft)', look: 'Look along the length of the street.', story: 'Some streets are built to impress. Notice how this one makes you feel. ' + DRAFT, directions: 'Directions to follow from the surveyed route.', challenge: 'Count the flags you can see from where you stand.' },
        { n: 3, name: 'Quiet corner (draft)', look: 'Step away from the main road.', story: 'Just a few steps from the busiest streets, things go quiet. ' + DRAFT, directions: 'Directions to follow from the surveyed route.', challenge: 'Listen. What is the quietest sound you can hear?' }
      ]
    },
    {
      id: 'canterbury-through-time',
      title: 'Canterbury Through Time',
      destination: 'canterbury',
      area: 'Canterbury, Kent',
      theme: 'Heritage',
      status: 'coming-soon',
      featured: false,
      price: null,
      durationMin: null,
      distanceKm: null,
      stopsCount: null,
      scene: 'canterbury',
      strap: 'A cathedral city, walked through the centuries.',
      overview: 'This experience is in development. Register your interest and we will let you know when it is ready.',
      discover: ['In development'],
      start: { name: 'To be confirmed', note: '', mapQuery: 'Canterbury' },
      accessibility: 'To be published with the route.',
      stops: []
    },
    {
      id: 'oxfords-hidden-stories',
      title: 'Oxford’s Hidden Stories',
      destination: 'oxford',
      area: 'Oxford, Oxfordshire',
      theme: 'Hidden Stories',
      status: 'coming-soon',
      featured: false,
      price: null,
      durationMin: null,
      distanceKm: null,
      stopsCount: null,
      scene: 'oxford',
      strap: 'Lanes and quads, and the stories behind the walls.',
      overview: 'This experience is in development. Register your interest and we will let you know when it is ready.',
      discover: ['In development'],
      start: { name: 'To be confirmed', note: '', mapQuery: 'Oxford' },
      accessibility: 'To be published with the route.',
      stops: []
    }
  ];

  const INCLUDED = [
    'A short film for every stop',
    'A narrated audio story for every stop',
    'Read-along transcript',
    'Route map and stop list',
    'Optional discovery challenges',
    'Access in your mobile browser, no app to install'
  ];

  const TOUR_FAQ = [
    { q: 'Do I need to download an app?', a: 'No. Your tour opens in the web browser on your phone. Save the link and come back to it whenever you like.' },
    { q: 'Do I have to start at a set time?', a: 'No. Self-guided means you choose when to start, how long to pause and when to finish.' },
    { q: 'Can I use it without headphones?', a: 'Yes. Every stop has a read-along transcript, and video can play with captions. Headphones make the audio stories easier to hear on busy streets.' },
    { q: 'Will it use a lot of mobile data?', a: 'Video uses more data than audio. If you are watching your data, choose Listen mode or Read mode at each stop.' },
    { q: 'Is the route step-free?', a: 'We publish accessibility details for each route once it has been surveyed. Where the details say "pending", they have not been confirmed yet.' },
    { q: 'Can a group share one tour?', a: 'Group and family options are being worked on. For now, one purchase covers one device.' }
  ];

  const SITE_FAQ = [
    { q: 'What is a self-guided experience?', a: 'A walking route you follow on your own, with a short film, an audio story and a map at each stop. No group, no guide to keep up with, no fixed start time.' },
    { q: 'How do I get my tour after buying?', a: 'Your tour appears in My Tours, and you open it in your phone’s browser. Payments and accounts are not live yet in this preview.' },
    { q: 'What do I need on the day?', a: 'A phone with a charged battery, a data connection, and ideally headphones. Comfortable shoes help too.' },
    { q: 'Where are you launching?', a: 'London first, then more of the UK, then further afield. Destinations we have not released yet are marked Coming Soon.' },
    { q: 'Is it safe to watch while walking?', a: 'Please only watch videos while you are standing still somewhere safe. Use audio mode when you are on the move and always look out for traffic.' }
  ];

  window.TPIK = { DESTINATIONS, TOURS, THEMES, INCLUDED, TOUR_FAQ, SITE_FAQ };
})();
