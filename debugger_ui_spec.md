# Spec: 3Blue1Brown Aesthetic Visual Debugger UI

## Vision
Create a web-based C++ visual debugger UI that feels like a live 3Blue1Brown (Grant Sanderson) animation. The interface should avoid traditional "Software UI" (heavy buttons, gray sidebars, complex menus) in favor of a "Mathematical Void" aesthetic.

## 1. Visual Identity (The "Manim" Look)
All elements must adhere to these strict stylistic constraints:

### Color Palette
* **Background:** `#111111` (Deep Charcoal Void)
* **Primary Accent (Pointers/Logic):** `#28C4D9` (Cyan)
* **Secondary Accent (Values/Data):** `#FFD34F` (Gold)
* **Success/Growth:** `#77B05D` (Green)
* **Error/Alert:** `#FF0057` (Magenta)
* **Connectors:** `rgba(255, 255, 255, 0.2)` (Thin white lines)

### Typography
* **Code:** 'JetBrains Mono' or 'Fira Code', size 13pt.
* **Variables/Math:** A LaTeX-style Serif (e.g., 'Computer Modern' or 'TeX Gyre Termes').
* **UI Labels:** Minimalist Sans-serif (e.g., 'Inter'), weight 300.

### Geometry
* **Stroke Weight:** All lines (borders, arrows, connectors) must be exactly `1.5px` or `2px`.
* **Corner Radius:** Subtle `4px` or perfectly sharp.
* **Shadows:** None. Use "Glow" (box-shadow with high blur, low spread) using the accent color at 20% opacity.

## 2. Component Specifications

### A. The "Source Stage" (Code Editor)
* Integrate Monaco Editor but strip all chrome.
* Line highlighting: Use a soft `#FFD34F` (Gold) background pulse on the current line of execution.
* Gutter: Transparent.

### B. The "Memory Canvas" (Central Visualization)
* **Technology:** React Flow + Framer Motion.
* **Nodes:** Should appear as thin-outlined rectangles. No headers.
* **Edges:** Use "Step" or "Bezier" curves. Animate the `stroke-dasharray` to show data flow movement.
* **Spring Physics:** All movement must use `stiffness: 300, damping: 30, mass: 1`.

### C. The "Call Stack" (Vertical Progression)
* Visualize as a stack of rectangles on the right.
* When a function is called, the new frame should `slideDown` and `fadeIn`.
* When a function returns, the frame should `scaleOut` (0.8x) and `fadeOut`.

## 3. Implementation Instructions for Codex
1.  **Framework:** React with Tailwind CSS (for layout) and Framer Motion (for physics).
2.  **SVG Layering:** Ensure the Memory Canvas is an SVG overlay that can draw lines connecting the code editor lines to the memory nodes.
3.  **Interaction:** On hover of a pointer variable in the code, the corresponding memory node and its "pointing arrow" should glow Cyan (`#28C4D9`).

## 4. References
* Aesthetic reference: 3Blue1Brown (Manim Engine)
* Target Audience: High school C++ students
* Primary Goal: Make memory allocation feel like physical geometry.
