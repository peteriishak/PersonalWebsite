// Everything /ee/ knows about its subjects: books, levels, courses, subcourses and the lessons of Circuit Theory.
// The course names and the nesting under Electronics follow the folders of the book collection. The other folders hold
// books without subfolders, so their subcourses come from the contents of those books.
//
// Topics are written "Name | book chapters; book chapters". Every chapter was read off the book's own contents page.
// `needs` lists the subcourses to finish first. They always sit on a lower level (test/ee.test.mjs checks it).

export const BOOKS = {
  alexander: { title: "Fundamentals of Electric Circuits", by: "Charles K. Alexander, Matthew N. O. Sadiku", short: "Alexander & Sadiku", edition: "6th edition", cover: [400, 512], about: "The main reference for Circuit Theory. Goes from charge to two-port networks, with a solved example next to every idea." },
  purcell: { title: "Electricity and Magnetism", by: "Edward M. Purcell, David J. Morin", short: "Purcell & Morin", edition: "3rd edition", cover: [400, 497], about: "Builds the fields from physical reasoning, and gets magnetism out of electricity and relativity." },
  ulaby: { title: "Fundamentals of Applied Electromagnetics", by: "Fawwaz T. Ulaby, Umberto Ravaioli", short: "Ulaby & Ravaioli", edition: "8th edition, Global", cover: [400, 516], about: "The engineer's route: transmission lines first, then fields, waves and antennas." },
  floyd: { title: "Electronic Devices", by: "Thomas L. Floyd", short: "Floyd", edition: "10th edition, Global", cover: [400, 515], about: "Diodes, transistors and op amps, with a lot of figures. Uses conventional current, like the lessons here." },
  mano: { title: "Digital Design", by: "M. Morris Mano, Michael D. Ciletti", short: "Mano & Ciletti", edition: "6th edition, Global", cover: [400, 522], about: "Logic from binary numbers to register transfer level, with Verilog, VHDL and SystemVerilog." },
  malvino: { title: "Digital Computer Electronics", by: "Albert Paul Malvino, Jerald A. Brown", short: "Malvino & Brown", edition: "3rd edition", about: "Builds a small computer, SAP-1, out of gates and registers, then grows it twice." },
  mazidi: { title: "The 8051 Microcontroller: A Systems Approach", by: "Muhammad Ali Mazidi, Rolin D. McKinlay, Janice G. Mazidi", short: "Mazidi, McKinlay & Mazidi", edition: "1st edition", cover: [400, 525], about: "The 8051 in assembly and C, up to LCDs, motors and sensors." },
  "stewart-precalculus": { title: "Precalculus: Mathematics for Calculus", by: "James Stewart, Lothar Redlin, Saleem Watson", short: "Stewart, Precalculus", edition: "7th edition", cover: [400, 512], about: "Functions, exponentials, trigonometry and complex numbers. What every later course assumes." },
  "stewart-calculus": { title: "Calculus: Early Transcendentals", by: "James Stewart", short: "Stewart, Calculus", edition: "6th edition", cover: [400, 471], about: "From limits to vector calculus in one book. Used by two subcourses here." },
  boyce: { title: "Elementary Differential Equations and Boundary Value Problems", by: "William E. Boyce, Richard C. DiPrima, Douglas B. Meade", short: "Boyce, DiPrima & Meade", edition: "11th edition", cover: [400, 512], about: "The equations behind every circuit with a capacitor or an inductor in it." },
  strang: { title: "Introduction to Linear Algebra", by: "Gilbert Strang", short: "Strang", edition: "5th edition", about: "Matrices explained through what they do to space." },
  yates: { title: "Probability and Stochastic Processes", by: "Roy D. Yates, David J. Goodman", short: "Yates & Goodman", edition: "2nd edition", about: "A friendly introduction for electrical and computer engineers, up to random signals." },
  oppenheim: { title: "Signals and Systems", by: "Alan V. Oppenheim, Alan S. Willsky, S. Hamid Nawab", short: "Oppenheim & Willsky", edition: "2nd edition", cover: [400, 497], about: "Continuous and discrete time side by side: convolution, Fourier, Laplace and z." },
  barkakati: { title: "Linux All-in-One Desk Reference For Dummies", by: "Naba Barkakati", short: "Barkakati", edition: "2nd edition", cover: [400, 507], about: "Eight small books in one, for looking things up while you learn the command line." },
  mitchell: { title: "Advanced Linux Programming", by: "Mark Mitchell, Jeffrey Oldham, Alex Samuel", short: "Mitchell, Oldham & Samuel", edition: "1st edition", about: "Processes, threads and devices from C. Assumes you can already read C." },
  "latex-beginners": { title: "LaTeX for Beginners", by: "The University of Edinburgh", short: "LaTeX for Beginners", edition: "Workbook, edition 5", about: "A short workbook that ends with you typesetting equations." },
  sizemore: { title: "MATLAB For Dummies", by: "Jim Sizemore, John Paul Mueller", short: "Sizemore & Mueller", edition: "1st edition", about: "The gentle start: vectors, plots and scripts, without assuming you program." },
  magrab: { title: "An Engineer's Guide to MATLAB", by: "Edward B. Magrab and others", short: "Magrab", edition: "3rd edition", cover: [400, 557], about: "MATLAB on real engineering problems, including control systems and statistics." },
};

// The course folder each book is in. Floyd is in two folders of Electronics.
const HOMES = {
  "circuit-theory": ["alexander"], electromagnetics: ["purcell", "ulaby"], electronics: ["floyd", "mano", "malvino", "mazidi"],
  mathematics: ["stewart-precalculus", "stewart-calculus", "strang", "boyce", "yates"], "signals-and-systems": ["oppenheim"],
  software: ["barkakati", "mitchell", "latex-beginners", "sizemore", "magrab"],
};
for (const [course, ids] of Object.entries(HOMES)) for (const id of ids) BOOKS[id].home = course;

export const LEVELS = [
  { n: 1, name: "Foundations", text: "The language of the subject: functions, logic and a computer you can work on." },
  { n: 2, name: "First circuits", text: "Your first real circuits, and the calculus that describes change." },
  { n: 3, name: "Change and devices", text: "Circuits that take time to respond, and the devices that switch and amplify." },
  { n: 4, name: "Systems and fields", text: "Alternating current, amplifiers, signals and fields. The core of the degree." },
  { n: 5, name: "Frequency and waves", text: "Everything seen again by its frequency instead of by its time." },
  { n: 6, name: "Advanced", text: "Where the courses meet: waves in space, feedback and random signals." },
];

export const COURSES = [
  { slug: "circuit-theory", name: "Circuit Theory", line: "How voltage and current behave when you connect things together.", text: "The first engineering course, and the one the others lean on. It starts with a single charge and ends with circuits described by their frequency response." },
  { slug: "electromagnetics", name: "Electromagnetics", line: "The fields behind every wire, motor and antenna.", text: "Circuit theory hides the fields inside its symbols. This course opens the symbols: what charge does to the space around it, and how that travels as a wave." },
  { slug: "electronics", name: "Electronics", line: "Diodes, transistors and logic, up to a working computer.", text: "Two sides of the same devices. Used gently, a transistor amplifies. Pushed hard, it switches, and enough switches make a computer." },
  { slug: "mathematics", name: "Mathematics", line: "The tools that every other course picks up.", text: "Not mathematics for its own sake. Each subcourse is here because something on the roadmap can't be explained without it." },
  { slug: "signals-and-systems", name: "Signals and Systems", line: "What a system does to whatever you send through it.", text: "Sound, radio, a sensor reading: all of them are signals. This course gives you one way to describe them, and one way to describe what changes them." },
  { slug: "software", name: "Software", line: "The computer skills an engineer uses every day.", text: "A system you control, a way to compute and plot, and a way to write it all down properly." },
];

const sub = (course, id, name, level, needs, text, topics, group) => ({
  course, id, name, level, needs, text, group,
  topics: topics.map((t) => {
    const [title, refs] = t.split(" | ");
    return { title, refs: refs.split("; ").map((r) => { const at = r.indexOf(" "); return { book: r.slice(0, at), at: r.slice(at + 1) }; }) };
  }),
});

export const SUBS = [
  sub("circuit-theory", "dc-circuits", "DC Circuits", 2, ["precalculus"], "Constant voltages and currents. Three laws, two methods and a few theorems solve every resistive circuit.", [
    "Charge, current, voltage and power | alexander Ch. 1", "Ohm's law and Kirchhoff's laws | alexander Ch. 2", "Nodal and mesh analysis | alexander Ch. 3",
    "Circuit theorems | alexander Ch. 4", "Operational amplifiers | alexander Ch. 5"]),
  sub("circuit-theory", "transient-circuits", "Transient Circuits", 3, ["dc-circuits", "calculus"], "Capacitors and inductors store energy, so the circuit needs time to settle. This is what happens in between.", [
    "Capacitors and inductors | alexander Ch. 6", "First-order RC and RL circuits | alexander Ch. 7", "Second-order RLC circuits | alexander Ch. 8"]),
  sub("circuit-theory", "ac-circuits", "AC Circuits", 4, ["transient-circuits"], "Sinusoidal sources. Phasors turn the differential equations back into algebra with complex numbers.", [
    "Sinusoids, phasors and impedance | alexander Ch. 9; stewart-precalculus 1.6, 8.3", "Sinusoidal steady-state analysis | alexander Ch. 10", "AC power | alexander Ch. 11",
    "Three-phase circuits | alexander Ch. 12", "Coupled coils and transformers | alexander Ch. 13", "Frequency response and filters | alexander Ch. 14"]),
  sub("circuit-theory", "advanced-circuit-analysis", "Advanced Circuit Analysis", 6, ["ac-circuits", "differential-equations", "fourier-analysis"], "One method for any input: move the circuit to the s-domain, solve it, and come back.", [
    "Laplace transform | alexander Ch. 15", "Circuits in the s-domain | alexander Ch. 16", "Fourier series and transform in circuits | alexander Ch. 17\u201318", "Two-port networks | alexander Ch. 19"]),

  sub("electromagnetics", "static-fields", "Static Fields", 4, ["vector-calculus", "dc-circuits"], "Charges at rest and steady currents, and the fields they set up.", [
    "Vectors and coordinate systems | ulaby Ch. 3", "Electric charge and field | purcell Ch. 1; ulaby Ch. 4", "Potential, conductors and capacitance | purcell Ch. 2\u20133; ulaby Ch. 4",
    "Current and resistance | purcell Ch. 4", "Magnetic field and force | purcell Ch. 5\u20136; ulaby Ch. 5", "Fields inside materials | purcell Ch. 10\u201311"]),
  sub("electromagnetics", "changing-fields", "Changing Fields", 5, ["static-fields"], "A changing magnetic field makes an electric one, and the other way round. Four equations hold all of it.", [
    "Faraday's law and induction | purcell Ch. 7; ulaby Ch. 6", "Displacement current | purcell Ch. 9; ulaby Ch. 6", "Maxwell's equations | purcell Ch. 9; ulaby Ch. 6"]),
  sub("electromagnetics", "transmission-lines", "Transmission Lines", 5, ["ac-circuits"], "When a wire is long compared with the wavelength, it stops being just a wire.", [
    "Waves and phasors | ulaby Ch. 1", "The lumped-element model | ulaby 2-1 to 2-4", "Reflections and standing waves | ulaby 2-6 to 2-8", "The Smith chart and matching | ulaby 2-10 to 2-11", "Transients on lines | ulaby 2-12"]),
  sub("electromagnetics", "waves-and-antennas", "Waves and Antennas", 6, ["changing-fields", "transmission-lines"], "Fields that leave the circuit and travel on their own.", [
    "Plane waves | ulaby Ch. 7", "Reflection and transmission | ulaby Ch. 8", "Radiation and antennas | ulaby Ch. 9", "Satellite links and radar | ulaby Ch. 10"]),

  sub("electronics", "diodes-and-transistors", "Diodes and Transistors", 3, ["dc-circuits"], "How semiconductors conduct, and how to set a transistor at the right operating point.", [
    "Semiconductors and the pn junction | floyd Ch. 1", "Diodes and rectifiers | floyd Ch. 2", "Zener and other special diodes | floyd Ch. 3", "Bipolar transistors and their bias | floyd Ch. 4\u20135", "Field-effect transistors | floyd Ch. 8"], "Analog Electronics"),
  sub("electronics", "amplifiers", "Amplifiers", 4, ["diodes-and-transistors", "transient-circuits"], "Making a small signal bigger without changing its shape.", [
    "BJT amplifiers | floyd Ch. 6", "Power amplifiers | floyd Ch. 7", "FET amplifiers | floyd 9-1 to 9-4", "Amplifier frequency response | floyd Ch. 10"], "Analog Electronics"),
  sub("electronics", "op-amps-and-filters", "Op Amps, Filters and Oscillators", 5, ["amplifiers", "ac-circuits"], "Building with ready-made amplifiers: filters, oscillators and power supplies.", [
    "The operational amplifier | floyd Ch. 12", "Comparators, summers and integrators | floyd Ch. 13", "Active filters | floyd Ch. 15", "Oscillators | floyd Ch. 16", "Voltage regulators | floyd Ch. 17"], "Analog Electronics"),
  sub("electronics", "digital-logic-design", "Digital Logic Design", 1, [], "Ones and zeros, gates and memory. It needs no circuit theory, so you can start with it today.", [
    "Number systems and codes | mano Ch. 1; malvino Ch. 1", "Boolean algebra and gates | mano Ch. 2; malvino Ch. 2\u20133", "Simplifying with Karnaugh maps | mano Ch. 3; malvino Ch. 5", "Combinational logic | mano Ch. 4; malvino Ch. 6",
    "Flip-flops and sequential logic | mano Ch. 5; malvino Ch. 7", "Registers, counters and memory | mano Ch. 6\u20137; malvino Ch. 8\u20139", "Register transfer level design | mano Ch. 8"], "Digital Electronics"),
  sub("electronics", "digital-circuits", "Digital Circuits", 4, ["digital-logic-design", "diodes-and-transistors"], "What is inside a gate: transistors pushed fully on or fully off.", [
    "The transistor as a switch | floyd 4-5, 9-6", "TTL circuits | malvino Ch. 4", "MOSFET analog switches | floyd 9-5"], "Digital Electronics"),
  sub("electronics", "microprocessors", "Microprocessor Basics", 2, ["digital-logic-design"], "A computer small enough to understand completely, built from the logic you already know.", [
    "SAP-1, the simplest computer | malvino Ch. 10", "Jumps, calls and more registers | malvino Ch. 11", "Stack and extended instructions | malvino Ch. 12", "What a microprocessor is | malvino Ch. 13\u201315"], "Microcontroller & Microprocessor"),
  sub("electronics", "8051-microcontroller", "The 8051 Microcontroller", 4, ["microprocessors", "diodes-and-transistors"], "One chip that reads the world, decides, and drives something.", [
    "Architecture and assembly | mazidi Ch. 1\u20133", "Ports and addressing | mazidi Ch. 4\u20135", "Programming in C | mazidi Ch. 7", "Timers, serial port and interrupts | mazidi Ch. 9\u201311", "Displays, converters and sensors | mazidi Ch. 12\u201313", "Motors, SPI and I\u00b2C | mazidi Ch. 15, 17\u201318"], "Microcontroller & Microprocessor"),

  sub("mathematics", "precalculus", "Precalculus", 1, [], "If you can read a graph, solve two equations at once and handle a complex number, you're ready for circuits.", [
    "Functions and graphs | stewart-precalculus Ch. 1\u20132", "Exponentials and logarithms | stewart-precalculus Ch. 4", "Trigonometry | stewart-precalculus Ch. 5\u20137", "Complex numbers and polar form | stewart-precalculus 1.6, 8.3", "Systems of equations | stewart-precalculus 10.1\u201310.3"]),
  sub("mathematics", "calculus", "Single-Variable Calculus", 2, ["precalculus"], "Slope and area. Current is the slope of charge, and charge is the area under current.", [
    "Limits and derivatives | stewart-calculus Ch. 2\u20133", "Applications of derivatives | stewart-calculus Ch. 4", "Integrals | stewart-calculus Ch. 5\u20136", "Techniques of integration | stewart-calculus Ch. 7", "Sequences and series | stewart-calculus Ch. 11"]),
  sub("mathematics", "linear-algebra", "Linear Algebra", 2, ["precalculus"], "Many equations at once. A circuit with ten nodes is one matrix.", [
    "Vectors and matrices | strang Ch. 1", "Solving Ax = b | strang Ch. 2", "Vector spaces | strang Ch. 3", "Orthogonality and least squares | strang Ch. 4", "Determinants | strang Ch. 5", "Eigenvalues | strang Ch. 6"]),
  sub("mathematics", "differential-equations", "Differential Equations", 3, ["calculus", "linear-algebra"], "Equations about how things change. Their solutions are the curves you see on an oscilloscope.", [
    "First-order equations | boyce Ch. 2", "Second-order linear equations | boyce Ch. 3", "The Laplace transform | boyce Ch. 6", "Systems of equations | boyce Ch. 7", "Fourier series and partial equations | boyce Ch. 10"]),
  sub("mathematics", "vector-calculus", "Multivariable and Vector Calculus", 3, ["calculus"], "Calculus in space: flux, circulation and the theorems that Maxwell's equations are written in.", [
    "Vectors and vector functions | stewart-calculus Ch. 12\u201313", "Partial derivatives | stewart-calculus Ch. 14", "Multiple integrals | stewart-calculus Ch. 15", "Divergence, curl and Stokes | stewart-calculus Ch. 16"]),
  sub("mathematics", "probability", "Probability", 4, ["vector-calculus"], "A way to be exact about things you can't predict, such as noise.", [
    "Experiments and probability | yates Ch. 1", "Discrete random variables | yates Ch. 2", "Continuous random variables | yates Ch. 3", "Pairs and vectors | yates Ch. 4\u20135", "Sums, estimates and tests | yates Ch. 6\u20139"]),
  sub("mathematics", "random-signals", "Random Signals", 6, ["probability", "fourier-analysis"], "Signals that are different every time but follow the same rules.", [
    "Stochastic processes | yates Ch. 10", "Random signal processing | yates Ch. 11", "Markov chains | yates Ch. 12"]),

  sub("signals-and-systems", "signals-and-lti-systems", "Signals and LTI Systems", 4, ["differential-equations"], "If you know how a system answers one short pulse, you know how it answers everything.", [
    "Signals and their properties | oppenheim Ch. 1", "Linear time-invariant systems | oppenheim Ch. 2", "Convolution | oppenheim Ch. 2", "Fourier series | oppenheim Ch. 3"]),
  sub("signals-and-systems", "fourier-analysis", "Fourier Analysis and Sampling", 5, ["signals-and-lti-systems"], "Any signal as a sum of sinusoids, and what is lost when you only keep samples.", [
    "Continuous-time Fourier transform | oppenheim Ch. 4", "Discrete-time Fourier transform | oppenheim Ch. 5", "Filters in time and frequency | oppenheim Ch. 6", "Sampling | oppenheim Ch. 7", "Modulation and communication | oppenheim Ch. 8"]),
  sub("signals-and-systems", "transforms-and-feedback", "Laplace, z and Feedback", 6, ["fourier-analysis"], "Poles and zeros, stability, and systems that watch their own output.", [
    "The Laplace transform | oppenheim Ch. 9", "The z-transform | oppenheim Ch. 10", "Linear feedback systems | oppenheim Ch. 11"]),

  sub("software", "linux-essentials", "Linux Essentials", 1, [], "Files, the shell and users. Enough to be comfortable on the system most engineering tools run on.", [
    "What Linux is | barkakati Book I", "The shell and the file system | barkakati Book II, Ch. 2\u20133", "Text editors | barkakati Book II, Ch. 5", "Users, files and packages | barkakati Book V, Ch. 1\u20134", "Shell scripts | barkakati Book VIII, Ch. 3"]),
  sub("software", "writing-with-latex", "Writing with LaTeX", 1, [], "Reports and equations that look the way they do in the books.", [
    "Structure of a document | latex-beginners Ch. 2", "Text, tables and figures | latex-beginners Ch. 3\u20135", "Equations | latex-beginners Ch. 6", "References | latex-beginners Ch. 7"]),
  sub("software", "matlab-essentials", "MATLAB Essentials", 2, ["precalculus"], "A calculator that takes whole graphs. Use it to check every answer you work out by hand.", [
    "First steps | sizemore Ch. 1\u20134", "Vectors and matrices | sizemore Ch. 5", "Plots | sizemore Ch. 6\u20137", "Scripts and functions | sizemore Ch. 8\u201310", "Solving equations | sizemore Ch. 14"]),
  sub("software", "linux-programming", "Programming on Linux", 3, ["linux-essentials"], "Programs that run together and talk to hardware, written in C.", [
    "C on Linux | barkakati Book VIII, Ch. 1\u20132", "Good GNU/Linux software | mitchell Ch. 1\u20132", "Processes and threads | mitchell Ch. 3\u20135", "Devices and system calls | mitchell Ch. 6\u20138"]),
  sub("software", "matlab-for-engineers", "MATLAB for Engineers", 4, ["matlab-essentials", "linear-algebra"], "The same tool, now on engineering problems with real data.", [
    "Matrices and program flow | magrab Ch. 2, 4", "Numerical functions | magrab Ch. 5", "2D and 3D graphics | magrab Ch. 6\u20137", "Statistics | magrab Ch. 8", "Control systems | magrab Ch. 10"]),
];

/* ------------------------------------------------- lessons of Circuit Theory */

// [title, section of Alexander & Sadiku]. A lesson with a slug is built; the others are planned.
const plan = (id, list) => list.map(([title, at, slug]) => ({ sub: id, title, at, slug }));
export const LESSONS = [
  ...plan("dc-circuits", [
    ["Charge and Current", "1.3", "charge-and-current"], ["Voltage and Power", "1.4\u20131.5", "voltage-and-power"], ["Ohm's Law", "2.2", "ohms-law"],
    ["Kirchhoff's Current Law", "2.3\u20132.4", "kirchhoffs-current-law"], ["Kirchhoff's Voltage Law", "2.3\u20132.4", "kirchhoffs-voltage-law"],
    ["Independent and Dependent Sources", "1.6"], ["Series Resistors and Voltage Division", "2.5"], ["Parallel Resistors and Current Division", "2.6"], ["Wye-Delta Transformations", "2.7"],
    ["Nodal Analysis", "3.2"], ["Nodal Analysis with Voltage Sources", "3.3"], ["Mesh Analysis", "3.4"], ["Mesh Analysis with Current Sources", "3.5"],
    ["Linearity and Superposition", "4.2\u20134.3"], ["Source Transformation", "4.4"], ["Th\u00e9venin and Norton Equivalents", "4.5\u20134.6"], ["Maximum Power Transfer", "4.8"],
    ["The Ideal Op Amp", "5.2\u20135.3"], ["Op Amp Circuits", "5.4\u20135.8"]]),
  ...plan("transient-circuits", [
    ["Capacitors", "6.2"], ["Inductors", "6.4"], ["Combining Capacitors and Inductors", "6.3, 6.5"], ["Source-Free RC and RL Circuits", "7.2\u20137.3"], ["Step Response of RC and RL Circuits", "7.4\u20137.6"],
    ["Source-Free RLC Circuits", "8.2\u20138.4"], ["Step Response of RLC Circuits", "8.5\u20138.6"]]),
  ...plan("ac-circuits", [
    ["Sinusoids", "9.2"], ["Phasors", "9.3\u20139.4"], ["Impedance and Admittance", "9.5\u20139.7"], ["Nodal and Mesh Analysis with Phasors", "10.2\u201310.3"], ["Circuit Theorems with Phasors", "10.4\u201310.6"],
    ["Average Power and RMS Values", "11.2\u201311.4"], ["Complex Power and Power Factor", "11.5\u201311.6"], ["Power Factor Correction", "11.8"], ["Balanced Three-Phase Circuits", "12.2\u201312.6"], ["Three-Phase Power", "12.7"],
    ["Mutual Inductance", "13.2\u201313.3"], ["Transformers", "13.4\u201313.5"], ["Transfer Functions and Decibels", "14.2\u201314.3"], ["Bode Plots", "14.4"], ["Resonance", "14.5\u201314.6"], ["Filters", "14.7\u201314.8"]]),
  ...plan("advanced-circuit-analysis", [
    ["The Laplace Transform", "15.2\u201315.3"], ["The Inverse Laplace Transform", "15.4"], ["Circuits in the s-Domain", "16.2\u201316.3"], ["Transfer Functions and Convolution", "15.5, 16.4"],
    ["Fourier Series", "17.2\u201317.3"], ["Circuits with Periodic Inputs", "17.4\u201317.5"], ["The Fourier Transform", "18.2\u201318.4"], ["Two-Port Networks", "19.2\u201319.6"]]),
].map((l, i) => ({ ...l, n: i + 1 }));

/* ------------------------------------------------------------ connections */

export const subById = new Map(SUBS.map((s) => [s.id, s]));
export const subsOf = (course) => SUBS.filter((s) => s.course === course).sort((a, b) => a.level - b.level);
export const leadsTo = (id) => SUBS.filter((s) => s.needs.includes(id));
export const lessonsOf = (id) => LESSONS.filter((l) => l.sub === id);
export const booksOf = (s) => [...new Set(s.topics.flatMap((t) => t.refs.map((r) => r.book)))];
export const usedBy = (book) => SUBS.filter((s) => booksOf(s).includes(book));
export const subUrl = (s) => `/ee/${s.course}/#${s.id}`;
export const lessonUrl = (l) => `/ee/circuit-theory/${l.slug}/`;
