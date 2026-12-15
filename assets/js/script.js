const year = document.getElementById("year");
const questionForm = document.getElementById("qform");
const questionInput = document.getElementById("qinput");
const answer = document.getElementById("answer");

if (year) {
  year.textContent = new Date().getFullYear();
}

// Each topic has:
//   words   - single words (a plural with an added "s" also matches), worth 1 point
//   phrases - word sequences found anywhere in the question, worth 3 points
// When two topics tie, the one listed first wins.
const topics = [
  {
    title: "Why do planets stay in orbit?",
    href: "articles/why_planets_stay_in_orbit.html",
    words: ["orbit", "orbiting", "orbited", "revolve", "revolving", "kepler", "ellipse", "elliptical", "planet"],
    phrases: ["go around", "goes around", "going around", "circle the sun"],
  },
  {
    title: "How big is the observable universe?",
    href: "articles/observable_universe.html",
    words: ["universe", "cosmos", "galaxy", "galaxies", "observable", "expanding", "expansion", "cosmic", "infinite", "size"],
    phrases: ["big bang", "how big", "how large", "light year", "light years", "edge of"],
  },
  {
    title: "What is a black hole?",
    href: "articles/black_holes.html",
    words: ["horizon", "singularity", "accretion", "quasar"],
    phrases: ["black hole", "event horizon"],
  },
  {
    title: "Does time pass differently in space?",
    href: "articles/time_in_space.html",
    words: ["time", "clock", "relativity", "einstein", "age", "aging", "ageing", "slower", "gps", "dilation", "astronaut"],
    phrases: ["time dilation", "twin paradox", "slow down time", "time slow", "time slows", "time pass", "time passes", "time run", "time runs"],
  },
  {
    title: "Is light a wave or a particle?",
    href: "articles/light_wave_or_particle.html",
    words: ["light", "photon", "wave", "particle", "quantum", "slit", "wavelength", "laser"],
    phrases: ["double slit", "wave or particle", "speed of light"],
  },
  {
    title: "Why do things fall?",
    href: "articles/why_things_fall.html",
    words: ["gravity", "gravitational", "fall", "falling", "fell", "fallen", "drop", "dropped", "weight", "weigh", "apple", "newton", "mass"],
    phrases: ["pulls down"],
  },
  {
    title: "What if Earth suddenly stopped spinning?",
    href: "articles/earth_stop_spinning.html",
    words: ["earth", "spin", "spinning", "spun", "rotate", "rotating", "rotation", "stop", "stopped", "stopping", "inertia", "coriolis"],
    phrases: ["stopped spinning", "stop spinning", "stops spinning", "stopped rotating", "stop rotating", "stops rotating"],
  },
  {
    title: "What if the Moon vanished?",
    href: "articles/moon_vanished.html",
    words: ["moon", "lunar", "tide", "tidal", "wobble", "eclipse"],
    phrases: ["moon vanished", "moon disappeared", "moon vanish", "moon disappear", "without the moon", "no moon"],
  },
  {
    title: "What if you fell into Jupiter?",
    href: "articles/fall_into_jupiter.html",
    words: ["jupiter", "jovian", "giant", "juno", "galileo"],
    phrases: ["fall into jupiter", "fell into jupiter", "gas giant", "red spot"],
  },
  {
    title: "What if the Sun suddenly disappeared?",
    href: "articles/sun_disappeared.html",
    words: ["sun", "sunlight", "solar", "disappear", "disappeared", "disappearing", "vanish", "vanished", "vanishing", "darkness"],
    phrases: ["without the sun", "no sun", "sun went out", "sun goes out", "sun exploded", "sun explode", "sun turned off"],
  },
  {
    title: "What if you fell into a black hole?",
    href: "articles/fall_into_black_hole.html",
    words: ["fall", "falling", "fell", "fallen", "inside", "enter", "entering", "spaghettification", "spaghettify", "survive"],
    phrases: ["black hole", "event horizon"],
  },
  {
    title: "What if Earth's gravity doubled?",
    href: "articles/double_gravity.html",
    words: ["gravity", "double", "doubled", "doubling", "twice", "stronger", "heavier"],
    phrases: ["double gravity", "doubled gravity", "gravity doubled", "more gravity", "stronger gravity", "twice the gravity", "higher gravity", "2g", "2 g"],
  },
  {
    title: "What if Earth had rings like Saturn?",
    href: "articles/earth_rings.html",
    words: ["ring", "ringed", "saturn", "uranus", "neptune", "roche"],
    phrases: ["earth rings", "earth had rings", "ring around earth", "rings around earth", "ring around the earth", "rings around the earth", "rings like saturn"],
  },
  {
    title: "Why is the sky blue?",
    href: "articles/why_sky_blue.html",
    words: ["sky", "blue", "sunset", "sunrise", "rayleigh", "scatter", "scattering", "scattered", "twilight"],
    phrases: ["sky blue", "blue sky", "why is the sky", "why the sky", "sky red", "sky orange"],
  },
  {
    title: "What is absolute zero?",
    href: "articles/absolute_zero.html",
    words: ["absolute", "zero", "kelvin", "coldest", "cold", "temperature", "cryogenic", "superfluid", "picokelvin"],
    phrases: ["absolute zero", "how cold", "lowest temperature", "coldest place", "coldest temperature", "0 k"],
  },
  {
    title: "What is antimatter?",
    href: "articles/antimatter.html",
    words: ["antimatter", "antiparticle", "positron", "antiproton", "antihydrogen", "annihilation", "annihilate", "dirac"],
    phrases: ["anti matter", "matter and antimatter", "pet scan", "pet scans"],
  },
];

function tokenize(text) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function scoreTopic(topic, tokens, padded) {
  let score = 0;
  for (const word of topic.words) {
    if (tokens.includes(word) || tokens.includes(word + "s")) score += 1;
  }
  for (const phrase of topic.phrases) {
    if (padded.includes(" " + phrase + " ")) score += 3;
  }
  return score;
}

function findMatches(question) {
  const tokens = tokenize(question);
  const padded = " " + tokens.join(" ") + " ";
  const scored = topics
    .map((topic, order) => ({ topic, order, score: scoreTopic(topic, tokens, padded) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order);

  if (scored.length === 0) return [];

  const best = scored[0];
  const matches = [best.topic];
  const second = scored[1];
  if (second && second.score >= 2 && second.score >= best.score / 2) {
    matches.push(second.topic);
  }
  return matches;
}

function makeLink(href, text) {
  const link = document.createElement("a");
  link.href = href;
  link.textContent = text;
  return link;
}

questionForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const question = questionInput.value.trim();
  if (!question) return;

  const matches = findMatches(question);
  answer.replaceChildren();

  if (matches.length > 0) {
    answer.append(
      matches.length === 1
        ? "Great question! This article should help:"
        : "Great question! These articles should help:",
    );
    for (const topic of matches) {
      answer.append(makeLink(topic.href, topic.title));
    }
    return;
  }

  if (/\b(what if|imagine|suppose)\b/i.test(question)) {
    answer.append("We don't have an article on that exact question yet, but you might enjoy these.");
    answer.append(makeLink("#whatif", "Browse the what-if questions"));
  } else {
    answer.append("We don't have an article on that yet.");
    answer.append(makeLink("#discover", "Browse all topics"));
  }
});
