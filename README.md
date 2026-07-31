# 📊 LexiSpan: Interval Graph Analytics & Lex-DFS Visualizer

**LexiSpan** is an interactive web-based algorithmic workbench designed to analyze and visualize **Interval Graphs** and their underlying structural properties. 

While core graph problems like *Maximum Independent Set*, *Minimum Vertex Cover*, *Maximum Clique*, and *Graph Coloring* are NP-hard on arbitrary graphs, interval graphs belong to the class of **perfect graphs**—allowing these problems to be solved in linear time $O(V + E)$ or $O(N \log N)$ using **Lexicographic Depth-First Search (Lex-DFS)** and greedy endpoint processing.

---

### 🔑 Key Features

* 📐 **Interactive Timeline & Graph Construction:** Drag, edit, and generate overlapping 1D interval sets and watch the corresponding intersection graph construct in real time.
* 🔍 **Lexicographic DFS Engine:** Computes a perfect elimination ordering (PEO) to optimize graph operations.
* ⚡ **Polynomial-Time Solvers:**
  * **Maximum Independent Set (MIS):** Identifies the largest subset of mutually non-overlapping intervals.
  * **Minimum Vertex Cover (MVC):** Leverages Gallai's Theorem ($|MVC| = |V| - |MIS|$) for exact minimum coverage.
  * **Maximum Clique Size ($\omega(G)$):** Computes peak temporal overlap density.
  * **Chromatic Number ($\chi(G)$):** Optimal graph coloring using Lex-DFS greedy vertex coloring ($\chi(G) = \omega(G)$).
* ⚙️ **Algorithmic Debugger:** Step-by-step visual execution of the traversal and greedy selection passes.

---

### 🛠️ Tech Stack

* **Frontend:** Next.js (React), TypeScript, Tailwind CSS
* **Visualization:** HTML5 Canvas / D3.js (Interactive Interval & Graph renders)
* **Algorithms:** Pure TypeScript / Python Lex-DFS & Intersection Engine
