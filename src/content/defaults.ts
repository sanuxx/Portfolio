/** The text a new, empty database starts with. After that, edit everything at /admin. */
export const defaults = {
  profile: {
    name: "Sanuga Nimsath",
    title: "AI Engineer & Technology Innovator",
    position: "Lead AI and Research & Development Engineer at eArrow",
    headlineFirst: "Ideas into",
    headlineSecond: "intelligence.",
    intro: "I engineer intelligent systems, explore emerging technologies and turn ambitious ideas into practical products.",
    facets: [
      {
        title: "AI",
        text: "Agents and RAG"
      },
      {
        title: "Research",
        text: "Proof of concept"
      },
      {
        title: "Prototyping",
        text: "From idea to MVP"
      },
      {
        title: "Architecture",
        text: "Scalable systems"
      }
    ],
    bioFirst: "Curiosity is my",
    bioSecond: "starting point.",
    bio: "I'm an AI engineer who starts with questions. At eArrow, I lead AI and research and development: exploring new technology, prototyping quickly and turning what works into practical systems. I map how work happens, think critically about what slows it down and find better ways. What I enjoy most is product innovation and management: designing technology that solves business problems."
  },
  invite: {
    sparks: [
      { one: "rain", two: "waiting rooms", question: "What if waiting felt like shelter?" },
      { one: "bus stops", two: "libraries", question: "What could a city teach you while you wait?" },
      { one: "grandmothers", two: "AI", question: "Who keeps the recipes that nobody wrote down?" },
      { one: "queues", two: "music", question: "Can a rhythm make a queue feel shorter?" },
      { one: "trees", two: "software", question: "What would software be like if it grew slowly?" },
      { one: "exams", two: "games", question: "What if a mistake gave you another turn?" },
      { one: "paddy fields", two: "sensors", question: "What would a field say if it could ask for water?" },
      { one: "silence", two: "phones", question: "What would a phone do if it cared about your peace?" },
      { one: "maps", two: "feelings", question: "Where are the calm places in your town?" },
      { one: "new apps", two: "old hands", question: "Why must people learn machines, and not the other way round?" },
      { one: "letters", two: "chatbots", question: "Can a machine help you say what you are afraid to say?" },
      { one: "markets", two: "data", question: "What does a seller know that no spreadsheet does?" },
    ],
    gifts: [
      { you: "An idea", me: "a first prototype" },
      { you: "A problem", me: "a map of how it works" },
      { you: "Time", me: "a question worth your time" },
      { you: "Data", me: "AI that learns from it" },
      { you: "Design", me: "the system behind it" },
      { you: "Code", me: "the architecture" },
      { you: "Experience", me: "the right questions" },
      { you: "Just curiosity", me: "as much again" },
    ],
    steps: [
      { title: "Talk", text: "Tell me the question." },
      { title: "Try", text: "We test it small." },
      { title: "Make", text: "We build what works." },
      { title: "Share", text: "We show what we learned." },
    ],
  },
  story: {
    journey: [
      {
        when: "2005",
        title: "Born",
        text: "In Sri Lanka."
      },
      {
        when: "Up to Grade 2",
        title: "OKI International School, Kiribathgoda",
        text: "Where school began."
      },
      {
        when: "From Grade 2",
        title: "Lyceum International School, Gampaha",
        text: "The rest of my school years, finishing with A Levels in Maths, Physics and ICT."
      },
      {
        when: "Now, studying",
        title: "SLIIT",
        text: "BSc (Hons) in Information Technology, specialising in Artificial Intelligence."
      },
      {
        when: "Now, working",
        title: "eArrow",
        text: "Leading AI and research and development alongside my degree."
      }
    ],
    beyond: "Photography, nature and music are where I slow down. The rest of the time I am usually looking into a new technology, taking apart how something works, or wondering how an everyday process could be simpler."
  },
  life: {
    hobbies: [
      {
        name: "Photography",
        text: "I like the moment when everything blurry falls into place. Move across the picture to turn the focus ring.",
        scene: "lights"
      },
      {
        name: "Nature",
        text: "The best place to have no signal. Walk through the grass and it moves out of your way.",
        scene: "meadow"
      },
      {
        name: "Music",
        text: "There is usually something playing. Brush across the strings.",
        scene: "strings"
      }
    ],
    idle: [
      {
        text: "Follow a question far too deep"
      },
      {
        text: "Look into how something works"
      },
      {
        text: "Talk an idea through with my AI agents"
      },
      {
        text: "Think of a simpler way to do an everyday thing"
      },
      {
        text: "Try a new tool, just to see"
      },
      {
        text: "Write the good thoughts down"
      }
    ]
  },
  lessons: [
    {
      title: "The slowest step sets the speed",
      slug: "the-slowest-step",
      group: "work",
      summary: "Work gets through only as fast as its narrowest part. Find the one that matters.",
      visual: "bottleneck",
      takeaway: "Find where the work is waiting. That is the part to improve.",
      tryIt: "Make your morning tea and notice what you wait for. It is probably the kettle, so a faster way to stir will not help.",
      visible: true
    },
    {
      title: "The first problem is rarely the real one",
      slug: "the-real-problem",
      group: "work",
      summary: "What you see first is often only where the trouble comes out. Follow it down.",
      visual: "rootcause",
      takeaway: "Keep asking why until you reach something you can change.",
      tryIt: "Pick one small thing that annoys you every week. Ask why three times before you try to fix it, and ask about the situation, not about who to blame.",
      visible: true
    },
    {
      title: "Learning is many small corrections",
      slug: "small-corrections",
      group: "ai",
      summary: "A machine in training cannot see the whole valley. It only feels which way is down.",
      visual: "descent",
      takeaway: "Guess, measure the mistake, take a small step, repeat.",
      tryIt: "Throw a ball of paper into a bin from far away. After each miss, change your throw a little. You are doing what the model does.",
      visible: true
    },
    {
      title: "Search by meaning, not by words",
      slug: "search-by-meaning",
      group: "ai",
      summary: "An AI can place every text on a map of meaning. Ask something, and see where it lands.",
      visual: "retrieval",
      takeaway: "Find the right pages first, then answer from them.",
      tryIt: "Look for an old message by what it was about, without using its exact words. If the search fails, it was matching letters, not meaning.",
      visible: true
    },
    {
      title: "Likely is not the same as true",
      slug: "likely-is-not-true",
      group: "ai",
      summary: "An AI writes by choosing a word that is likely to come next. Can you guess which one?",
      visual: "nextword",
      takeaway: "A confident sentence is not evidence. Ask where it came from.",
      tryIt: "Ask an AI assistant about something you know very well, such as your village or your old school. Notice how sure it sounds, even where it is wrong.",
      visible: true
    },
    {
      title: "Halve it, and halve it again",
      slug: "halve-it",
      group: "computers",
      summary: "When things are in order, every check tells you which way to go.",
      visual: "halving",
      takeaway: "In an ordered list, one good question removes half of the answers.",
      tryIt: "Ask a friend to think of a number from 1 to 100. Always guess the middle of what is left. You will never need more than seven guesses.",
      visible: true
    },
    {
      title: "Every website name hides a number",
      slug: "names-and-numbers",
      group: "computers",
      summary: "Computers find each other by number, not by name. Follow one question to its answer.",
      visual: "address",
      takeaway: "DNS is the phone book of the internet: it turns names into numbers.",
      tryIt: "Think of a friend's phone number. You probably know only the name, because your contacts list remembers the number. DNS does that for websites.",
      visible: true
    },
    {
      title: "Trying again can make it worse",
      slug: "trying-again",
      group: "computers",
      summary: "A service stops for a moment, and everyone comes back at once. Choose how they wait.",
      visual: "retry",
      takeaway: "Wait a little longer each time, and not at the same moment as everyone else.",
      tryIt: "When a page will not load, don’t press refresh again and again. Wait a little, then a little longer. Thousands of other people may be pressing it too.",
      visible: true
    },
    {
      title: "What should you build first?",
      slug: "what-to-build-first",
      group: "work",
      summary: "It depends on what you don’t know yet. Read three short stories, and choose.",
      visual: "match",
      takeaway: "Build the smallest thing that can answer your question.",
      tryIt: "Take an idea you have been carrying around. Write down the one thing you are least sure about. Then look for the smallest way to find out this week.",
      visible: true
    },
    {
      title: "Which guess would you test first?",
      slug: "which-guess-first",
      group: "work",
      summary: "Every idea stands on guesses. Test them one by one, and find the wrong one early.",
      visual: "tower",
      takeaway: "Start with the guess that holds up the most, and that you are least sure about.",
      tryIt: "Write down five things that must be true for your idea to work. Put a star next to the one that would end it. Test that one this week.",
      visible: true
    },
    {
      title: "How busy is too busy?",
      slug: "how-busy",
      group: "computers",
      summary: "A tea shop and a web server have the same problem. Let people in, and watch the queue.",
      visual: "shop",
      takeaway: "Nearly full is already slow. Leave some room.",
      tryIt: "Look at your plan for tomorrow. If every hour is full, one late thing makes everything after it late. Leave one hour empty.",
      visible: true
    }
  ],
  areas: {
    items: [
      {
        name: "Artificial intelligence",
        text: "Agentic systems, retrieval-augmented generation, intelligent assistants, and AI built into everyday business processes."
      },
      {
        name: "Research and development",
        text: "Exploring emerging technology, working out what is ready, and proving ideas before committing to them."
      },
      {
        name: "Rapid prototyping",
        text: "Turning an idea into something people can try, early enough to change it."
      },
      {
        name: "System architecture",
        text: "Modular, multi-tenant applications and integrations, designed to grow."
      },
      {
        name: "Process mapping and design",
        text: "Identifying how work really happens, mapping each step, and designing a clearer way to do it."
      },
      {
        name: "Product innovation",
        text: "Turning a real need into a product idea, and managing it from first concept to everyday use."
      },
      {
        name: "Business automation",
        text: "Finding repeated work that technology can take on, and designing solutions that keep people in charge of decisions."
      }
    ]
  },
  technologies: {
    items: [
      {
        name: "Language model APIs",
        group: "AI"
      },
      {
        name: "AI agents",
        group: "AI"
      },
      {
        name: "MCP",
        group: "AI"
      },
      {
        name: "Local models",
        group: "AI"
      },
      {
        name: "Python",
        group: "Back end"
      },
      {
        name: "Node.js",
        group: "Back end"
      },
      {
        name: "TypeScript",
        group: "Front end"
      },
      {
        name: "React",
        group: "Front end"
      },
      {
        name: "PostgreSQL",
        group: "Data"
      },
      {
        name: "Docker",
        group: "Infrastructure"
      },
      {
        name: "Linux",
        group: "Infrastructure"
      }
    ]
  },
  principles: {
    items: [
      {
        name: "Question",
        text: "Find the real problem before choosing the technology."
      },
      {
        name: "Experiment",
        text: "Make the idea tangible, then test it and learn."
      },
      {
        name: "Engineer",
        text: "Turn what works into something useful and dependable."
      }
    ],
    closingLine: "Then ask a better question."
  },
  lab: [
    {
      topic: "Agentic AI",
      question: "How much can an agent do alone, and where should a person step in?",
      project: "agentic-ai-platform"
    },
    {
      topic: "Knowledge engineering",
      question: "How should knowledge be organised, so that a model can find it and use it faithfully?",
      project: "ai-support-intelligence"
    },
    {
      topic: "AI-native development",
      question: "How does building secure software change when AI reads and reviews the code with you?",
      project: "codebase-intelligence-security"
    }
  ],
  projects: [
    {
      name: "Agentic AI Platform",
      slug: "agentic-ai-platform",
      status: "Completed",
      problem: "How do you give an agent real work to do without giving up oversight?",
      summary: "Supervised AI agents that carry out multi-step tasks with connected tools, while a person keeps approval and control.",
      ideaFirst: "Capable,",
      ideaSecond: "but never unsupervised.",
      approach: "An agent is only useful if you can trust it with real tasks. So the approval step comes first in the design, not last: the system proposes, a person decides, and only then does anything happen.",
      steps: [
        {
          title: "A request comes in",
          text: "The work arrives as a task with more than one step."
        },
        {
          title: "The agent makes a plan",
          text: "It breaks the task into steps and chooses which connected tools it needs."
        },
        {
          title: "A person decides",
          text: "The plan waits for approval. That pause is the point."
        },
        {
          title: "The work gets done",
          text: "Approved steps run, and a person stays in control throughout."
        }
      ],
      role: "I led the project, designed the architecture, built it hands-on, and did the research and prototyping.",
      technologies: [],
      links: [],
      visible: true,
      scene: "agents"
    },
    {
      name: "AI Support Intelligence",
      slug: "ai-support-intelligence",
      status: "Completed",
      problem: "How do you get the right answer out of knowledge spread across many documents?",
      summary: "A support assistant that draws its answers from project documentation and engineering knowledge.",
      ideaFirst: "Answers with",
      ideaSecond: "something behind them.",
      approach: "A language model on its own can sound right and still be wrong. Retrieval-augmented generation changes the starting point: find the relevant knowledge first, then answer from it.",
      steps: [
        {
          title: "A question arrives",
          text: "Someone needs help and asks in their own words."
        },
        {
          title: "The knowledge is searched",
          text: "Relevant passages are found in the project documentation and engineering knowledge."
        },
        {
          title: "The answer stays grounded",
          text: "The reply is drawn from what was found, not from guesswork."
        }
      ],
      role: "I led the project, designed the architecture, built it hands-on, and did the research and prototyping.",
      technologies: [],
      links: [],
      visible: true,
      scene: "support"
    },
    {
      name: "Codebase Intelligence & Security",
      slug: "codebase-intelligence-security",
      status: "Completed",
      problem: "How do you understand a large codebase well enough to trust it?",
      summary: "Intelligent code analysis that helps developers understand a codebase and assess its security.",
      ideaFirst: "Understand it first.",
      ideaSecond: "Then trust it.",
      approach: "Reading code and judging its security are usually treated as separate jobs. Here they support each other, because it is hard to assess what you do not yet understand.",
      steps: [
        {
          title: "Read the code",
          text: "Start with what is actually there, not with what the documentation says."
        },
        {
          title: "See how it connects",
          text: "Understand how the parts relate, so that each one can be judged in context."
        },
        {
          title: "Assess the security",
          text: "Look for weak points, and help developers understand them."
        }
      ],
      role: "I led the project, designed the architecture, built it hands-on, and did the research and prototyping.",
      technologies: [],
      links: [],
      visible: true,
      scene: "code"
    },
    {
      name: "Configurable Learning Management System",
      slug: "configurable-lms",
      status: "Ongoing",
      problem: "How can one platform suit institutions that teach in different ways?",
      summary: "A multi-tenant learning platform designed to adapt to different subjects and institutions.",
      ideaFirst: "One platform,",
      ideaSecond: "many ways to teach.",
      approach: "Institutions differ in what they teach and how they work. Instead of building a new system for each one, the platform is made of parts that can be configured, while each institution keeps its own space.",
      steps: [
        {
          title: "Share one foundation",
          text: "Many institutions can use the same platform, each in its own space."
        },
        {
          title: "Choose the pieces",
          text: "Features are modules, so each institution can use the ones it needs."
        },
        {
          title: "Fit the subject",
          text: "The arrangement changes to suit the subject and the way it is taught."
        }
      ],
      role: "I led the project, designed the architecture, built it hands-on, and did the research and prototyping.",
      technologies: [],
      links: [],
      visible: true,
      scene: "modules"
    },
    {
      name: "Interactive Automotive 3D Platform",
      slug: "automotive-3d",
      status: "Ongoing",
      problem: "How do you teach a machine's inner workings without the machine in the room?",
      summary: "Mechanical systems you can explore in a browser, made for learning how the parts work together.",
      ideaFirst: "Take it apart",
      ideaSecond: "without a spanner.",
      approach: "Mechanical parts are easier to understand when you can turn them, separate them and see what sits behind what. Putting that in a browser means learners need no special software.",
      steps: [
        {
          title: "See the whole part",
          text: "Begin with something familiar, and look at it from any side."
        },
        {
          title: "Take it apart",
          text: "Separate the pieces along their axis to reveal what is normally hidden."
        },
        {
          title: "See how it fits together",
          text: "Follow how the parts line up, and why each one is there."
        }
      ],
      role: "I led the project, designed the architecture, built it hands-on, and did the research and prototyping.",
      technologies: [],
      links: [],
      visible: true,
      scene: "wheel"
    },
    {
      name: "AI Business Transformation",
      slug: "ai-business-transformation",
      status: "Ongoing",
      problem: "Where does AI make everyday work better, and where does it not?",
      summary: "Exploring where AI can improve business processes, productivity and decision-making.",
      ideaFirst: "AI where it helps.",
      ideaSecond: "Nowhere else.",
      approach: "The useful question is not how to add AI, but where work is harder than it should be. This is an exploration of how to find those places and what AI can honestly improve there.",
      steps: [
        {
          title: "Find the tangle",
          text: "Look for work that is slow, repeated or hard to decide."
        },
        {
          title: "Choose where AI helps",
          text: "Not every process needs it. Pick the points where it makes a real difference."
        },
        {
          title: "Clear the path",
          text: "Simplify the process, so people can work and decide with less effort."
        }
      ],
      role: "This is my own exploration, separate from my work at eArrow.",
      technologies: [],
      links: [],
      visible: true,
      scene: "order"
    },
    {
      name: "CRM Systems",
      slug: "crm-systems",
      status: "Completed",
      problem: "How do you keep every customer conversation from getting lost?",
      summary: "Customer relationship systems that keep contacts, leads and follow-ups together, so a team can see where each relationship stands.",
      ideaFirst: "Every customer,",
      ideaSecond: "one clear story.",
      approach: "Customer details tend to scatter across inboxes, spreadsheets and memory. A CRM is useful when it brings them into one place and makes the next step obvious, without asking people to do more typing than the work deserves.",
      steps: [
        {
          title: "Bring it together",
          text: "Contacts, leads and conversations are kept in one shared place."
        },
        {
          title: "Keep the history",
          text: "Each record shows what has happened, so anyone can pick it up."
        },
        {
          title: "Know what comes next",
          text: "Follow-ups are visible, so fewer opportunities slip away."
        }
      ],
      role: null,
      technologies: [],
      links: [],
      visible: true,
      scene: "contacts"
    },
    {
      name: "Task and Workflow Management System",
      slug: "task-and-workflow-management",
      status: "Completed",
      problem: "How does work move through a team without getting stuck?",
      summary: "One system to plan and assign tasks, and to guide them through steps and approvals from the first request to the finished result.",
      ideaFirst: "Less chasing,",
      ideaSecond: "more doing.",
      approach: "Teams lose time asking about work as well as doing it. When each task has an owner and a visible state, and the path it follows is agreed, most of those questions answer themselves.",
      steps: [
        {
          title: "Map the path",
          text: "Start with how the work happens today, and agree who decides at each step."
        },
        {
          title: "Give each task an owner",
          text: "Every task gets a person, a priority and a date."
        },
        {
          title: "Let it flow",
          text: "Work moves on to the next person, and everyone can see where it is."
        }
      ],
      role: "I developed this system, and I manage it.",
      technologies: [],
      links: [],
      visible: true,
      scene: "tasks"
    }
  ]
} as const;
