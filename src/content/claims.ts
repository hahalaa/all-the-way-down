/** The ledger: every factual claim, where it comes from, and when the source was last read. */
type Source = { name: string; url: string };
type Claim = { says: string; sources: Source[]; checked: string };

const OSTEP = (chapter: string, file: string): Source => ({ name: `Arpaci-Dusseau, Operating Systems: Three Easy Pieces, ${chapter}`, url: `https://pages.cs.wisc.edu/~remzi/OSTEP/${file}.pdf` });
const HU = (chapter: string, file: string): Source => ({ name: `Hu, Modern Semiconductor Devices for Integrated Circuits, ${chapter}`, url: `https://www.chu.berkeley.edu/wp-content/uploads/2020/01/Chenming-Hu_${file}.pdf` });
const HID: Source = { name: 'USB Device Class Definition for Human Interface Devices 1.11', url: 'https://www.usb.org/sites/default/files/hid1_11.pdf' };
const DDR5: Source = { name: 'Micron 16Gb DDR5 SDRAM addendum', url: 'https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/7969/16gb-ddr5-sdram-dierevd.pdf' };
const DIMM: Source = { name: 'Kingston DDR5 16 GB memory module data sheet', url: 'https://www.kingston.com/datasheets/KVR56U46BS8-16.pdf' };
const BEER: Source = { name: 'Patel and others, Bit-Exact ECC Recovery, MICRO 2020', url: 'https://arxiv.org/pdf/2009.07985' };
const NANO: Source = { name: 'US National Nanotechnology Initiative', url: 'https://www.nano.gov/about-nanotechnology/just-how-small-is-nano' };
const FOG: Source = { name: 'Fog, The microarchitecture of Intel, AMD and VIA CPUs', url: 'https://www.agner.org/optimize/microarchitecture.pdf' };
const checked = '26 December 2026', later = '29 December 2026';

export const CLAIMS = {
  sizes: {
    says: 'The sizes used for comparison: a doorway, a sheet of A4, a one-euro coin, a long grain of rice, a sheet of paper, a hair, a red blood cell, a common gut bacterium and a strand of DNA.',
    sources: [
      { name: 'ADA Standards, 404.2.3', url: 'https://www.access-board.gov/ada/' }, { name: 'Kuhn, International standard paper sizes', url: 'https://www.cl.cam.ac.uk/~mgk25/iso-paper.html' },
      { name: 'European Central Bank', url: 'https://www.ecb.europa.eu/euro/coins/common/html/index.en.html' }, { name: 'Codex standard for rice', url: 'https://ricenewstoday.com/wp-content/uploads/2023/08/CXS_198e.pdf' }, NANO,
      { name: 'Cell Biology by the Numbers: human cells', url: 'https://book.bionumbers.org/how-big-is-a-human-cell/' }, { name: 'Cell Biology by the Numbers: E. coli', url: 'https://book.bionumbers.org/how-big-is-an-e-coli-cell-and-what-is-its-mass/' },
    ], checked,
  },
  'key-travel': {
    says: 'A common mechanical key switch travels 4 mm and makes contact after 2 mm.',
    sources: [{ name: 'Cherry MX2A Red', url: 'https://www.cherry.de/en-gb/product/mx2a-red' }], checked,
  },
  bounce: {
    says: 'Key contacts bounce, and keyboard electronics filter that out.',
    sources: [{ name: 'US patent 7,522,070: key detection with key debounce', url: 'https://patents.google.com/patent/US7522070B2/en' }], checked,
  },
  'key-number': {
    says: 'USB keyboards report numbers for keys. On a US layout the letter keys run from 4 (A) to 29 (Z).',
    sources: [{ name: 'USB HID Usage Tables 1.5, keyboard page', url: 'https://usb.org/sites/default/files/hut1_5.pdf' }], checked,
  },
  'usb-plug': {
    says: 'When a USB device is plugged in, the computer reads a description from it that says what it is.',
    sources: [{ name: 'Microsoft, USB device descriptors', url: 'https://learn.microsoft.com/en-us/windows-hardware/drivers/usbcon/usb-device-descriptors' }], checked: later,
  },
  'logic-level': {
    says: 'In a digital circuit a voltage on a wire stands for a bit: for example, 0 volts for a 0 and 1 volt for a 1.',
    sources: [{ name: 'MIT Computation Structures, the digital abstraction', url: 'https://computationstructures.org/lectures/digital/digital.html' }], checked: later,
  },
  'usb-asks': { says: 'A USB keyboard sends its report when the computer polls it.', sources: [HID], checked },
  atx: {
    says: 'A full-size ATX board is 305 by 244 mm.',
    sources: [{ name: 'ATX Specification 2.2', url: 'https://xdevs.com/doc/_PC_HW/Form_factors/atx2_2.pdf' }], checked,
  },
  usb: {
    says: 'USB ports may be provided by the chipset or directly by the processor.',
    sources: [{ name: 'AMD AM5 chipsets', url: 'https://www.amd.com/en/products/processors/chipsets/am5.html' }, { name: 'AMD desktop processor specification, native USB', url: 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9700x.html' }], checked,
  },
  dimm: { says: 'A desktop DDR5 memory module has 288 contacts and stands 31.25 mm tall.', sources: [DIMM], checked },
  'gpu-cores': {
    says: 'Current desktop graphics cards have thousands of small cores.',
    sources: [{ name: 'NVIDIA GeForce comparison table', url: 'https://www.nvidia.com/en-us/geforce/graphics-cards/compare/' }], checked,
  },
  drive: { says: 'A solid-state drive keeps its contents without power; ordinary memory does not.', sources: [OSTEP('chapter 44', 'file-ssd')], checked },
  psu: {
    says: 'A desktop power supply takes in alternating mains current and puts out low direct voltages.',
    sources: [{ name: 'Intel ATX 3 power supply design guide', url: 'https://cdrdv2-public.intel.com/336521/336521_Rev2p1a.pdf' }], checked,
  },
  interrupt: { says: 'A device can interrupt the processor, which then jumps into the operating system’s handler.', sources: [OSTEP('chapter 36', 'file-devices')], checked },
  scheduler: {
    says: 'A program waiting for input is blocked. When its input arrives it becomes ready, and the operating system decides when it runs.',
    sources: [OSTEP('chapter 4', 'cpu-intro'), OSTEP('chapter 6', 'cpu-mechanisms'), { name: 'Linux kernel documentation, EEVDF scheduler', url: 'https://docs.kernel.org/scheduler/sched-eevdf.html' }], checked,
  },
  keymap: {
    says: 'The operating system’s keyboard driver turns the key number into a key by looking it up in a table.',
    sources: [{ name: 'Linux USB keyboard driver', url: 'https://github.com/torvalds/linux/blob/master/drivers/hid/usbhid/usbkbd.c' }], checked,
  },
  ascii: {
    says: 'Letters are stored as numbers. From A to Z, a capital and its small letter are 32 apart, which is one bit.',
    sources: [{ name: 'RFC 20, ASCII', url: 'https://www.rfc-editor.org/rfc/rfc20.txt' }], checked,
  },
  riscv: {
    says: 'ADDI adds a small constant to a register. Its encoding is 32 bits long.',
    sources: [{ name: 'RISC-V unprivileged specification, RV32I and RV64I', url: 'https://github.com/riscv/riscv-isa-manual/blob/main/src/unpriv/rv32.adoc' }], checked,
  },
  'flip-chip': {
    says: 'Desktop processor chips are attached face down, under a metal heat spreader.',
    sources: [{ name: 'Intel, package type guide for desktop processors', url: 'https://www.intel.com/content/www/us/en/support/articles/000005670/processors.html' }], checked,
  },
  'out-of-order': {
    says: 'Current desktop cores work on many instructions at once and may run them out of order.',
    sources: [FOG], checked,
  },
  fet: {
    says: 'In an n-type transistor, a voltage on the gate draws electrons to the silicon surface, where they form a conducting channel. Some current leaks when the transistor is off.',
    sources: [HU('chapter 6', 'ch6-1'), HU('chapter 7', 'ch7')], checked,
  },
  drift: {
    says: 'Heat moves electrons in silicon at about 25 million cm/s in random directions. In a transistor, a voltage adds a drift that levels off at about 8 million cm/s.',
    sources: [HU('chapter 2', 'ch2-2'), HU('chapter 6', 'ch6-1')], checked,
  },
  fin: {
    says: 'In a fin transistor the gate covers the two sides and the top of the fin. Newer designs surround the channel completely.',
    sources: [HU('chapter 7', 'ch7'), { name: 'Tom’s Hardware on Intel 18A', url: 'https://www.tomshardware.com/tech-industry/semiconductors/intel-details-18a-process-technology-boosts-performance-by-25-percent-or-lowers-power-consumption-by-36-percent' }], checked,
  },
  'fin-size': {
    says: 'One manufacturer reported fins 7 nm wide at mid-height and 46 nm tall in 2017.',
    sources: [{ name: 'James, Intel’s 10nm platform process', url: 'https://sst.semiconductor-digest.com/chipworks_real_chips_blog/2017/12/18/iedm-2017-intels-10nm-platform-process/' }, { name: 'WikiChip Fuse, Intel’s 10nm', url: 'https://web.archive.org/web/20241015132855/https://fuse.wikichip.org/news/525/iedm-2017-isscc-2018-intels-10nm-switching-to-cobalt-interconnects/3/' }], checked,
  },
  nand: {
    says: 'A two-input NAND gate takes four transistors: two n-type, and two p-type, which turn on only when their input is low. Nine NAND gates add three bits. The model on this site is built and tested this way.',
    sources: [{ name: 'University of Pennsylvania, CIS 2400, transistors', url: 'https://www.engineering.upenn.edu/~cis2400/24fa/slides/lecture08.pdf' }, { name: 'Tutorialspoint, full adder with NAND gates', url: 'https://www.tutorialspoint.com/digital-electronics/full-adder-with-nand-gates.htm' }], checked,
  },
  billions: {
    says: 'A desktop processor chip has billions of transistors. One chip used in an all-in-one desktop, as well as in tablets, has 28 billion.',
    sources: [
      { name: 'PC Gamer on a current desktop processor', url: 'https://www.pcgamer.com/hardware/processors/weve-got-our-hands-on-amd-strix-point-and-granite-ridge-and-theyre-both-so-pretty' },
      { name: 'Apple, M4 announcement', url: 'https://www.apple.com/newsroom/2024/05/apple-introduces-m4-chip/' }, { name: 'Apple, desktop with M4', url: 'https://www.apple.com/newsroom/2024/10/apple-introduces-new-imac-supercharged-by-m4-and-apple-intelligence/' },
    ], checked,
  },
  heap: { says: 'Many allocators keep a list of free blocks, store a header just before each block they hand out, and may take the first gap that fits.', sources: [OSTEP('chapter 17', 'vm-freespace')], checked },
  grow: {
    says: 'Growing a block can mean getting a new one, copying the contents and giving back the old one.',
    sources: [{ name: 'POSIX, realloc', url: 'https://man7.org/linux/man-pages/man3/realloc.3p.html' }], checked,
  },
  'free-keeps': {
    says: 'Freed memory is often not cleared, so the old contents may remain.',
    sources: [{ name: 'SEI CERT C, MEM03-C', url: 'https://wiki.sei.cmu.edu/confluence/display/c/MEM03-C.+Clear+sensitive+information+stored+in+reusable+resources' }], checked,
  },
  'stack-frame': {
    says: 'A call usually gets a frame on the stack for its variables and its return address. The frame goes away when the function returns.',
    sources: [OSTEP('chapter 4', 'cpu-intro'), OSTEP('chapter 14', 'vm-api'), { name: 'RISC-V calling convention', url: 'https://github.com/riscv-non-isa/riscv-elf-psabi-doc/blob/master/riscv-cc.adoc' }], checked: later,
  },
  leak: {
    says: 'Memory that a program forgets to give back is a leak. When the program ends, the operating system takes back all of its memory.',
    sources: [OSTEP('chapter 14', 'vm-api')], checked: later,
  },
  dangling: {
    says: 'Using memory after giving it back, or giving it back twice, is an error. The result can be anything, including a damaged heap.',
    sources: [OSTEP('chapter 14', 'vm-api')], checked: later,
  },
  overflow: {
    says: 'The stack has a limited size: 1 MB unless changed on Windows, and 8 MB for the first thread of a Mac program. A program that goes past the end of it normally touches memory it does not have and is stopped.',
    sources: [{ name: 'Microsoft, thread stack size', url: 'https://learn.microsoft.com/en-us/windows/win32/procthread/thread-stack-size' }, { name: 'Apple, QA1419', url: 'https://developer.apple.com/library/archive/qa/qa1419/_index.html' }, { name: 'Linux manual, getrlimit', url: 'https://man7.org/linux/man-pages/man2/getrlimit.2.html' }, { name: 'Linux manual, pthread_attr_setguardsize', url: 'https://man7.org/linux/man-pages/man3/pthread_attr_setguardsize.3.html' }], checked: later,
  },
  gaps: {
    says: 'Free memory can end up in pieces that are each too small for a request, even when there is enough in total.',
    sources: [OSTEP('chapter 17', 'vm-freespace')], checked: later,
  },
  paging: {
    says: 'Each program has its own page table, which turns its addresses into physical ones.',
    sources: [OSTEP('chapter 18', 'vm-paging'), { name: 'RISC-V privileged specification, Sv39', url: 'https://github.com/riscv/riscv-isa-manual/blob/main/src/priv/supervisor.adoc' }], checked,
  },
  interleave: {
    says: 'Memory controllers spread addresses across channels and banks using functions that are often unpublished.',
    sources: [{ name: 'Pessl and others, DRAMA, USENIX Security 2016', url: 'https://www.usenix.org/system/files/conference/usenixsecurity16/sec16_paper_pessl.pdf' }], checked,
  },
  x8: { says: 'A 16 GB desktop memory module can be made of eight chips that each pass eight bits at a time. Each chip has 8 groups of 4 banks.', sources: [DIMM, DDR5], checked },
  'dram-cell': { says: 'Each bit of main memory is held as charge on a capacitor. The charge leaks away and has to be refreshed.', sources: [BEER], checked },
  tall: {
    says: 'A memory capacitor can be more than 20 times taller than it is wide.',
    sources: [{ name: 'US patent 11,289,487: titanium nitride materials for DRAM capacitors', url: 'https://patents.google.com/patent/US11289487B2/en' }], checked,
  },
  refresh: {
    says: 'DDR5 memory refreshes every row at least every 32 milliseconds, about 31 times a second, and twice as often when it is hot.',
    sources: [{ name: 'Qureshi and others, MINT, MICRO 2024', url: 'https://arxiv.org/pdf/2407.16038' }, DDR5], checked,
  },
  'true-anti': { says: 'Some memory chips store certain bits with charge meaning 0.', sources: [BEER], checked },
  subpixel: {
    says: 'A pixel on most flat screens is made of a red, a green and a blue part, which the eye blends.',
    sources: [{ name: 'Microsoft, ClearType overview', url: 'https://learn.microsoft.com/en-us/typography/cleartype/' }], checked,
  },
  panel: {
    says: 'Liquid crystal panels filter a backlight. In OLED panels each part gives off its own light.',
    sources: [{ name: 'Chen and others, Liquid crystal display and organic light-emitting diode display, 2018', url: 'https://api.creol.ucf.edu/Publications/12541.pdf' }], checked,
  },
  framebuffer: {
    says: 'The picture is built in a frame buffer in memory, which the display hardware reads out to the monitor.',
    sources: [{ name: 'Linux kernel documentation, mode setting', url: 'https://docs.kernel.org/gpu/drm-kms.html' }], checked,
  },
  branch: {
    says: 'A branch predictor guesses which way the program will turn, so the core can carry on instead of waiting. If the guess was wrong, that work is thrown away.',
    sources: [{ name: 'Jiménez, computer architecture notes', url: 'https://people.engr.tamu.edu/djimenez/utsa/cs5513/bpred.html' }, FOG], checked: later,
  },
  registers: {
    says: 'An RV64I core has 32 registers of 64 bits. One of them is always 0.',
    sources: [{ name: 'RISC-V manual, RV32I', url: 'https://docs.riscv.org/reference/isa/v20260120/unpriv/rv32.html' }, { name: 'RISC-V manual, RV64I', url: 'https://docs.riscv.org/reference/isa/v20260120/unpriv/rv64.html' }], checked: later,
  },
  alu: {
    says: 'The arithmetic unit adds, subtracts and compares numbers, and does logic such as AND and OR.',
    sources: [{ name: 'MIT Computation Structures, Building the Beta', url: 'https://computationstructures.org/lectures/beta/beta.html' }, { name: 'Gottlieb, NYU computer architecture, lecture 9', url: 'https://cs.nyu.edu/~gottlieb/courses/2000s/2001-02-fall/arch/lectures/lecture-09.html' }], checked: later,
  },
  cache: {
    says: 'A desktop core reaches its first cache in 4 or 5 ticks, the shared cache in roughly 45 to 85, and main memory in some hundreds: about 70 ns on one tested desktop. On most desktops memory moves in lines of 64 bytes.',
    sources: [FOG, { name: 'Chips and Cheese, a current desktop processor measured', url: 'https://old.chipsandcheese.com/2024/08/14/amds-ryzen-9950x-zen-5-on-desktop/' }, { name: 'Drepper, What every programmer should know about memory', url: 'https://lwn.net/Articles/252125/' }], checked: later,
  },
  banks: {
    says: 'Memory cells lie in rows and columns. A bank opens a whole row, and reading from a row that is already open is quicker than opening another.',
    sources: [{ name: 'Kim and others, memory-level parallelism in DRAM', url: 'https://ar5iv.labs.arxiv.org/html/1805.01966' }, { name: 'Drepper, What every programmer should know about memory', url: 'https://lwn.net/Articles/250967/' }], checked: later,
  },
  locality: {
    says: 'A program that goes through memory in order uses every number of a line it has fetched. One that jumps from line to line can be several times slower on the same data.',
    sources: [{ name: 'Drepper, What every programmer should know about memory', url: 'https://lwn.net/Articles/252125/' }], checked: later,
  },
  'write-cache': {
    says: 'The operating system keeps a saved file in memory for a while, usually 5 to 30 seconds, before it writes it to the drive. A program can ask it to write at once and wait until that is done: on Linux with fsync, on a Mac with F_FULLFSYNC.',
    sources: [OSTEP('chapter 39', 'file-intro'), { name: 'Linux manual, fsync', url: 'https://man7.org/linux/man-pages/man2/fsync.2.html' }, { name: 'Apple, fsync', url: 'https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/fsync.2.html' }], checked: later,
  },
  'flash-cell': {
    says: 'A flash cell stores bits as electrons trapped inside an insulator. They stay when the power is off: the industry standard asks a home drive to keep its data for a year without power, at 30 °C, even at the end of its rated life.',
    sources: [{ name: 'Kioxia, what flash memory is', url: 'https://www.kioxia.com/en-jp/rd/technology/nand-flash.html' }, { name: 'SNIA, drive endurance, citing JEDEC JESD218', url: 'https://www.snia.org/sites/default/files/SSSI/NVMe_SAS_SATA_Endurance_White_Paper.pdf' }], checked: later,
  },
  'flash-erase': {
    says: 'A drive does not write over a page of flash in place, because a page can only be written after its whole block has been erased. It writes to a fresh page and changes its map.',
    sources: [OSTEP('chapter 44', 'file-ssd')], checked: later,
  },
  'context-switch': {
    says: 'The operating system gives each program a short turn on a core, then saves its registers and loads those of the next. Microsoft gives about 20 milliseconds for a turn on Windows. The switch itself takes around a millionth of a second.',
    sources: [{ name: 'Microsoft Learn, Multitasking', url: 'https://learn.microsoft.com/en-us/windows/win32/procthread/multitasking' }, OSTEP('chapter 6', 'cpu-mechanisms')], checked: later,
  },
  'ssd-controller': { says: 'A drive’s controller keeps a map of where each block really is, and spreads the writing over all the flash to even out the wear.', sources: [OSTEP('chapter 44', 'file-ssd')], checked: later },
  'flash-layers': {
    says: 'The newest flash chips stack more than 200 layers of cells. One has 321.',
    sources: [{ name: 'SK hynix, 321-layer flash', url: 'https://news.skhynix.com/en/sk-hynix-begins-mass-production-of-321-layer-qlc-nand-flash/' }, { name: 'Kioxia, stacked flash memory', url: 'https://www.kioxia.com/en-jp/rd/technology/bics-flash.html' }], checked: later,
  },
  'gpu-parallel': {
    says: 'Small graphics cores work in groups that run the same instruction on many pixels at once: 32 at a time in one maker’s chips.',
    sources: [{ name: 'NVIDIA, programming model', url: 'https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html' }, { name: 'NVIDIA, Life of a triangle', url: 'https://developer.nvidia.com/content/life-triangle-nvidias-logical-pipeline' }], checked: later,
  },
  'gpu-tiles': {
    says: 'Many graphics chips cut the picture into small tiles and share them out among groups of cores.',
    sources: [{ name: 'NVIDIA, Life of a triangle', url: 'https://developer.nvidia.com/content/life-triangle-nvidias-logical-pipeline' }, { name: 'US patent 8,704,836', url: 'https://patents.google.com/patent/US8704836B1/en' }], checked: later,
  },
  vram: {
    says: 'A graphics card has fast memory of its own, which holds the picture being drawn and the images it is made from.',
    sources: [{ name: 'NVIDIA, video memory explained', url: 'https://www.nvidia.com/en-gb/geforce/news/rtx-40-series-vram-video-memory-explained/' }, { name: 'US patent 8,704,836', url: 'https://patents.google.com/patent/US8704836B1/en' }], checked: later,
  },
  'refresh-rate': {
    says: 'The graphics hardware sends the picture to the monitor again and again, typically 60 or more times a second.',
    sources: [{ name: 'Microsoft, refresh rate', url: 'https://support.microsoft.com/en-us/windows/hardware/display-graphics/change-the-refresh-rate-on-your-monitor-in-windows' }, { name: 'Linux kernel documentation, mode setting', url: 'https://docs.kernel.org/gpu/drm-kms.html' }], checked: later,
  },
  'integrated-gpu': {
    says: 'Many desktop processors have a small graphics unit of their own, which shares the computer’s memory.',
    sources: [{ name: 'Intel, integrated graphics', url: 'https://www.intel.com/content/www/us/en/support/articles/000057824/graphics.html' }, { name: 'AMD desktop processor specification', url: 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-9-9950x.html' }], checked: later,
  },
  lattice: {
    says: 'In a silicon crystal each atom is joined to four neighbours, 0.235 nm away. The pattern repeats every 0.543 nm.',
    sources: [{ name: 'NIST, lattice parameter of silicon', url: 'https://physics.nist.gov/cgi-bin/cuu/Value?asil' }, { name: 'Milwaukee School of Engineering, silicon crystal structure', url: 'https://faculty-web.msoe.edu/johnsontimoj/ELE3510/files3510/silicon_crystal_structure.pdf' }], checked: later,
  },
  compiler: {
    says: 'A compiler such as GCC turns the code people write into instructions for one kind of processor. Some languages are compiled while the program runs.',
    sources: [{ name: 'GCC manual, overall options', url: 'https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html' }, { name: 'V8 documentation', url: 'https://v8.dev/docs' }], checked: later,
  },
  latch: {
    says: 'Gates wired in a loop hold a bit after the input has gone. The latch here takes four NAND gates: two feed each other, and two let a new bit in.',
    sources: [{ name: 'MIT Computation Structures, sequential logic', url: 'https://computationstructures.org/lectures/sequential/sequential.html' }, { name: 'Wikipedia, gated D latch', url: 'https://en.wikipedia.org/wiki/Flip-flop_(electronics)#Gated_D_latch' }], checked: later,
  },
  carry: {
    says: 'A chain of one-bit adders is slow because each waits for the carry before it. Faster adders work the carries out in parallel.',
    sources: [{ name: 'MIT Computation Structures, design tradeoffs', url: 'https://computationstructures.org/lectures/tradeoffs/tradeoffs.html' }], checked: later,
  },
  'electron-size': {
    says: 'The electrons of the channel sit in a layer one or two nanometres thick under the insulator. At the voltages used here, and with an insulator worth 0.9 nm of glass, the standard formula gives about one for every ten square nanometres.',
    sources: [HU('chapter 5', 'ch5'), HU('chapter 6', 'ch6-1'), HU('chapter 7', 'ch7')], checked: later,
  },
  doping: {
    says: 'A few foreign atoms, mixed into the silicon on purpose, set how well it conducts and whether electrons carry the current.',
    sources: [{ name: 'PVEducation, doping', url: 'https://www.pveducation.org/pvcdrom/pn-junctions/doping' }, { name: 'Zeghbroeck, Principles of Semiconductor Devices', url: 'https://truenano.com/PSD20/chapter2/ch2_6.htm' }], checked: later,
  },
  valves: {
    says: 'Before transistors, electronic computers used glass valves. ENIAC, far weaker than a computer today, filled a room with about 18,000 of them.',
    sources: [{ name: 'University of Pennsylvania, ENIAC', url: 'https://www.engineering.upenn.edu/about/history-heritage/eniac/' }, { name: 'PBS, ENIAC', url: 'https://www.pbs.org/transistor/science/events/eniac.html' }], checked: later,
  },
  density: {
    says: 'Leading chips pack more than 100 million transistors into a square millimetre, so a square a tenth of a millimetre wide holds more than a million.',
    sources: [{ name: 'NVIDIA, Ada architecture', url: 'https://images.nvidia.com/aem-dam/Solutions/geforce/ada/nvidia-ada-gpu-architecture.pdf' }, { name: 'NVIDIA, Blackwell architecture', url: 'https://images.nvidia.com/aem-dam/Solutions/geforce/blackwell/nvidia-rtx-blackwell-gpu-architecture.pdf' }], checked: later,
  },
  mouse: {
    says: 'An optical mouse has a tiny image sensor underneath that photographs the surface more than a thousand times a second while it moves, and compares the pictures to work out its movement.',
    sources: [{ name: 'Agilent ADNS-2610 optical mouse sensor data sheet', url: 'https://fab.cba.mit.edu/classes/863.09/people/labrune/files/camera/ADNS2610.pdf' }, { name: 'Avago ADNS-6010 laser mouse sensor data sheet', url: 'https://www.mech.tohoku-gakuin.ac.jp/rde/contents/sendai/mechatro/archive/DigiSense13/ADNS6010.pdf' }], checked: later,
  },
  speaker: {
    says: 'In a loudspeaker, changing current in a coil inside a magnet’s field pushes a cone back and forth, and the pressure waves this makes in the air are sound.',
    sources: [{ name: 'UC Santa Barbara Physics, loudspeaker', url: 'https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/68.54.html' }], checked: later,
  },
  airflow: {
    says: 'Case fans keep air moving past the hot parts. A common setup draws cool air in at the front and pushes warm air out at the back and top.',
    sources: [{ name: 'HP, computer cooling', url: 'https://www.hp.com/us-en/tech-takes/components/glossary/cooling.html' }, { name: 'Corsair, fan configuration', url: 'https://corsair.com/explorer/diy-builder/cases/best-fan-configuration-for-corsair-2500-series-case' }], checked: later,
  },
  pcb: {
    says: 'A desktop motherboard has several copper layers, commonly four to eight, separated by glass fibre and resin and joined by plated holes. Some carry signals and others power. The count comes from board makers’ web pages.',
    sources: [{ name: 'Intel, circuit board stack-up overview', url: 'https://www.intel.in/content/dam/www/public/us/en/documents/white-papers/ia-pcb-stack-up-overview.pdf' }, { name: 'Circuit Cellar, circuit board design', url: 'https://circuitcellar.com/research-design-hub/basics-of-design/understanding-proper-pcb-design-part-2/' }, { name: 'NextPCB, motherboard manufacturing', url: 'https://www.nextpcb.com/blog/server-motherboard-pcb-manufacturing' }], checked: later,
  },
  traces: {
    says: 'Groups of memory signal lines are matched in length, by adding wiggles to the shorter ones, so that their signals arrive at nearly the same time.',
    sources: [{ name: 'TI, LPDDR4 board design guidelines', url: 'https://www.ti.com/document-viewer/lit/html/SPRAD66A/GUID-E8DD1A6A-3287-41D7-A6F3-7AB991C56432' }, { name: 'TI, DDR3 design requirements', url: 'https://www.ti.com/lit/an/sprabi1d/sprabi1d.pdf' }], checked: later,
  },
  socket: {
    says: 'Current desktop processor sockets have well over a thousand contacts, and the processor is clamped against them by pressure instead of being soldered.',
    sources: [{ name: 'Corsair, two processor sockets compared', url: 'https://www.corsair.com/us/en/explorer/diy-builder/cpu-coolers/lga-1851-vs-lga-1700-whats-the-difference/' }, { name: 'US patent 7,112,068: land grid array socket', url: 'https://patents.google.com/patent/US7112068B2/en' }], checked: later,
  },
  slots: {
    says: 'An expansion slot carries both data and power to the card in it. Many graphics cards also need a power cable of their own.',
    sources: [{ name: 'NVIDIA, PCI Express connector pins', url: 'https://docs.nvidia.com/networking/display/bf3dpucontroller/pinouts+description' }, { name: 'NVIDIA, power guidelines', url: 'https://images.nvidia.com/aem-dam/en-zz/Solutions/design-visualization/quadro-product-literature/DA-07261-001_v15.pdf' }], checked: later,
  },
  chipset: {
    says: 'The chipset connects many of the slower devices, such as USB sockets and wired network, to the processor over one shared link.',
    sources: [{ name: 'Intel 700 Series chipset, link to the processor', url: 'https://edc.intel.com/content/www/us/en/design/products-and-solutions/processors-and-chipsets/700-series-chipset-family-platform-controller-hub-datasheet-volume-1-of/direct-media-interface' }, { name: 'Intel 700 Series chipset, input and output', url: 'https://edc.intel.com/content/www/us/en/design/products-and-solutions/processors-and-chipsets/700-series-chipset-family-platform-controller-hub-datasheet-volume-1-of/flexible-high-speed-i-o' }], checked: later,
  },
  firmware: {
    says: 'A flash chip on the motherboard holds the first program the processor runs when it is switched on. It sets up and tests the hardware, then starts the operating system’s loader from the drive.',
    sources: [{ name: 'NIST, BIOS protection guidelines', url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-147.pdf' }, { name: 'Intel, minimal boot loader', url: 'https://tc.gtisc.gatech.edu/cs3210/2016/fall/r/minboot.pdf' }], checked: later,
  },
  crystal: {
    says: 'A quartz crystal vibrates at a very steady rate, and the computer’s main clocks are made from it.',
    sources: [{ name: 'NIST, quartz clocks', url: 'https://www.nist.gov/pml/time-and-frequency-division/popular-links/walk-through-time/walk-through-time-revolution' }, { name: 'Silicon Labs, a motherboard clock generator', url: 'https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/501/SL28506.pdf' }], checked: later,
  },
  battery: {
    says: 'A coin battery keeps the clock running while the computer is unplugged.',
    sources: [{ name: 'Intel NUC 12 specification, clock', url: 'https://edc.intel.com/content/www/br/pt/publications/specification-nuc12dcm-nuc12edb/real-time-clock-subsystem' }, { name: 'Intel 700 Series chipset, clock', url: 'https://edc.intel.com/content/www/us/en/design/products-and-solutions/processors-and-chipsets/700-series-chipset-family-platform-controller-hub-datasheet-volume-1-of/real-time-clock-rtc' }], checked: later,
  },
  vrm: {
    says: 'Voltage regulators on the motherboard turn 12 volts into the roughly 1 volt that the processor needs.',
    sources: [{ name: 'US patent 8,286,008: multi-phase voltage regulator on motherboard', url: 'https://patents.google.com/patent/US8286008B2/en' }, { name: 'TI, multiphase regulator design', url: 'https://www.ti.com/lit/an/slva882b/slva882b.pdf' }], checked: later,
  },
  cooling: {
    says: 'An air cooler carries heat from the processor into thin metal fins, and a fan blows air across them to carry it away.',
    sources: [{ name: 'Intel, liquid and air cooling', url: 'https://www.intel.com/content/www/us/en/gaming/resources/cpu-cooler-liquid-cooling-vs-air-cooling.html' }, { name: 'HP, computer cooling', url: 'https://www.hp.com/us-en/tech-takes/components/glossary/cooling.html' }], checked: later,
  },
  'heat-pipe': {
    says: 'Inside a heat pipe a liquid evaporates at the hot end, the vapour condenses at the cool end and gives up its heat, and the liquid returns, usually through a wick.',
    sources: [{ name: 'Fraunhofer, how heat pipes work', url: 'https://www.heatpipes.fraunhofer.de/en/functionality.html' }], checked: later,
  },
  'usb-power': {
    says: 'A USB cable carries both data and power.',
    sources: [{ name: 'USB 2.0 specification, 4.2.1', url: 'https://www.usb.org/sites/default/files/usb_20_20240604.zip' }], checked: later,
  },
  network: {
    says: 'Computers send data over networks in packets, by cable or by radio, and the network hardware can interrupt the processor when packets arrive.',
    sources: [{ name: 'Linux Device Drivers, chapter 17', url: 'https://static.lwn.net/images/pdf/LDD3/ch17.pdf' }, { name: 'Cisco, wireless networks', url: 'https://www.cisco.com/c/en/us/solutions/small-business/resource-center/networking/wireless-network.html' }, { name: 'RFC 791, Internet Protocol', url: 'https://www.rfc-editor.org/rfc/rfc791.txt' }], checked: later,
  },
  resistor: {
    says: 'A resistor limits the current that flows for a given voltage.',
    sources: [{ name: 'UMass Amherst, Applied Electrical Engineering', url: 'https://openbooks.library.umass.edu/funee/chapter/4-2/' }], checked: later,
  },
  capacitor: {
    says: 'A capacitor beside a chip stores charge and gives it back when a sudden demand for current makes the supply dip.',
    sources: [{ name: 'US patent 10,972,083: decoupling capacitors', url: 'https://patents.google.com/patent/US10972083B2/en' }, { name: 'OpenStax University Physics 2, 8.1', url: 'https://openstax.org/books/university-physics-volume-2/pages/8-1-capacitors-and-capacitance' }], checked: later,
  },
  inductor: {
    says: 'An inductor is a coil that opposes changes in current. Together with capacitors it smooths the output of a voltage regulator.',
    sources: [{ name: 'OpenStax University Physics 2, 14.2', url: 'https://openstax.org/books/university-physics-volume-2/pages/14-2-self-inductance-and-inductors' }, { name: 'TI, understanding buck power stages', url: 'https://www.ti.com/lit/an/slva057/slva057.pdf' }], checked: later,
  },
  diode: {
    says: 'A diode lets current flow easily in one direction and almost none in the other.',
    sources: [{ name: 'OpenStax University Physics 3, 9.7', url: 'https://openstax.org/books/university-physics-volume-3/pages/9-7-semiconductor-devices' }, { name: 'Kuphaldt, Lessons In Electric Circuits III, chapter 3', url: 'https://ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_3.html' }], checked: later,
  },
} satisfies Record<string, Claim>;
export type ClaimId = keyof typeof CLAIMS;
