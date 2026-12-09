# Accessibility

The site targets WCAG 2.2 AA. Use semantic landmarks, one page-level heading,
visible labels, logical focus order, strong focus indicators, and descriptive
link text. Tables need header cells and an accessible caption or label.

Search uses a labeled shadcn/ui Input. Filters use labeled shadcn/ui Select
triggers and the theme menu uses exclusive radio items. When enhanced results update,
announce a short result count with a polite live region. Preserve usable browse
links without JavaScript. Respect reduced-motion preferences. Do not use color
alone to indicate a lifecycle or score state. Check text and controls for
contrast and allow zoom without horizontal page overflow.

Manual review remains necessary for keyboard use, screen reader behavior,
contrast, and mobile layout. A local build is not an accessibility certification.
