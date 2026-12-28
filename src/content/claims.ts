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
const checked = '26 December 2026';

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
    says: 'Key contacts bounce, and keyboard electronics wait for them to settle.',
    sources: [{ name: 'US patent 7,522,070: key detection with key debounce', url: 'https://patents.google.com/patent/US7522070B2/en' }], checked,
  },
  'key-number': {
    says: 'USB keyboards report numbers for keys. The letter keys run from 4 (A) to 29 (Z).',
    sources: [{ name: 'USB HID Usage Tables 1.5, keyboard page', url: 'https://usb.org/sites/default/files/hut1_5.pdf' }], checked,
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
    sources: [{ name: 'Intel ATX 3.0 power supply design guide', url: 'https://edc.intel.com/content/www/us/en/design/ipla/software-development-platforms/client/platforms/alder-lake-desktop/atx-version-3-0-multi-rail-desktop-platform-power-supply-design-guide/' }], checked,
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
    says: 'Letters are stored as numbers. A capital and its small letter are 32 apart, which is one bit.',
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
    sources: [{ name: 'Fog, The microarchitecture of Intel, AMD and VIA CPUs', url: 'https://www.agner.org/optimize/microarchitecture.pdf' }], checked,
  },
  fet: {
    says: 'A voltage on the gate draws electrons to the silicon surface, where they form a conducting channel. Some current leaks when the transistor is off.',
    sources: [HU('chapter 6', 'ch6-1'), HU('chapter 7', 'ch7')], checked,
  },
  drift: {
    says: 'Heat moves electrons in silicon at about 25 million cm/s in random directions. A voltage adds a drift that levels off at about 8 million cm/s.',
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
  heap: { says: 'An allocator keeps a list of free blocks, stores a header just before each block it hands out, and may take the first gap that fits.', sources: [OSTEP('chapter 17', 'vm-freespace')], checked },
  grow: {
    says: 'Growing a block can mean getting a new one, copying the contents and giving back the old one.',
    sources: [{ name: 'POSIX, realloc', url: 'https://man7.org/linux/man-pages/man3/realloc.3p.html' }], checked,
  },
  'free-keeps': {
    says: 'Freed memory is not cleared, so the old contents may remain.',
    sources: [{ name: 'SEI CERT C, MEM03-C', url: 'https://wiki.sei.cmu.edu/confluence/display/c/MEM03-C.+Clear+sensitive+information+stored+in+reusable+resources' }], checked,
  },
  'stack-frame': {
    says: 'Each call gets a frame on the stack for its variables and its return address. The frame goes away when the function returns.',
    sources: [OSTEP('chapter 14', 'vm-api'), { name: 'RISC-V calling convention', url: 'https://github.com/riscv-non-isa/riscv-elf-psabi-doc/blob/master/riscv-cc.adoc' }], checked: '29 December 2026',
  },
  leak: {
    says: 'Memory that a program forgets to give back is a leak. When the program ends, the operating system takes back all of its memory.',
    sources: [OSTEP('chapter 14', 'vm-api')], checked: '29 December 2026',
  },
  dangling: {
    says: 'Using memory after giving it back, or giving it back twice, is an error. The result can be anything, including a damaged heap.',
    sources: [OSTEP('chapter 14', 'vm-api')], checked: '29 December 2026',
  },
  overflow: {
    says: 'The stack has a limited size: 1 MB unless changed on Windows, and 8 MB for the first thread of a Mac program. A program that goes past the end of it touches memory it does not have and is stopped.',
    sources: [{ name: 'Microsoft, thread stack size', url: 'https://learn.microsoft.com/en-us/windows/win32/procthread/thread-stack-size' }, { name: 'Apple, QA1419', url: 'https://developer.apple.com/library/archive/qa/qa1419/_index.html' }, { name: 'Linux manual, getrlimit', url: 'https://man7.org/linux/man-pages/man2/getrlimit.2.html' }, { name: 'Linux manual, pthread_attr_setguardsize', url: 'https://man7.org/linux/man-pages/man3/pthread_attr_setguardsize.3.html' }], checked: '29 December 2026',
  },
  gaps: {
    says: 'Free memory can end up in pieces that are each too small for a request, even when there is enough in total.',
    sources: [OSTEP('chapter 17', 'vm-freespace')], checked: '29 December 2026',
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
    says: 'DDR5 memory refreshes every row within 32 milliseconds, about 31 times a second.',
    sources: [{ name: 'Qureshi and others, MINT, MICRO 2024', url: 'https://arxiv.org/pdf/2407.16038' }, BEER], checked,
  },
  'true-anti': { says: 'Some memory chips store certain bits with charge meaning 0.', sources: [BEER], checked },
  subpixel: {
    says: 'A pixel on a flat screen is made of a red, a green and a blue part, which the eye blends.',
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
} satisfies Record<string, Claim>;
export type ClaimId = keyof typeof CLAIMS;
