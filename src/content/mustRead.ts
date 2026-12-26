/** The words of the Must Read page. *Stars* mark the words that stand out. */
export type Moment = {
  /** The photograph behind it, in public/must-read (null keeps the dark) */
  photo: string | null;
  before?: string;
  line: string;
  after?: string;
  /** A quieter thought, which arrives last */
  more?: string;
  /** Short lines that arrive one by one */
  list?: string[];
  /** Who said it, which makes it a quote */
  from?: string;
  /** Where the words stand, to leave the picture free: beside the tree, or above the view */
  place?: "side" | "top";
  /** Something to do: keep the light warm by holding it, or breathe with the page */
  act?: "hold" | "breathe";
};

export const opening = "Everything else here is about what I do. This is about what I believe. Read it slowly.";

export const moments: Moment[] = [
  {
    photo: "dusk", before: "I always try to", line: "*give life* to systems,", after: "and bring them closer to people, rather than build one more typical system.",
    more: "Behind every screen there is a person. Someone tired. Someone hopeful. Someone who only wants to be understood.",
  },
  {
    photo: "mist", before: "You may have gone through this website and seen what I have done. My work, my hobbies and other things.", line: "But you can never *know me*", after: "until we meet, have a chat and spend time together.",
    more: "A page can show you what I made. It cannot sit beside you.",
  },
  {
    photo: "rays", before: "And it goes both ways.", line: "I do not *know you* yet.",
    more: "To this website you are a visitor. But you are a whole life. You carry people you love, things you have lost, and a story nobody has asked you about in a long time.",
  },
  {
    photo: null, before: "Never let", line: "*humanity* fade away", after: "due to tech.",
    more: "A machine can learn every word we have. It will never miss someone. It will never hold a hand in a hospital, or cry at a song.", act: "hold",
  },
  {
    photo: "tree", before: "I am an AI engineer, and I work in tech. Even so, I prefer", line: "being alone, *close to nature,*", after: "where no phones and devices exist.",
    more: "The trees never ask for your job title. The rain does not care how many messages you have not answered. Out there, you are allowed to just be.", place: "side",
  },
  { photo: "calm", before: "You have been scrolling for a while.", line: "Stay here. *Breathe.*", more: "Nothing needs you for the next ten seconds.", act: "breathe", place: "top" },
  { photo: "shadow", before: "Remember,", line: "you are *not defined* by what you do as your career.", from: "Said to me by my closest best friend", place: "top" },
  { photo: "stars", line: "Then I started *wondering* about it", place: "top" },
  {
    photo: "milky", before: "Take away the title, the salary and the phone.", line: "Who is *still there?*",
    more: "Not the engineer. Not the student. Not the manager. The one who was there before all of it. That is the person I would like to meet.",
  },
  {
    photo: "orange", line: "When did you *last*",
    list: ["laugh until it hurt?", "call someone only to hear their voice?", "watch a sunset without taking a photo of it?", "sit with a friend and forget the time?"],
    more: "If it took you a moment to remember, close this page and go. I mean it.",
  },
  {
    photo: "beyond", before: "And if you are still here,", line: "come *a little closer.*",
    more: "You do not need a project to write to me, or a reason. Tell me about your day, your mountain, your song. We are only here for a short while, and the best part was always each other.",
  },
];

/** Photographs from Wikimedia Commons. Their licence asks for these credits. */
export const photoCredits = [
  { title: "Adam's Peak in Sri Lanka", by: "Ruwan 14", href: "https://commons.wikimedia.org/wiki/File:Adam%27s_Peak_in_Sri_Lanka.jpg" },
  { title: "Sun rise in paradise", by: "Lahiru.rumesh", href: "https://commons.wikimedia.org/wiki/File:Sun_rise_in_paradise.jpg" },
  { title: "Dense fog beyond the sun rays", by: "Kalablink", href: "https://commons.wikimedia.org/wiki/File:Dense_fog_spreads_throughout_whole_atmosphere_near_to_top_of_mountains_beyond_the_sun_rays.jpg" },
  { title: "Mesmerizing Sunrise", by: "Hameedul Aqeel", href: "https://commons.wikimedia.org/wiki/File:Mesmerizing_Sunrise.jpg" },
  { title: "Scenery, Adam's Peak", by: "Lasitha Sandeepa Kurukula Arachchi", href: "https://commons.wikimedia.org/wiki/File:Scenery-adams-peak.jpg" },
  { title: "Shadow of the peak when sun rising", by: "Sameera Madusanka", href: "https://commons.wikimedia.org/wiki/File:Shadow_of_the_peak_when_sun_rising.jpg" },
  { title: "Stairways to the heaven", by: "Lahiru26", href: "https://commons.wikimedia.org/wiki/File:Stairways_to_the_heaven.jpg" },
  { title: "Night sky at Kaudulla National Park", by: "Binxla", href: "https://commons.wikimedia.org/wiki/File:Night_sky_at_Kaudulla_National_Park_DSC_1247.jpg" },
  { title: "Sunrise from a mountain top", by: "Sachin Kaveesha Fernando", href: "https://commons.wikimedia.org/wiki/File:Sunrise_from_a_mountain_top.jpg" },
  { title: "Beyond the Clouds", by: "Kalablink", href: "https://commons.wikimedia.org/wiki/File:Beyond_the_Clouds.jpg" },
];
