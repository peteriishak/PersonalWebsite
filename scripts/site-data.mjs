// Content that shows up in more than one place. `npm run build` writes it into the pages.

export const NAV = [
  ["Work", "/work/"], ["Electronics", "/ee/"], ["Tools", "/tools/"], ["Playbook", "/playbook/"], ["Blog", "/blog/"], ["Picks", "/picks/"], ["About", "/#about"],
];

// The PDF sold on Whop. When the price changes, change it in Whop too: that is what people pay.
const MAIL = `<a href="mailto:peterishak.dev@gmail.com">peterishak.dev@gmail.com</a>`;

// Prices are in server/price.mjs. The pictures come from the book itself: python3 source/web.py in its own folder.
export const PLAYBOOK = {
  name: "Lab From Scratch", oldName: "The Electronics Homelab Playbook", pages: 74, refundDays: 30,

  // The pictures below are made by source/web.py in the book's own folder, from the same 3D models as the book.
  levels: [
    { img: "level-1", name: "The starter lab", text: "A desk, a laptop, an Arduino, a breadboard and a multimeter. It's enough for every project in the book.", alt: "Level 1: a desk with a laptop, an Arduino, a breadboard and a multimeter" },
    { img: "level-2", name: "The working lab", text: "Add a bench supply, a soldering station, a Raspberry Pi and drawers. Now you can make things that last.", alt: "Level 2: the same desk with a bench power supply, a soldering station and storage drawers" },
    { img: "level-3", name: "The full bench", text: "Add an oscilloscope, a function generator and a logic analyzer. Now you can see what a circuit is really doing.", alt: "Level 3: a full bench with an oscilloscope, a function generator and a power supply" },
  ],

  projects: [
    { img: "night-light", level: "Easy, one evening", name: "Night light", text: "When the room gets dark, the light fades up by itself. You learn how a sensor becomes a number.", facts: ["4 parts", "7 wires"], alt: "An Arduino Uno wired to a breadboard with a glowing yellow LED, a light sensor and two resistors" },
    { img: "room-monitor", level: "Medium, one weekend", name: "Room monitor", text: "The temperature on a small screen, a graph of the last hour, and an alarm when it gets too warm.", facts: ["Screen, sensor, button, buzzer"], alt: "An Arduino Uno and a breadboard with a small screen that shows 21.4 degrees, a red LED, a button and a buzzer" },
    { img: "nibble", level: "Hard, several weekends", name: "Nibble, a 4 bit computer", text: "Build the inside of a processor from nine chips: a clock, a counter, an adder, a memory and a part that decides. Lights show every number as it moves. It's a small cousin of the famous 8 bit breadboard computers, with a test after each of its seven stages.", facts: ["9 chips", "18 lights", "129 wires", "7 stages"], alt: "Three breadboards joined together, with nine chips, rows of colored wires, blue, green and red lights and a digit display, connected to an Arduino Uno" },
  ],

  // Tools and parts for the picture wall. Every file is in assets/lab/ and has the same size and background.
  shelf: [
    ["breadboard", "Breadboard"], ["multimeter", "Multimeter"], ["uno", "Arduino Uno"], ["solder", "Soldering station"],
    ["supply", "Bench power supply"], ["pi", "Raspberry Pi 5"], ["scope", "Oscilloscope"], ["analyzer", "Logic analyzer"],
    ["resistors", "Resistors"], ["capacitors", "Capacitors"], ["leds", "LEDs"], ["transistors", "Transistors"],
    ["sensors", "Sensors"], ["displays", "Displays"], ["555", "Timer chip"], ["4511", "Digit driver chip"],
  ],

  // Photos of the finished projects. The section stays off the page until there is one here. Save each photo
  // as a WebP, 1200 pixels wide, in assets/playbook/photos/ and add a line like this:
  //   { img: "night-light.webp", size: [1200, 900], alt: "The night light glowing on my desk", caption: "Project 1, the night light" },
  photos: [],

  previews: [
    { img: "level-2", page: 6, name: "Level 2, the working lab" },
    { img: "multimeter", page: 13, name: "One tool, one page" },
    { img: "components", page: 28, name: "The parts you'll use every week" },
    { img: "night-light", page: 41, name: "Project 1, hole by hole" },
    { img: "prompt", page: 42, name: "A prompt for your AI agent" },
    { img: "nibble", page: 58, name: "Nibble, stage 4 of 7" },
  ],

  faq: [
    ["How do I get my copy?", "By email, a minute or two after you order. The PDF is attached, and there are links to download the PDF and the prompts. The files are yours to keep. Nothing is shipped."],
    ["Do I need to know any code?", "No. Each project gives you a prompt to paste into an AI agent such as Claude or ChatGPT. The prompt lists every pin, and the agent writes the program. You do the wiring and the measuring."],
    ["Do I need to pay for an AI agent?", "No. The prompts are plain text, so any agent works, including the ones with a free plan. If the first answer has a mistake, the book shows you what to send back."],
    ["What do I need to buy?", "For the first project, an Arduino starter kit is enough. Nibble needs three breadboards and nine common chips. The book has a full parts list for each project, and none of them needs soldering."],
    ["Are these photos?", "No. I made the pictures on a computer so that they all look alike and show every part clearly. The three circuits were checked in a simulator, hole by hole. Your real parts may have another color or other letters on them."],
    ["How much should I pay?", "Whatever feels fair, from $1. Everyone gets the same files. If you pay less than $5, I ask for a short note too: what you want to build, or why you picked that price. Only I read it."],
    ["Who am I paying?", "Me, Peter Ishak. Whop handles the payment and sends you the receipt."],
    ["What if it isn't useful to me?", `Write to ${MAIL} within 30 days of buying, from the email you paid with, and I'll refund the full price. You don't have to give a reason.`],
    ["Is this The Electronics Homelab Playbook?", `It grew out of it. This edition is all about building the lab, with new pictures, three new projects and prompts in place of code. If you bought an earlier edition, you don't need to buy it again. Write to ${MAIL} and I'll send you this one.`],
  ],
};

// The /changelog/ page, newest first. Only launches, rebuilds and redesigns belong here.
export const CHANGELOG = [
  ["2026-12", "Electronics first", "This site now starts with circuits. The projects, the footer and the newsletter follow the same order.", "This site"],
  ["2026-12", "Electrotik opens", `<a href="https://electrotik.io" data-go="electrotik">A place to learn electronics</a> from the physics up, with a circuit you can change next to every idea.`, "Electrotik"],
  ["2026-12", "Electronics engineering, in order", `<a href="/ee/">Six courses in five levels</a>, a library of the books behind them, and the first five circuit lessons.`, "This site"],
  ["2026-12", "Lab From Scratch, my first book", `A 74 page guide to <a href="/playbook/">building an electronics lab at home</a>, with pictures of every part and three projects.`, "Writing"],
  ["2026-12", "Free tools and a newsletter", "Ten free tools, a weekly email, and this site moved to my own server.", "This site"],
  ["2026-12", "Writing it down", `The blog opens with a guide to <a href="/blog/electronics-homelab/">building an electronics lab at home</a>.`, "Writing"],
  ["2026-12", "A new look for LarkLaunch", "New brand, new fonts and a calmer sign-in page.", "LarkLaunch"],
  ["2026-12", "SignalBee launches", "It finds people on Reddit who are asking for what you sell. First commit to paid launch in under a week.", "SignalBee"],
  ["2026-12", "Roadmapit, redesigned", "A new identity, a dashboard that starts with a chat, and roadmaps written by Claude.", "Roadmapit"],
  ["2026-11", "Code in the open", "Diskwise, PrintForge, LarkAura and this website get public repositories.", "Open source"],
  ["2026-11", "Onto my own server", "LarkBeat moves to Postgres on a server I run myself.", "LarkBeat"],
  ["2026-10", "LarkLaunch 2.0", "A rebuilt launch board, plus Larky: paste a link and it drafts the listing for you.", "LarkLaunch"],
  ["2026-10", "Three products, one studio", "LarkLaunch, LarkBeat and LarkVeo come together as LarkLabs.", "LarkLabs"],
  ["2026-08", "Roadmapit turns social", "Profiles, stars and forks, so one person's roadmap can start another's.", "Roadmapit"],
  ["2026-02", "Roadmapit 1.0", "Describe what you want to learn and get a plan. First commit to 1.0 in two days.", "Roadmapit"],
];

export const PROJECTS = [
  {
    slug: "electrotik", name: "Electrotik", url: "https://electrotik.io", host: "electrotik.io", kind: "web",
    line: "Learn electronics from the physics up.",
    text: "Every idea sits next to a circuit or a graph you can change, so you can test your guess right away. The map shows what to learn first and what each course opens. The lessons are free.",
    facts: ["Electronics learning", "Newest product"], img: "electrotik.webp", size: [1600, 1000], alt: "Electrotik home page with the headline Learn electronics, apply the physics, above a breadboard",
  },
  {
    slug: "roadmapit", name: "Roadmapit", url: "https://roadmapit.xyz", host: "roadmapit.xyz", kind: "web",
    line: "Tells you what to learn next.",
    text: "Describe what you want to learn and get a path with phases, milestones and tasks you can tick off. The ready made roadmaps are free and open for anyone to improve.",
    facts: ["Learning roadmaps", "Free"], img: "roadmapit.webp?v=3", size: [1600, 1000], alt: "Roadmapit home page with the headline Turn any goal into a clear roadmap",
  },
  {
    slug: "larklaunch", name: "LarkLaunch", url: "https://larklaunch.com", host: "larklaunch.com", kind: "web",
    line: "A weekly launch board for SaaS and AI products.",
    text: "Makers submit a product, people vote, and the board starts fresh every Monday. Launching is free, and I read every submission myself before it goes live.",
    facts: ["Launch platform", "Built and run solo"], img: "larklaunch.webp?v=3", size: [1600, 1000], alt: "LarkLaunch home page showing this week's board",
  },
  {
    slug: "larkbeat", name: "LarkBeat", url: "https://larkbeat.com", host: "larkbeat.com", kind: "web",
    line: "Plan your posts in one calendar and publish on time.",
    text: "A scheduler for X, Instagram, TikTok and YouTube. Plan the week once, let posts go out at the minute you chose, and see which ones worked.",
    facts: ["Social scheduling", "LarkLabs"], img: "larkbeat.webp?v=2", size: [2000, 1250], alt: "LarkBeat home page",
  },
  {
    slug: "larkaura", name: "LarkAura", url: "https://github.com/peteriishak/LarkAura", host: "View on GitHub", kind: "fedora",
    line: "Snow, rain and fireflies for your Linux desktop.",
    text: "Weather that plays on top of your desktop without getting in the way of a single click. Snow piles up on your windows and slides off when you move them.",
    facts: ["Rust", "GNOME on Wayland"], img: "larkaura.webp", size: [1200, 685], alt: "The wallpapers that come with LarkAura",
  },
  {
    slug: "diskwise", name: "Diskwise", url: "https://github.com/peteriishak/Diskwise", host: "View on GitHub", kind: "fedora",
    line: "Know how your drives are really doing.",
    text: "Turns cryptic drive health data into a plain answer, shows speed, heat and power use, and makes it very hard to format the wrong disk.",
    facts: ["Python", "GTK4 and libadwaita"], img: "diskwise.webp", size: [1200, 820], alt: "Diskwise overview page with a drive health score",
  },
  {
    slug: "printforge", name: "PrintForge", url: "https://github.com/peteriishak/PrintForge", host: "View on GitHub", kind: "fedora",
    line: "Drop a file on the window and print it.",
    text: "A live preview of exactly what the printer will produce, every layout option in one place, and plain explanations when the printer misbehaves.",
    facts: ["Python", "GTK4 and CUPS"], img: "printforge.webp", size: [1200, 800], alt: "PrintForge showing a print preview of an image",
  },
];

export const TOOLS = [
  {
    slug: "resistor-color-code", name: "Resistor color code", group: "electronics", icon: "resistor",
    short: "Pick the bands, read the value. Or type a value and see the bands.",
    title: "Resistor Color Code Calculator (4, 5 and 6 Band)",
    description: "Free resistor color code calculator for 4, 5 and 6 band resistors. Click the bands to read the value, or type a value to see its colors.",
    help: [
      ["How to read the bands", "Hold the resistor so the tolerance band, usually gold or silver, is on the right. Read from the left. On a 4 band resistor the first two bands are digits and the third is the multiplier. On 5 and 6 band resistors the first three are digits."],
      ["What tolerance means", "A 220 Ω resistor with a gold band can really be anywhere from 209 Ω to 231 Ω. For LEDs and most hobby circuits that is fine."],
      ["Not sure about a color?", "Brown, red and orange are easy to mix up on small parts. Measure it with a multimeter before you solder it in."],
    ],
  },
  {
    slug: "led-resistor", name: "LED resistor", group: "electronics", icon: "led",
    short: "Find the right resistor so your LED lights up and stays alive.",
    title: "LED Resistor Calculator",
    description: "Free LED resistor calculator. Pick a supply voltage and LED color to get the resistor value, the nearest standard part, its power rating and a wiring diagram.",
    help: [
      ["Why an LED needs a resistor", "An LED doesn't limit its own current. Connect one straight to 5 V and it will pull far more than it can handle. The resistor uses up the extra voltage and keeps the current at a safe level."],
      ["How the value is worked out", "Subtract the LED's forward voltage from the supply, then divide by the current you want. With 5 V, a red LED at 2 V and 15 mA, that is 3 V ÷ 0.015 A = 200 Ω. The next common size up is 220 Ω."],
      ["Several LEDs", "LEDs in series share one resistor, as long as their voltages add up to less than your supply. LEDs side by side should each get their own resistor."],
    ],
  },
  {
    slug: "ohms-law", name: "Ohm's law", group: "electronics", icon: "ohm",
    short: "Fill in any two of volts, amps, ohms and watts. Get the other two.",
    title: "Ohm's Law Calculator: Volts, Amps, Ohms and Watts",
    description: "Free Ohm's law calculator. Enter any two of voltage, current, resistance and power to get the other two, with the formula and working shown.",
    help: [
      ["The idea in one picture", "Voltage is the push, current is the flow, and resistance is how narrow the pipe is. More push means more flow. A narrower pipe means less."],
      ["Watch the watts", "Power turns into heat. A normal small resistor is rated for a quarter of a watt. If the answer is above about 0.125 W, use a bigger part so it doesn't get hot."],
      ["Units trip everyone up", "20 mA is 0.02 A. 4.7 kΩ is 4700 Ω. Pick the unit next to each box and the calculator handles the zeros."],
    ],
  },
  {
    slug: "voltage-divider", name: "Voltage divider", group: "electronics", icon: "divider",
    short: "Turn 5 V into 3.3 V with two resistors, and see what a load does to it.",
    title: "Voltage Divider Calculator with Standard Resistor Finder",
    description: "Free voltage divider calculator. Get the output voltage from two resistors, or find standard resistor pairs that hit the voltage you need, with load included.",
    help: [
      ["What it's good for", "Bringing a 5 V signal down to 3.3 V so a Raspberry Pi can read it safely, or scaling a battery voltage so an Arduino can measure it."],
      ["What it's bad for", "Powering things. As soon as something draws real current from the middle point, the voltage drops. Use a voltage regulator to supply power."],
      ["Choosing sizes", "Values between 1 kΩ and 100 kΩ suit most signals. Smaller values waste current. Very large ones make the reading slow and noisy."],
    ],
  },
  {
    slug: "555-timer", name: "555 timer", group: "electronics", icon: "timer",
    short: "Set two resistors and a capacitor, then watch the output blink.",
    title: "555 Timer Calculator (Astable) with Live Waveform",
    description: "Free 555 timer astable calculator. Enter R1, R2 and C to get frequency, duty cycle and on and off times, with a live waveform and blinking LED.",
    help: [
      ["What a 555 does", "Wired this way, it switches its output on and off forever with no code at all. Slow settings blink an LED. Fast ones make a tone in a small speaker."],
      ["Why it is on longer than off", "The capacitor charges through both resistors but empties through only one. That is why the basic circuit always stays on for more than half of each cycle."],
      ["Real parts drift", "Electrolytic capacitors can be 20% off their label, so expect your real blink rate to be close, not exact. Keep R1 at 1 kΩ or more to protect the chip."],
    ],
  },
  {
    slug: "pdf-toolkit", name: "PDF toolkit", group: "software", icon: "pdf",
    short: "Merge, reorder, rotate and split PDFs without uploading them.",
    title: "PDF Toolkit: Merge, Split, Rotate and Reorder PDFs Privately",
    description: "Free PDF toolkit that runs in your browser. Merge files, turn images into PDF pages, reorder, rotate, delete and extract pages. Nothing is uploaded.",
    help: [
      ["Your files stay with you", "Everything happens inside this browser tab. The files are never sent to my server or anyone else's. You can turn off your Wi-Fi after the page loads and it still works."],
      ["How to split a PDF", "Add the file, click the pages you want, then choose Save selected pages. The original file isn't changed."],
      ["What it can't open", "PDFs locked with a password have to be unlocked first. Very large scans can be slow on a phone."],
    ],
  },
  {
    slug: "link-preview", name: "Link preview", group: "software", icon: "link",
    short: "See how a link will look on X, LinkedIn, Slack and Google.",
    title: "Link Preview Checker for X, LinkedIn, Slack and Google",
    description: "Free link preview checker. Paste a URL to see how it looks when shared on X, LinkedIn, Slack and Google, and which tags are missing.",
    help: [
      ["Where the preview comes from", "Apps read a few hidden tags in the page, called Open Graph tags. The title, description and image in the preview all come from there."],
      ["The image size that works everywhere", "Use 1200 by 630 pixels and keep it under 1 MB. Put the important part in the middle, because some apps crop the edges."],
      ["Fixed it but still see the old one?", "Apps keep a copy for a while. LinkedIn's Post Inspector refreshes it on demand. For others, adding ?v=2 to the end of the link usually helps."],
    ],
  },
  {
    slug: "image-compressor", name: "Image compressor", group: "software", icon: "image",
    short: "Make images smaller and convert them to WebP, JPG or PNG.",
    title: "Image Compressor and Converter: WebP, JPG and PNG",
    description: "Free image compressor and converter that runs in your browser. Shrink and resize images, convert to WebP, JPG or PNG, and compare before and after.",
    help: [
      ["Which format to pick", "WebP is the best choice for websites. JPG opens everywhere and suits photos. PNG keeps every pixel, which is good for logos and screenshots but makes bigger files."],
      ["A good starting point", "Quality 80 usually looks the same as the original at a fraction of the size. Drag the slider on the picture to compare them closely."],
      ["Private by design", "Your images are processed in this tab and never uploaded. Location data stored in photos is removed too."],
    ],
  },
  {
    slug: "qr-code", name: "QR code maker", group: "software", icon: "qr",
    short: "Links, Wi-Fi logins and text. Your colors. Never expires.",
    title: "Free QR Code Generator: Links, Wi-Fi and Text, No Expiry",
    description: "Free QR code generator with no signup and no expiry. Make codes for links, Wi-Fi and text, change the colors, and download as SVG or PNG.",
    help: [
      ["These codes don't expire", "Your link is written straight into the pattern. There is no middleman service that can switch it off or start charging you later."],
      ["Make sure it scans", "Use dark dots on a light background and leave the empty border around it. Test the code with your own phone before you print a hundred of them."],
      ["Print it big enough", "For a poster, make the code about a tenth of the distance people will scan it from. Two meters away means about 20 cm wide."],
    ],
  },
  {
    slug: "contrast-checker", name: "Contrast checker", group: "software", icon: "contrast",
    short: "Check that your text is readable, and get a color that passes.",
    title: "Color Contrast Checker with Suggested Fixes (WCAG)",
    description: "Free color contrast checker. Test text and background colors against WCAG AA and AAA, preview real text, and get the closest color that passes.",
    help: [
      ["What the number means", "The ratio compares how light the two colors are, from 1 to 1 (the same) up to 21 to 1 (black on white). Normal text should reach at least 4.5 to 1."],
      ["Who it helps", "Everyone reading outside on a sunny day, people with tired eyes, and the many people who see less contrast than you do."],
      ["Higher isn't always kinder", "Pure black on pure white can feel harsh for long reading. This site uses dark brown on warm paper, which still scores well above the limit."],
    ],
  },
];
