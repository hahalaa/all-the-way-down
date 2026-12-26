# 3. The model processor follows RISC-V

**Decision.** The notes app runs as RV64I instructions with Sv39 page tables on a small processor written in TypeScript. The allocator and the operating system's services run outside it, but keep their data in the model's memory.

**Why.** The specification and its tests are open, and `addi a0, a0, -32` can be explained in one sentence. Most visitors' own processors use another instruction set, and the fine print says so. Compiling an operating system for the model would add a great deal that no visitor sees.

**Cost.** Allocator and system steps cannot be shown instruction by instruction. If a later scene needs that, they have to be written as RISC-V code.
